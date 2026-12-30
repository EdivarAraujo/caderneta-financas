import { useQueryClient } from '@tanstack/react-query';

/** Chaves de cache que dependem de transações (saldo, relatórios, faturas…). */
const MONEY_KEYS = ['transactions', 'summary', 'monthly', 'budgets', 'accounts', 'invoices', 'invoice', 'categories'];

export function useInvalidateMoney() {
  const qc = useQueryClient();
  return () => Promise.all(MONEY_KEYS.map((k) => qc.invalidateQueries({ queryKey: [k] })));
}
