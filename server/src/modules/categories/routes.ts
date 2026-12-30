import { Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { HttpError, notFound } from '../../lib/errors';
import { prisma } from '../../lib/prisma';

export const categoryRoutes = Router();

const categorySchema = z.object({
  name: z.string().trim().min(1, 'Informe o nome').max(40),
  kind: z.enum(['EXPENSE', 'INCOME', 'TRANSFER']),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Cor inválida').optional(),
});

function duplicate(e: unknown): never {
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
    throw new HttpError(409, 'Já existe uma categoria com esse nome');
  }
  throw e;
}

categoryRoutes.get('/', async (req, res) => {
  const categories = await prisma.category.findMany({
    where: { userId: req.userId },
    orderBy: [{ kind: 'asc' }, { name: 'asc' }],
    include: { _count: { select: { transactions: true } } },
  });
  res.json(categories);
});

categoryRoutes.post('/', async (req, res) => {
  const data = categorySchema.parse(req.body);
  const category = await prisma.category.create({ data: { ...data, userId: req.userId } }).catch(duplicate);
  res.status(201).json(category);
});

categoryRoutes.put('/:id', async (req, res) => {
  const data = categorySchema.parse(req.body);
  const { count } = await prisma.category
    .updateMany({ where: { id: req.params.id, userId: req.userId }, data })
    .catch(duplicate);
  if (!count) throw notFound('Categoria');
  res.json(await prisma.category.findUnique({ where: { id: req.params.id } }));
});

categoryRoutes.delete('/:id', async (req, res) => {
  const { count } = await prisma.category.deleteMany({ where: { id: req.params.id, userId: req.userId } });
  if (!count) throw notFound('Categoria');
  res.status(204).end();
});
