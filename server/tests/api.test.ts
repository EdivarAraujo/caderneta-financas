/**
 * Testes de integração: precisam do PostgreSQL rodando (docker compose up -d) e do .env.
 * Criam usuários temporários e apagam tudo no final.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';

const app = createApp();
const stamp = Date.now();
const emails = [`a-${stamp}@teste.local`, `b-${stamp}@teste.local`];

async function login(email: string) {
  const agent = request.agent(app);
  await agent.post('/api/auth/register').send({ name: 'Teste', email, password: 'senha-forte-123' }).expect(201);
  return agent;
}

let a: ReturnType<typeof request.agent>;
let b: ReturnType<typeof request.agent>;

beforeAll(async () => {
  a = await login(emails[0]);
  b = await login(emails[1]);
});

afterAll(async () => {
  await prisma.user.deleteMany({ where: { email: { in: emails } } });
  await prisma.$disconnect();
});

describe('API', () => {
  it('exige login', async () => {
    await request(app).get('/api/accounts').expect(401);
  });

  it('cria categorias padrão no cadastro', async () => {
    const res = await a.get('/api/categories').expect(200);
    expect(res.body.map((c: { name: string }) => c.name)).toContain('Mercado');
  });

  it('não deixa um usuário ver nem alterar dados de outro', async () => {
    const acc = await a.post('/api/accounts').send({ name: 'Conta A', type: 'CHECKING' }).expect(201);
    await a
      .post('/api/transactions')
      .send({ accountId: acc.body.id, date: '2026-12-01', description: 'IFOOD teste', amountCents: 5000, type: 'EXPENSE' })
      .expect(201);

    expect((await b.get('/api/accounts').expect(200)).body).toHaveLength(0);
    expect((await b.get('/api/transactions').expect(200)).body.total).toBe(0);
    await b.put(`/api/accounts/${acc.body.id}`).send({ name: 'hack', type: 'CHECKING' }).expect(404);
    await b.delete(`/api/accounts/${acc.body.id}`).expect(404);
    await b
      .post('/api/transactions')
      .send({ accountId: acc.body.id, date: '2026-12-01', description: 'x', amountCents: 1, type: 'EXPENSE' })
      .expect(404);
  });

  it('categoriza automaticamente e parcela compras no cartão', async () => {
    const card = await a
      .post('/api/accounts')
      .send({ name: 'Nubank', type: 'CREDIT_CARD', institution: 'Nubank', closingDay: 3, dueDay: 10 })
      .expect(201);
    const res = await a
      .post('/api/transactions')
      .send({ accountId: card.body.id, date: '2026-12-20', description: 'MAGALU TV', amountCents: 30000, type: 'EXPENSE', installments: 3 })
      .expect(201);
    expect(res.body).toHaveLength(3);
    expect(res.body.map((t: { invoiceMonth: string }) => t.invoiceMonth)).toEqual(['2027-01', '2027-02', '2027-03']);
    expect(res.body[0].category.name).toBe('Compras');

    const inv = await a.get(`/api/invoices/${card.body.id}/2027-02`).expect(200);
    expect(inv.body.totalCents).toBe(10000);
    expect(inv.body.dueDate).toBe('2027-02-10');
  });

  it('importa CSV do Nubank e ignora duplicadas na segunda vez', async () => {
    const card = await a
      .post('/api/accounts')
      .send({ name: 'Nubank 2', type: 'CREDIT_CARD', closingDay: 3, dueDay: 10 })
      .expect(201);
    const file = readFileSync(join(__dirname, '..', '..', 'exemplos', 'nubank-cartao.csv'));

    const preview = await a
      .post('/api/imports/preview')
      .field('accountId', card.body.id)
      .attach('file', file, 'nubank-cartao.csv')
      .expect(200);
    expect(preview.body.format).toBe('nubank-card');
    expect(preview.body.suggestedInvoiceMonth).toBe('2026-12');
    expect(preview.body.summary.duplicates).toBe(0);

    const commit = (rows: unknown[]) =>
      a.post('/api/imports/commit').send({
        accountId: card.body.id,
        fileName: 'nubank-cartao.csv',
        format: 'nubank-card',
        invoiceMonth: '2026-12',
        rows,
      });

    const first = await commit(preview.body.rows).expect(201);
    expect(first.body.imported).toBe(9);

    const again = await a
      .post('/api/imports/preview')
      .field('accountId', card.body.id)
      .attach('file', file, 'nubank-cartao.csv')
      .expect(200);
    expect(again.body.summary.duplicates).toBe(9);
    const second = await commit(again.body.rows).expect(201);
    expect(second.body.imported).toBe(0);

    // total da fatura ignora o "Pagamento recebido" (transferência) e desconta o estorno
    const inv = await a.get(`/api/invoices/${card.body.id}/2026-12`).expect(200);
    expect(inv.body.totalCents).toBe(4590 + 1875 * 3 + 31240 + 5590 + 42000 - 3000);
  });

  it('orçamento marca alerta ao passar de 80%', async () => {
    const cats = (await a.get('/api/categories').expect(200)).body as { id: string; name: string }[];
    const alimentacao = cats.find((c) => c.name === 'Alimentação')!;
    await a.put('/api/budgets').send({ categoryId: alimentacao.id, month: '2026-12', limitCents: 6000 }).expect(200);
    const res = await a.get('/api/budgets?month=2026-12').expect(200);
    const item = res.body.items.find((i: { category: { id: string } }) => i.category.id === alimentacao.id);
    expect(item.spentCents).toBeGreaterThanOrEqual(5000);
    expect(['warning', 'over']).toContain(item.status);
  });
});
