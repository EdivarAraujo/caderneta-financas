import { Router } from 'express';
import { z } from 'zod';
import { addMonthsToKey, currentMonthKey, toISODate, todayUtc } from '../../lib/dates';
import { HttpError } from '../../lib/errors';
import { invoiceDates, invoiceMonthFor } from '../../lib/installments';
import { cardInfo, ownedAccount } from '../../lib/ownership';
import { prisma } from '../../lib/prisma';

export const invoiceRoutes = Router();

const month = z.string().regex(/^\d{4}-\d{2}$/, 'Mês inválido');

async function ownedCard(userId: string, accountId: string) {
  const account = await ownedAccount(userId, accountId);
  const card = cardInfo(account);
  if (!card) throw new HttpError(400, 'Esta conta não é um cartão de crédito');
  return { account, card };
}

type Status = 'OPEN' | 'CLOSED' | 'PAID';

function statusOf(closingDate: Date, paid: boolean, today = new Date()): Status {
  if (paid) return 'PAID';
  const todayMs = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return todayMs >= closingDate.getTime() ? 'CLOSED' : 'OPEN';
}

/** Total da fatura = compras − estornos; pagamentos (categoria Transferência) ficam de fora. */
function invoiceTotal(items: { amountCents: number; category: { kind: string } | null }[]) {
  return -items.filter((t) => t.category?.kind !== 'TRANSFER').reduce((s, t) => s + t.amountCents, 0);
}

/** Resumo de todas as faturas de um cartão. */
invoiceRoutes.get('/:accountId', async (req, res) => {
  const { account, card } = await ownedCard(req.userId, req.params.accountId);
  const [txs, paid] = await Promise.all([
    prisma.transaction.findMany({
      where: { accountId: account.id, userId: req.userId, invoiceMonth: { not: null } },
      select: { invoiceMonth: true, amountCents: true, category: { select: { kind: true } } },
    }),
    prisma.invoice.findMany({ where: { accountId: account.id } }),
  ]);
  const paidSet = new Map(paid.map((p) => [p.month, p.paidAt]));
  const current = invoiceMonthFor(todayUtc(), card.closingDay, card.dueDay);

  const months = new Set<string>([current, ...txs.map((t) => t.invoiceMonth!)]);
  const list = [...months].sort().reverse().map((m) => {
    const items = txs.filter((t) => t.invoiceMonth === m);
    const { closingDate, dueDate } = invoiceDates(m, card.closingDay, card.dueDay);
    return {
      month: m,
      closingDate: toISODate(closingDate),
      dueDate: toISODate(dueDate),
      totalCents: invoiceTotal(items),
      count: items.length,
      status: statusOf(closingDate, paidSet.has(m)),
      paidAt: paidSet.get(m) ?? null,
      isCurrent: m === current,
    };
  });
  res.json({ account, currentMonth: current, invoices: list });
});

invoiceRoutes.get('/:accountId/:month', async (req, res) => {
  const m = month.parse(req.params.month);
  const { account, card } = await ownedCard(req.userId, req.params.accountId);
  const [items, paid] = await Promise.all([
    prisma.transaction.findMany({
      where: { accountId: account.id, userId: req.userId, invoiceMonth: m },
      include: { category: { select: { id: true, name: true, color: true, kind: true } } },
      orderBy: { date: 'asc' },
    }),
    prisma.invoice.findUnique({ where: { accountId_month: { accountId: account.id, month: m } } }),
  ]);
  const { closingDate, dueDate } = invoiceDates(m, card.closingDay, card.dueDay);
  res.json({
    account,
    month: m,
    previousMonth: addMonthsToKey(m, -1),
    nextMonth: addMonthsToKey(m, 1),
    closingDate: toISODate(closingDate),
    dueDate: toISODate(dueDate),
    status: statusOf(closingDate, !!paid),
    paidAt: paid?.paidAt ?? null,
    totalCents: invoiceTotal(items),
    items: items.map((t) => ({ ...t, date: toISODate(t.date) })),
    isCurrentMonth: m === currentMonthKey(),
  });
});

invoiceRoutes.post('/:accountId/:month/pay', async (req, res) => {
  const m = month.parse(req.params.month);
  const { account } = await ownedCard(req.userId, req.params.accountId);
  const invoice = await prisma.invoice.upsert({
    where: { accountId_month: { accountId: account.id, month: m } },
    create: { accountId: account.id, month: m, paidAt: new Date() },
    update: {},
  });
  res.json(invoice);
});

invoiceRoutes.delete('/:accountId/:month/pay', async (req, res) => {
  const m = month.parse(req.params.month);
  const { account } = await ownedCard(req.userId, req.params.accountId);
  await prisma.invoice.deleteMany({ where: { accountId: account.id, month: m } });
  res.status(204).end();
});
