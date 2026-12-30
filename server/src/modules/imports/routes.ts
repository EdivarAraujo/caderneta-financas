import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { decodeBuffer } from '../../importers/decode';
import { computeHashes } from '../../importers/dedupe';
import { ImportError, parseStatement } from '../../importers';
import { categorize } from '../../lib/categorize';
import { parseISODate } from '../../lib/dates';
import { HttpError } from '../../lib/errors';
import { detectInstallment, invoiceMonthFor } from '../../lib/installments';
import { cardInfo, ownedAccount } from '../../lib/ownership';
import { prisma } from '../../lib/prisma';

export const importRoutes = Router();

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

const formatSchema = z.enum(['ofx', 'nubank-card', 'nubank-account', 'csv-generic']);
const month = z.string().regex(/^\d{4}-\d{2}$/);

const previewSchema = z.object({
  accountId: z.string().min(1, 'Escolha a conta'),
  format: formatSchema.optional().or(z.literal('').transform(() => undefined)),
  mapping: z
    .string()
    .optional()
    .transform((s, ctx) => {
      if (!s) return undefined;
      try {
        return z
          .object({ date: z.string(), description: z.string(), amount: z.string(), invert: z.boolean().optional() })
          .parse(JSON.parse(s));
      } catch {
        ctx.addIssue({ code: 'custom', message: 'Mapeamento de colunas inválido' });
        return z.NEVER;
      }
    }),
});

importRoutes.post('/preview', upload.single('file'), async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Envie um arquivo .ofx ou .csv');
  const body = previewSchema.parse(req.body);
  const account = await ownedAccount(req.userId, body.accountId);
  const card = cardInfo(account);

  const result = parseStatement(decodeBuffer(req.file.buffer), { format: body.format, mapping: body.mapping });
  if (result.status === 'needs-mapping') return res.json(result);

  const hashes = computeHashes(result.rows);
  const [existing, rules] = await Promise.all([
    prisma.transaction.findMany({ where: { accountId: account.id, hash: { in: hashes } }, select: { hash: true } }),
    prisma.categoryRule.findMany({ where: { userId: req.userId } }),
  ]);
  const existingSet = new Set(existing.map((e) => e.hash));

  const rows = result.rows.map((r, i) => {
    const inst = detectInstallment(r.description);
    return {
      ...r,
      hash: hashes[i],
      duplicate: existingSet.has(hashes[i]),
      categoryId: categorize(r.description, rules),
      installmentNumber: inst?.number ?? null,
      installmentTotal: inst?.total ?? null,
    };
  });

  const maxDate = rows.reduce((max, r) => (r.date > max ? r.date : max), rows[0].date);
  res.json({
    status: 'ok',
    format: result.format,
    isCard: !!card,
    suggestedInvoiceMonth: card ? invoiceMonthFor(parseISODate(maxDate), card.closingDay, card.dueDay) : null,
    rows,
    summary: {
      total: rows.length,
      duplicates: rows.filter((r) => r.duplicate).length,
      categorized: rows.filter((r) => r.categoryId).length,
    },
  });
});

const commitSchema = z.object({
  accountId: z.string().min(1),
  fileName: z.string().trim().max(200).default('arquivo'),
  format: formatSchema,
  invoiceMonth: month.nullish(),
  rows: z
    .array(
      z.object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        description: z.string().trim().min(1).max(200),
        amountCents: z.number().int(),
        externalId: z.string().max(120).nullish(),
        categoryId: z.string().nullish(),
        include: z.boolean().default(true),
      }),
    )
    .min(1)
    .max(5000),
});

importRoutes.post('/commit', async (req, res) => {
  const body = commitSchema.parse(req.body);
  const account = await ownedAccount(req.userId, body.accountId);
  const card = cardInfo(account);

  const userCategories = new Set(
    (await prisma.category.findMany({ where: { userId: req.userId }, select: { id: true } })).map((c) => c.id),
  );
  // o hash é recalculado sobre TODAS as linhas, na mesma ordem da pré-visualização
  const hashes = computeHashes(body.rows.map((r) => ({ ...r, externalId: r.externalId ?? undefined })));

  const data = body.rows
    .map((r, i) => ({ r, hash: hashes[i] }))
    .filter(({ r }) => r.include)
    .map(({ r, hash }) => {
      const date = parseISODate(r.date);
      const inst = detectInstallment(r.description);
      return {
        userId: req.userId,
        accountId: account.id,
        categoryId: r.categoryId && userCategories.has(r.categoryId) ? r.categoryId : null,
        date,
        description: r.description,
        amountCents: r.amountCents,
        externalId: r.externalId ?? null,
        hash,
        installmentNumber: inst?.number ?? null,
        installmentTotal: inst?.total ?? null,
        invoiceMonth: card ? (body.invoiceMonth ?? invoiceMonthFor(date, card.closingDay, card.dueDay)) : null,
      };
    });

  if (!data.length) throw new ImportError('Nenhuma linha selecionada para importar');

  const result = await prisma.$transaction(async (tx) => {
    const batch = await tx.importBatch.create({
      data: {
        userId: req.userId,
        accountId: account.id,
        fileName: body.fileName,
        format: body.format,
        importedCount: 0,
        skippedCount: 0,
      },
    });
    const { count } = await tx.transaction.createMany({
      data: data.map((d) => ({ ...d, importBatchId: batch.id })),
      skipDuplicates: true,
    });
    const skipped = data.length - count;
    await tx.importBatch.update({ where: { id: batch.id }, data: { importedCount: count, skippedCount: skipped } });
    return { batchId: batch.id, imported: count, skipped };
  });

  res.status(201).json(result);
});

importRoutes.get('/', async (req, res) => {
  const batches = await prisma.importBatch.findMany({
    where: { userId: req.userId },
    include: { account: { select: { name: true } } },
    orderBy: { createdAt: 'desc' },
    take: 20,
  });
  res.json(batches);
});

/** Desfaz uma importação inteira. */
importRoutes.delete('/:id', async (req, res) => {
  const batch = await prisma.importBatch.findFirst({ where: { id: req.params.id, userId: req.userId } });
  if (!batch) throw new HttpError(404, 'Importação não encontrada');
  const [{ count }] = await prisma.$transaction([
    prisma.transaction.deleteMany({ where: { importBatchId: batch.id, userId: req.userId } }),
    prisma.importBatch.delete({ where: { id: batch.id } }),
  ]);
  res.json({ deleted: count });
});
