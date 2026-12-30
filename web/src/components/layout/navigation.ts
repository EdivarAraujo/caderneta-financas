/** Itens do menu lateral, na ordem em que aparecem. */
export const NAV_ITEMS = [
  { to: '/', label: 'Painel' },
  { to: '/transacoes', label: 'Lançamentos' },
  { to: '/faturas', label: 'Faturas' },
  { to: '/orcamentos', label: 'Orçamentos' },
  { to: '/importar', label: 'Importar extrato' },
  { to: '/contas', label: 'Contas e cartões' },
  { to: '/categorias', label: 'Categorias e regras' },
] as const;
