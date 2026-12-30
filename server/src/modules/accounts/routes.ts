import { Router } from 'express';
import { z } from 'zod';
import { notFound } from '../../lib/errors';
import { prisma } from '../../lib/prisma';

export const accountRoutes = Router();

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Cor inválida');
const day = z.coerce.number().int().min(1).max(31);

const accountSchema = z
  .object({
    name: z.string().trim().min(1, 'Informe o nome').max(60),
    type: z.enum(['CHECKING', 'WALLET', 'CREDIT_CARD']),
    institution: z.string().trim().max(40).nullish(),
    color: color.optional(),
    closingDay: day.nullish(),
    dueDay: day.nullish(),
  })
  .superRefine((a, ctx) => {
    if (a.type === 'CREDIT_CARD') {
      if (!a.closingDay) ctx.addIssue({ code: 'custom', path: ['closingDay'], message: 'Informe o dia de fechamento' });
      if (!a.dueDay) ctx.addIssue({ code: 'custom', path: ['dueDay'], message: 'Informe o dia de vencimento' });
    }
  });

function toData(a: z.infer<typeof accountSchema>) {
  const isCard = a.type === 'CREDIT_CARD';
  return {
    name: a.name,
    type: a.type,
    institution: a.institution || null,
    color: a.color,
    closingDay: isCard ? a.closingDay! : null,
    dueDay: isCard ? a.dueDay! : null,
  };
}

accountRoutes.get('/', async (req, res) => {
  const accounts = await prisma.account.findMany({ where: { userId: req.userId }, orderBy: { createdAt: 'asc' } });
  const balances = await prisma.transaction.groupBy({
    by: ['accountId'],
    where: { userId: req.userId },
    _sum: { amountCents: true },
  });
  const byId = new Map(balances.map((b) => [b.accountId, b._sum.amountCents ?? 0]));
  res.json(accounts.map((a) => ({ ...a, balanceCents: byId.get(a.id) ?? 0 })));
});

accountRoutes.post('/', async (req, res) => {
  const data = toData(accountSchema.parse(req.body));
  const account = await prisma.account.create({ data: { ...data, userId: req.userId } });
  res.status(201).json(account);
});

accountRoutes.put('/:id', async (req, res) => {
  const data = toData(accountSchema.parse(req.body));
  const { count } = await prisma.account.updateMany({ where: { id: req.params.id, userId: req.userId }, data });
  if (!count) throw notFound('Conta');
  res.json(await prisma.account.findUnique({ where: { id: req.params.id } }));
});

accountRoutes.delete('/:id', async (req, res) => {
  const { count } = await prisma.account.deleteMany({ where: { id: req.params.id, userId: req.userId } });
  if (!count) throw notFound('Conta');
  res.status(204).end();
});
