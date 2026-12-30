import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { categorize } from '../../lib/categorize';
import { parseISODate, toISODate } from '../../lib/dates';
import { notFound } from '../../lib/errors';
import { invoiceMonthFor, planInstallments } from '../../lib/installments';
import { cardInfo, ownedAccount, ownedCategory } from '../../lib/ownership';
import { prisma } from '../../lib/prisma';

export const transactionRoutes = Router();

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida');
const month = z.string().regex(/^\d{4}-\d{2}$/, 'Mês inválido');

const filtersSchema = z.object({
  from: isoDate.optional(),
  to: isoDate.optional(),
  accountId: z.string().optional(),
  categoryId: z.string().optional(),
  invoiceMonth: month.optional(),
  type: z.enum(['EXPENSE', 'INCOME']).optional(),
  q: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(500).default(50),
});

function buildWhere(userId: string, f: z.infer<typeof filtersSchema>): Prisma.TransactionWhereInput {
  return {
    userId,
    ...(f.accountId && { accountId: f.accountId }),
    ...(f.categoryId && { categoryId: f.categoryId === 'none' ? null : f.categoryId }),
    ...(f.invoiceMonth && { invoiceMonth: f.invoiceMonth }),
    ...(f.type && { amountCents: f.type === 'EXPENSE' ? { lt: 0 } : { gt: 0 } }),
    ...(f.q && { description: { contains: f.q, mode: 'insensitive' } }),
    ...((f.from || f.to) && {
      date: { ...(f.from && { gte: parseISODate(f.from) }), ...(f.to && { lte: parseISODate(f.to) }) },
    }),
  };
}

const include = {
  category: { select: { id: true, name: true, color: true, kind: true } },
  account: { select: { id: true, name: true, color: true, type: true } },
} satisfies Prisma.TransactionInclude;

const serialize = <T extends { date: Date }>(t: T) => ({ ...t, date: toISODate(t.date) });

transactionRoutes.get('/', async (req, res) => {
  const f = filtersSchema.parse(req.query);
  const where = buildWhere(req.userId, f);
  const [items, total, sums] = await Promise.all([
    prisma.transaction.findMany({
      where,
      include,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      skip: (f.page - 1) * f.pageSize,
      take: f.pageSize,
    }),
    prisma.transaction.count({ where }),
    prisma.transaction.aggregate({ where, _sum: { amountCents: true } }),
  ]);
  res.json({ items: items.map(serialize), total, page: f.page, pageSize: f.pageSize, sumCents: sums._sum.amountCents ?? 0 });
});

transactionRoutes.get('/export', async (req, res) => {
  const f = filtersSchema.parse(req.query);
  const items = await prisma.transaction.findMany({
    where: buildWhere(req.userId, f),
    include,
    orderBy: [{ date: 'asc' }],
  });
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const lines = [
    'Data;Descrição;Valor;Categoria;Conta;Fatura;Parcela',
    ...items.map((t) =>
      [
        toISODate(t.date).split('-').reverse().join('/'),
        esc(t.description),
        (t.amountCents / 100).toFixed(2).replace('.', ','),
        esc(t.category?.name ?? ''),
        esc(t.account.name),
        t.invoiceMonth ?? '',
        t.installmentTotal ? `${t.installmentNumber}/${t.installmentTotal}` : '',
      ].join(';'),
    ),
  ];
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="transacoes.csv"');
  res.send('\uFEFF' + lines.join('\r\n'));
});

const createSchema = z.object({
  accountId: z.string().min(1, 'Escolha a conta'),
  date: isoDate,
  description: z.string().trim().min(1, 'Informe a descrição').max(200),
  amountCents: z.number().int().positive('O valor precisa ser maior que zero'),
  type: z.enum(['EXPENSE', 'INCOME']),
  categoryId: z.string().nullish(),
  installments: z.number().int().min(1).max(48).default(1),
  notes: z.string().trim().max(500).nullish(),
});

transactionRoutes.post('/', async (req, res) => {
  const data = createSchema.parse(req.body);
  const account = await ownedAccount(req.userId, data.accountId);
  await ownedCategory(req.userId, data.categoryId);

  let categoryId = data.categoryId ?? null;
  if (!categoryId) {
    const rules = await prisma.categoryRule.findMany({ where: { userId: req.userId } });
    categoryId = categorize(data.description, rules);
  }

  const signed = data.type === 'EXPENSE' ? -data.amountCents : data.amountCents;
  const plan = planInstallments(signed, data.installments, parseISODate(data.date), cardInfo(account));
  const groupId = plan.length > 1 ? randomUUID() : null;

  const created = await prisma.$transaction(
    plan.map((p) =>
      prisma.transaction.create({
        data: {
          userId: req.userId,
          accountId: account.id,
          categoryId,
          date: p.date,
          description: data.description,
          amountCents: p.amountCents,
          invoiceMonth: p.invoiceMonth,
          installmentNumber: plan.length > 1 ? p.number : null,
          installmentTotal: plan.length > 1 ? p.total : null,
          groupId,
          notes: data.notes ?? null,
          hash: `manual:${randomUUID()}`,
        },
        include,
      }),
    ),
  );
  res.status(201).json(created.map(serialize));
});

const updateSchema = z.object({
  date: isoDate.optional(),
  description: z.string().trim().min(1).max(200).optional(),
  amountCents: z.number().int().refine((v) => v !== 0, 'O valor não pode ser zero').optional(),
  categoryId: z.string().nullish(),
  invoiceMonth: month.nullish(),
  notes: z.string().trim().max(500).nullish(),
});

transactionRoutes.put('/:id', async (req, res) => {
  const data = updateSchema.parse(req.body);
  const current = await prisma.transaction.findFirst({
    where: { id: req.params.id, userId: req.userId },
    include: { account: true },
  });
  if (!current) throw notFound('Transação');
  if (data.categoryId !== undefined) await ownedCategory(req.userId, data.categoryId);

  const card = cardInfo(current.account);
  let invoiceMonth = data.invoiceMonth !== undefined ? data.invoiceMonth : current.invoiceMonth;
  // compra avulsa no cartão com data alterada: recalcula a fatura
  if (card && data.date && data.invoiceMonth === undefined && !current.installmentTotal) {
    invoiceMonth = invoiceMonthFor(parseISODate(data.date), card.closingDay, card.dueDay);
  }

  const updated = await prisma.transaction.update({
    where: { id: current.id },
    data: {
      ...(data.date && { date: parseISODate(data.date) }),
      ...(data.description && { description: data.description }),
      ...(data.amountCents !== undefined && { amountCents: data.amountCents }),
      ...(data.categoryId !== undefined && { categoryId: data.categoryId }),
      ...(data.notes !== undefined && { notes: data.notes }),
      invoiceMonth: card ? invoiceMonth : null,
    },
    include,
  });
  res.json(serialize(updated));
});

transactionRoutes.delete('/:id', async (req, res) => {
  const all = req.query.group === 'true';
  const current = await prisma.transaction.findFirst({ where: { id: req.params.id, userId: req.userId } });
  if (!current) throw notFound('Transação');
  const { count } = await prisma.transaction.deleteMany({
    where: all && current.groupId ? { groupId: current.groupId, userId: req.userId } : { id: current.id },
  });
  res.json({ deleted: count });
});
