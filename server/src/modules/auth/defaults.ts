import { CategoryKind, Prisma } from '@prisma/client';

type Tx = Prisma.TransactionClient;

const CATEGORIES: { name: string; kind: CategoryKind; color: string; rules?: string[] }[] = [
  { name: 'Alimentação', kind: 'EXPENSE', color: '#C2502E', rules: ['IFOOD', 'RESTAURANTE', 'LANCHONETE', 'PADARIA', 'RAPPI', 'BURGER'] },
  { name: 'Mercado', kind: 'EXPENSE', color: '#D9A441', rules: ['SUPERMERCADO', 'MERCADO', 'ASSAI', 'ATACADAO', 'CARREFOUR', 'PAO DE ACUCAR'] },
  { name: 'Transporte', kind: 'EXPENSE', color: '#3E6B8A', rules: ['UBER', '99APP', '99 POP', 'POSTO', 'COMBUSTIVEL', 'ESTACIONAMENTO', 'SHELL', 'IPIRANGA'] },
  { name: 'Moradia', kind: 'EXPENSE', color: '#6B4E3D', rules: ['ALUGUEL', 'CONDOMINIO'] },
  { name: 'Contas da casa', kind: 'EXPENSE', color: '#7A6F5A', rules: ['ENEL', 'CAGECE', 'SABESP', 'CEMIG', 'COPEL', 'VIVO', 'CLARO', 'TIM ', 'INTERNET'] },
  { name: 'Saúde', kind: 'EXPENSE', color: '#4F8A6E', rules: ['FARMACIA', 'DROGA', 'PAGUE MENOS', 'RAIA', 'HOSPITAL', 'CLINICA', 'UNIMED'] },
  { name: 'Educação', kind: 'EXPENSE', color: '#5B5A8C', rules: ['ESCOLA', 'FACULDADE', 'CURSO', 'UDEMY', 'ALURA'] },
  { name: 'Lazer', kind: 'EXPENSE', color: '#B5657F', rules: ['CINEMA', 'INGRESSO', 'SYMPLA'] },
  { name: 'Assinaturas', kind: 'EXPENSE', color: '#2F7F7A', rules: ['NETFLIX', 'SPOTIFY', 'AMAZON PRIME', 'DISNEY', 'YOUTUBE', 'APPLE.COM', 'GOOGLE ONE', 'HBO', 'MAX '] },
  { name: 'Compras', kind: 'EXPENSE', color: '#A2683A', rules: ['MERCADOLIVRE', 'MERCADO LIVRE', 'AMAZON', 'SHOPEE', 'MAGALU', 'SHEIN', 'ALIEXPRESS'] },
  { name: 'Outros gastos', kind: 'EXPENSE', color: '#8A8172' },
  { name: 'Salário', kind: 'INCOME', color: '#1F5E4A', rules: ['SALARIO', 'FOLHA'] },
  { name: 'Freelance', kind: 'INCOME', color: '#3D8A5F' },
  { name: 'Rendimentos', kind: 'INCOME', color: '#6FA27E', rules: ['RENDIMENTO', 'RENDIMENTOS'] },
  { name: 'Outras receitas', kind: 'INCOME', color: '#9DB89A' },
  {
    name: 'Transferência / Fatura',
    kind: 'TRANSFER',
    color: '#9A9386',
    rules: ['PAGAMENTO DE FATURA', 'PAGAMENTO RECEBIDO', 'PAGAMENTO FATURA', 'APLICACAO RDB', 'RESGATE RDB'],
  },
];

/** Cria categorias e regras padrão para um usuário novo. */
export async function createDefaults(tx: Tx, userId: string) {
  for (const c of CATEGORIES) {
    const category = await tx.category.create({ data: { userId, name: c.name, kind: c.kind, color: c.color } });
    if (c.rules?.length) {
      await tx.categoryRule.createMany({
        data: c.rules.map((pattern) => ({
          userId,
          pattern,
          categoryId: category.id,
          // regras de transferência ganham prioridade para não cair em "Mercado" etc.
          priority: c.kind === 'TRANSFER' ? 10 : 0,
        })),
      });
    }
  }
}
