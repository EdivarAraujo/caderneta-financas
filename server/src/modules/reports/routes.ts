import { Router } from 'express';
import { z } from 'zod';
import { addMonthsToKey, currentMonthKey, monthRange } from '../../lib/dates';
import { expensesByCategory, monthlySeries, totalsForRange } from './queries';

export const reportRoutes = Router();

const month = z.string().regex(/^\d{4}-\d{2}$/, 'Mês inválido');

reportRoutes.get('/summary', async (req, res) => {
  const q = z.object({ month: month.optional().transform((m) => m ?? currentMonthKey()), accountId: z.string().optional() }).parse(req.query);
  const cur = monthRange(q.month);
  const prev = monthRange(addMonthsToKey(q.month, -1));
  const [current, previous, byCategory] = await Promise.all([
    totalsForRange(req.userId, cur.start, cur.end, q.accountId),
    totalsForRange(req.userId, prev.start, prev.end, q.accountId),
    expensesByCategory(req.userId, q.month, q.accountId),
  ]);
  res.json({ month: q.month, current, previous, byCategory });
});

reportRoutes.get('/monthly', async (req, res) => {
  const q = z
    .object({
      month: month.optional().transform((m) => m ?? currentMonthKey()),
      months: z.coerce.number().int().min(1).max(36).default(12),
      accountId: z.string().optional(),
    })
    .parse(req.query);
  const from = addMonthsToKey(q.month, -(q.months - 1));
  const data = await monthlySeries(req.userId, from, q.month, q.accountId);
  const series = Array.from({ length: q.months }, (_, i) => {
    const m = addMonthsToKey(from, i);
    const v = data.get(m) ?? { incomeCents: 0, expenseCents: 0 };
    return { month: m, ...v, balanceCents: v.incomeCents - v.expenseCents };
  });
  res.json(series);
});
