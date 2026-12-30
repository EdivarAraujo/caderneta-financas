import { Router } from 'express';
import { z } from 'zod';
import { categorize } from '../../lib/categorize';
import { notFound } from '../../lib/errors';
import { ownedCategory } from '../../lib/ownership';
import { prisma } from '../../lib/prisma';

export const ruleRoutes = Router();

const ruleSchema = z.object({
  pattern: z.string().trim().min(2, 'O texto precisa ter pelo menos 2 caracteres').max(60),
  categoryId: z.string().min(1),
  priority: z.coerce.number().int().min(0).max(100).default(0),
});

ruleRoutes.get('/', async (req, res) => {
  const rules = await prisma.categoryRule.findMany({
    where: { userId: req.userId },
    include: { category: { select: { id: true, name: true, color: true, kind: true } } },
    orderBy: [{ priority: 'desc' }, { pattern: 'asc' }],
  });
  res.json(rules);
});

ruleRoutes.post('/', async (req, res) => {
  const data = ruleSchema.parse(req.body);
  await ownedCategory(req.userId, data.categoryId);
  const rule = await prisma.categoryRule.create({ data: { ...data, userId: req.userId } });
  res.status(201).json(rule);
});

ruleRoutes.put('/:id', async (req, res) => {
  const data = ruleSchema.parse(req.body);
  await ownedCategory(req.userId, data.categoryId);
  const { count } = await prisma.categoryRule.updateMany({ where: { id: req.params.id, userId: req.userId }, data });
  if (!count) throw notFound('Regra');
  res.json(await prisma.categoryRule.findUnique({ where: { id: req.params.id } }));
});

ruleRoutes.delete('/:id', async (req, res) => {
  const { count } = await prisma.categoryRule.deleteMany({ where: { id: req.params.id, userId: req.userId } });
  if (!count) throw notFound('Regra');
  res.status(204).end();
});

/** Aplica as regras às transações ainda sem categoria (ou a todas, com overwrite). */
ruleRoutes.post('/apply', async (req, res) => {
  const { overwrite } = z.object({ overwrite: z.boolean().default(false) }).parse(req.body ?? {});
  const rules = await prisma.categoryRule.findMany({ where: { userId: req.userId } });
  const txs = await prisma.transaction.findMany({
    where: { userId: req.userId, ...(overwrite ? {} : { categoryId: null }) },
    select: { id: true, description: true, categoryId: true },
  });

  const byCategory = new Map<string, string[]>();
  for (const t of txs) {
    const cat = categorize(t.description, rules);
    if (cat && cat !== t.categoryId) byCategory.set(cat, [...(byCategory.get(cat) ?? []), t.id]);
  }
  let updated = 0;
  for (const [categoryId, ids] of byCategory) {
    const r = await prisma.transaction.updateMany({ where: { id: { in: ids }, userId: req.userId }, data: { categoryId } });
    updated += r.count;
  }
  res.json({ updated });
});
