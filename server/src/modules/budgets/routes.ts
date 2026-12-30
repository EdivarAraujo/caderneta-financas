import { Router } from 'express';
import { z } from 'zod';
import { currentMonthKey } from '../../lib/dates';
import { notFound } from '../../lib/errors';
import { ownedCategory } from '../../lib/ownership';
import { prisma } from '../../lib/prisma';
import { spentByCategory } from '../reports/queries';

export const budgetRoutes = Router();

const month = z.string().regex(/^\d{4}-\d{2}$/, 'Mês inválido');

/** Lista todas as categorias de despesa com o limite do mês (se houver) e o gasto. */
budgetRoutes.get('/', async (req, res) => {
  const q = z.object({ month: month.optional().transform((m) => m ?? currentMonthKey()) }).parse(req.query);
  const [categories, budgets, spent] = await Promise.all([
    prisma.category.findMany({ where: { userId: req.userId, kind: 'EXPENSE' }, orderBy: { name: 'asc' } }),
    prisma.budget.findMany({ where: { userId: req.userId, month: q.month } }),
    spentByCategory(req.userId, q.month),
  ]);
  const byCat = new Map(budgets.map((b) => [b.categoryId, b]));
  const items = categories.map((c) => {
    const b = byCat.get(c.id);
    const spentCents = Math.max(0, spent.get(c.id) ?? 0);
    const ratio = b ? spentCents / b.limitCents : null;
    return {
      category: { id: c.id, name: c.name, color: c.color },
      budgetId: b?.id ?? null,
      limitCents: b?.limitCents ?? null,
      spentCents,
      ratio,
      status: ratio === null ? 'none' : ratio >= 1 ? 'over' : ratio >= 0.8 ? 'warning' : 'ok',
    };
  });
  res.json({ month: q.month, items });
});

budgetRoutes.put('/', async (req, res) => {
  const data = z
    .object({ categoryId: z.string().min(1), month, limitCents: z.number().int().positive('O limite precisa ser maior que zero') })
    .parse(req.body);
  const category = await ownedCategory(req.userId, data.categoryId);
  if (category?.kind !== 'EXPENSE') throw notFound('Categoria de despesa');
  const budget = await prisma.budget.upsert({
    where: { categoryId_month: { categoryId: data.categoryId, month: data.month } },
    create: { ...data, userId: req.userId },
    update: { limitCents: data.limitCents },
  });
  res.json(budget);
});

budgetRoutes.delete('/:id', async (req, res) => {
  const { count } = await prisma.budget.deleteMany({ where: { id: req.params.id, userId: req.userId } });
  if (!count) throw notFound('Orçamento');
  res.status(204).end();
});

/** Copia os limites de um mês para outro (sem sobrescrever os já definidos). */
budgetRoutes.post('/copy', async (req, res) => {
  const { from, to } = z.object({ from: month, to: month }).parse(req.body);
  const source = await prisma.budget.findMany({ where: { userId: req.userId, month: from } });
  const { count } = await prisma.budget.createMany({
    data: source.map((b) => ({ userId: req.userId, categoryId: b.categoryId, month: to, limitCents: b.limitCents })),
    skipDuplicates: true,
  });
  res.json({ copied: count });
});
