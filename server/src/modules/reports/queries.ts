import { Prisma } from '@prisma/client';
import { monthRange } from '../../lib/dates';
import { prisma } from '../../lib/prisma';

/** Exclui transferências (pagamento de fatura etc.) para não contar o mesmo gasto duas vezes. */
const notTransfer = Prisma.sql`(c."kind" IS NULL OR c."kind" <> 'TRANSFER')`;

function accountFilter(accountId?: string) {
  return accountId ? Prisma.sql`AND t."accountId" = ${accountId}` : Prisma.empty;
}

export async function totalsForRange(userId: string, start: Date, end: Date, accountId?: string) {
  const [row] = await prisma.$queryRaw<{ income: bigint | null; expense: bigint | null }[]>`
    SELECT
      SUM(CASE WHEN t."amountCents" > 0 THEN t."amountCents" ELSE 0 END) AS income,
      SUM(CASE WHEN t."amountCents" < 0 THEN -t."amountCents" ELSE 0 END) AS expense
    FROM "Transaction" t
    LEFT JOIN "Category" c ON c.id = t."categoryId"
    WHERE t."userId" = ${userId} AND t."date" BETWEEN ${start} AND ${end} AND ${notTransfer}
    ${accountFilter(accountId)}`;
  const income = Number(row?.income ?? 0);
  const expense = Number(row?.expense ?? 0);
  return { incomeCents: income, expenseCents: expense, balanceCents: income - expense };
}

export async function expensesByCategory(userId: string, month: string, accountId?: string) {
  const { start, end } = monthRange(month);
  const rows = await prisma.$queryRaw<{ categoryId: string | null; name: string | null; color: string | null; total: bigint }[]>`
    SELECT t."categoryId" AS "categoryId", c."name" AS name, c."color" AS color, SUM(-t."amountCents") AS total
    FROM "Transaction" t
    LEFT JOIN "Category" c ON c.id = t."categoryId"
    WHERE t."userId" = ${userId} AND t."date" BETWEEN ${start} AND ${end}
      AND t."amountCents" < 0 AND ${notTransfer}
      ${accountFilter(accountId)}
    GROUP BY t."categoryId", c."name", c."color"
    ORDER BY total DESC`;
  return rows.map((r) => ({
    categoryId: r.categoryId,
    name: r.name ?? 'Sem categoria',
    color: r.color ?? '#BDB5A6',
    totalCents: Number(r.total),
  }));
}

export async function monthlySeries(userId: string, fromMonth: string, toMonth: string, accountId?: string) {
  const start = monthRange(fromMonth).start;
  const end = monthRange(toMonth).end;
  const rows = await prisma.$queryRaw<{ month: string; income: bigint; expense: bigint }[]>`
    SELECT to_char(t."date", 'YYYY-MM') AS month,
      SUM(CASE WHEN t."amountCents" > 0 THEN t."amountCents" ELSE 0 END) AS income,
      SUM(CASE WHEN t."amountCents" < 0 THEN -t."amountCents" ELSE 0 END) AS expense
    FROM "Transaction" t
    LEFT JOIN "Category" c ON c.id = t."categoryId"
    WHERE t."userId" = ${userId} AND t."date" BETWEEN ${start} AND ${end} AND ${notTransfer}
      ${accountFilter(accountId)}
    GROUP BY 1 ORDER BY 1`;
  return new Map(rows.map((r) => [r.month, { incomeCents: Number(r.income), expenseCents: Number(r.expense) }]));
}

export async function spentByCategory(userId: string, month: string) {
  const { start, end } = monthRange(month);
  const rows = await prisma.transaction.groupBy({
    by: ['categoryId'],
    where: { userId, date: { gte: start, lte: end }, categoryId: { not: null } },
    _sum: { amountCents: true },
  });
  return new Map(rows.map((r) => [r.categoryId!, -(r._sum.amountCents ?? 0)]));
}
