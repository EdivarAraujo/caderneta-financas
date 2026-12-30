/**
 * Cria um usuário de demonstração com contas, cartões e alguns meses de transações.
 * Login: demo@financas.local / demo12345
 */
import { Prisma, PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { categorize } from '../src/lib/categorize';
import { addMonthsToKey, currentMonthKey, dayInMonth } from '../src/lib/dates';
import { planInstallments } from '../src/lib/installments';
import { createDefaults } from '../src/modules/auth/defaults';

const prisma = new PrismaClient();
const EMAIL = 'demo@financas.local';

async function main() {
  await prisma.user.deleteMany({ where: { email: EMAIL } });

  const user = await prisma.$transaction(async (tx) => {
    const u = await tx.user.create({
      data: { name: 'Usuário Demo', email: EMAIL, passwordHash: await bcrypt.hash('demo12345', 12) },
    });
    await createDefaults(tx, u.id);
    return u;
  });

  const [conta, nubank, digio, pagbank] = await Promise.all([
    prisma.account.create({ data: { userId: user.id, name: 'Conta Nubank', type: 'CHECKING', institution: 'Nubank', color: '#7A3E9D' } }),
    prisma.account.create({
      data: { userId: user.id, name: 'Cartão Nubank', type: 'CREDIT_CARD', institution: 'Nubank', color: '#8A2BE2', closingDay: 3, dueDay: 10 },
    }),
    prisma.account.create({
      data: { userId: user.id, name: 'Cartão Digio', type: 'CREDIT_CARD', institution: 'Digio', color: '#1D4F91', closingDay: 25, dueDay: 5 },
    }),
    prisma.account.create({ data: { userId: user.id, name: 'PagBank', type: 'CHECKING', institution: 'PagBank', color: '#1F8A5B' } }),
  ]);

  const rules = await prisma.categoryRule.findMany({ where: { userId: user.id } });
  const categories = await prisma.category.findMany({ where: { userId: user.id } });
  const catId = (name: string) => categories.find((c) => c.name === name)!.id;

  type Entry = { account: typeof conta; day: number; desc: string; cents: number; installments?: number; cat?: string };
  const now = currentMonthKey();
  const rows: Prisma.TransactionCreateManyInput[] = [];

  for (let back = 5; back >= 0; back--) {
    const m = addMonthsToKey(now, -back);
    const jitter = (base: number) => Math.round(base * (0.85 + Math.random() * 0.3));
    const entries: Entry[] = [
      { account: conta, day: 5, desc: 'SALARIO EMPRESA LTDA', cents: 650000 },
      { account: pagbank, day: 12, desc: 'Pix recebido - Freelance site', cents: jitter(120000), cat: 'Freelance' },
      { account: conta, day: 6, desc: 'ALUGUEL APARTAMENTO', cents: -180000 },
      { account: conta, day: 10, desc: 'ENEL CONTA DE LUZ', cents: -jitter(21000) },
      { account: conta, day: 15, desc: 'VIVO FIBRA INTERNET', cents: -11990 },
      { account: nubank, day: 2, desc: 'NETFLIX.COM', cents: -5590 },
      { account: nubank, day: 8, desc: 'SUPERMERCADO ASSAI ATACADISTA', cents: -jitter(42000) },
      { account: nubank, day: 21, desc: 'SUPERMERCADO PAO DE ACUCAR', cents: -jitter(28000) },
      { account: nubank, day: 9, desc: 'IFOOD *RESTAURANTE', cents: -jitter(6800) },
      { account: nubank, day: 17, desc: 'IFOOD *PIZZARIA', cents: -jitter(8900) },
      { account: nubank, day: 13, desc: 'UBER *TRIP', cents: -jitter(3200) },
      { account: digio, day: 11, desc: 'POSTO SHELL COMBUSTIVEL', cents: -jitter(25000) },
      { account: digio, day: 19, desc: 'DROGARIA PAGUE MENOS', cents: -jitter(9000) },
      { account: digio, day: 4, desc: 'SPOTIFY', cents: -2190 },
      { account: pagbank, day: 23, desc: 'CINEMA INGRESSO', cents: -jitter(7000) },
    ];
    if (back === 4) entries.push({ account: nubank, day: 14, desc: 'MAGALU NOTEBOOK', cents: -420000, installments: 10 });
    if (back === 2) entries.push({ account: digio, day: 20, desc: 'MERCADOLIVRE TENIS', cents: -59990, installments: 3 });

    for (const e of entries) {
      const date = dayInMonth(m, e.day);
      if (back === 0 && date > new Date()) continue;
      const card = e.account.type === 'CREDIT_CARD' ? { closingDay: e.account.closingDay!, dueDay: e.account.dueDay! } : null;
      const plan = planInstallments(e.cents, e.installments ?? 1, date, card);
      const groupId = plan.length > 1 ? randomUUID() : null;
      for (const p of plan) {
        rows.push({
          userId: user.id,
          accountId: e.account.id,
          categoryId: e.cat ? catId(e.cat) : categorize(e.desc, rules),
          date: p.date,
          description: e.desc,
          amountCents: p.amountCents,
          invoiceMonth: p.invoiceMonth,
          installmentNumber: plan.length > 1 ? p.number : null,
          installmentTotal: plan.length > 1 ? p.total : null,
          groupId,
          hash: `seed:${randomUUID()}`,
        });
      }
    }
  }
  await prisma.transaction.createMany({ data: rows });

  const limits: Record<string, number> = { Mercado: 70000, Alimentação: 15000, Transporte: 35000, Lazer: 10000, Saúde: 12000 };
  await prisma.budget.createMany({
    data: Object.entries(limits).map(([name, limitCents]) => ({ userId: user.id, categoryId: catId(name), month: now, limitCents })),
  });

  console.log(`Seed ok: ${rows.length} transações. Login: ${EMAIL} / demo12345`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
