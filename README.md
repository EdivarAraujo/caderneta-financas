# Caderneta — controle financeiro pessoal

App web (React + Node + PostgreSQL) para controlar gastos mês a mês, com importação de extratos do Nubank, Digio, PagBank e outros bancos.

## Como rodar

Pré-requisitos: Node 20+ e Docker Desktop.

```bash
cd financas
npm install
copy server\.env.example server\.env      # (Windows) — ajuste o JWT_SECRET
npm run db:up                             # sobe o PostgreSQL (porta 5434)
npm run db:migrate                        # cria as tabelas
npm run db:seed                           # opcional: usuário demo com 6 meses de dados
npm run dev                               # API :3333 + web :5173
```

Abra http://localhost:5173. Usuário de demonstração (criado pelo seed): `demo@financas.local` / `demo12345`.

> Sem `.env` o servidor usa padrões de desenvolvimento. Em produção (`NODE_ENV=production`) `DATABASE_URL` e `JWT_SECRET` são obrigatórios.

## Funcionalidades

- **Contas e cartões**: conta corrente, carteira e cartão de crédito com dia de fechamento e vencimento.
- **Lançamentos**: despesas e receitas; compras parceladas no cartão viram uma parcela por fatura.
- **Importar extrato**: OFX (qualquer banco), CSV da fatura e da conta Nubank, e CSV genérico com mapeamento de colunas. Pré-visualização, duplicadas detectadas (reimportar não duplica), e "Desfazer" importação.
- **Categorização automática**: regras "descrição contém X → categoria". Ao trocar a categoria de um lançamento, o app oferece criar a regra.
- **Faturas**: por cartão e mês, com fechamento, vencimento, total e status (aberta, fechada, paga).
- **Orçamentos**: limite mensal por categoria, alerta a partir de 80% e ao estourar; copiar do mês anterior.
- **Painel**: receitas, despesas e saldo do mês vs. mês anterior, gastos por categoria, 12 meses, exportação CSV.

### Regras importantes

- Valores guardados em **centavos** (inteiro). Negativo = saída, positivo = entrada.
- A fatura é identificada pelo **mês de vencimento**. Compras **a partir do dia de fechamento** vão para a fatura seguinte.
- A categoria do tipo **Transferência** (ex.: "Pagamento de fatura") fica fora dos relatórios, para o gasto do cartão não contar duas vezes.

## Por que não há conexão direta com o banco?

Bancos não oferecem API para pessoa física, e o Open Finance só é acessível a instituições autorizadas pelo Banco Central ou via agregadores pagos (Pluggy, Belvo). Por isso o app usa importação de arquivo. A importação passa por `server/src/importers/` com um formato comum (`ParsedRow`). Um conector de agregador pode gerar as mesmas linhas e reaproveitar a deduplicação e a categorização.

Arquivos de exemplo para testar: `exemplos/`.

## Estrutura

```
server/  Express + Prisma + zod
  src/modules/   auth, accounts, categories, rules, transactions, imports, invoices, budgets, reports
  src/importers/ OFX, CSV (Nubank e genérico), deduplicação
  src/lib/       dinheiro, datas, fatura/parcelas, categorização
  tests/         vitest (unidade + integração com o banco)
web/     React + Vite + TanStack Query + Tailwind CSS v4 + Recharts
  src/app/                 rotas, proteção de rotas (RequireAuth/GuestOnly) e providers
  src/components/ui/       componentes base: Button, Card, Input, Modal, Money, Badge…
  src/components/layout/   menu lateral, topo no celular e layout das páginas
  src/features/<tela>/     uma pasta por tela (auth, dashboard, transactions, invoices,
                           budgets, import, accounts, categories), com a página e seus
                           componentes em components/
  src/hooks/               acesso à API com TanStack Query (useAccounts, useTransactions…)
  src/services/api.ts      cliente fetch
  src/lib/                 formatação (R$, datas) e cn() para classes Tailwind
  src/types/               tipos compartilhados
  src/styles/index.css     tema Tailwind (@theme: cores, fontes) e utilitários
```

O alias `@/` aponta para `web/src`. Ao criar uma tela nova, adicione a rota em `src/app/App.tsx`, o item em `src/components/layout/navigation.ts` e o redirecionamento em `netlify.toml`.

## Deploy no Netlify

Produção: https://caderneta-financas-919.netlify.app (projeto `caderneta-financas-919`, time `edivararaujo`).

```bash
npx netlify login                 # uma vez
npm run deploy                    # = netlify deploy --build --prod (use --filter web se pedir)
```

- A API roda como Netlify Function v2 em `web/netlify/functions/api.mts` (rota `/api/*`). Ela **precisa** ficar dentro de `web/` (o deploy é do pacote `web`) e ser `.mts` (ESM), senão o Netlify não registra a rota.
- O banco é o Netlify Database. A conexão chega em `NETLIFY_DB_URL` (via `Netlify.env`); o `JWT_SECRET` está nas variáveis do projeto.
- **Mudou o schema?** `npm run db:migrate` (gera a migração do Prisma) → `npm run db:sync-netlify` (copia para `web/netlify/database/migrations`) → `npm run deploy`. O Netlify aplica as migrações pendentes no deploy. Migrações já aplicadas não podem ser editadas.
- No `netlify.toml` não existe regra `/*` genérica de propósito: ela capturaria `/api/*`. Ao criar uma página nova no React, adicione a rota dela lá.

## Testes

```bash
npm test          # precisa do PostgreSQL rodando (npm run db:up)
```
