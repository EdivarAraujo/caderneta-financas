import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, qs } from '@/services/api';
import type { BudgetItem } from '@/types';

export const useBudgets = (month: string) =>
  useQuery({
    queryKey: ['budgets', month],
    queryFn: () => api.get<{ month: string; items: BudgetItem[] }>(`/budgets${qs({ month })}`),
  });

/** Define, altera ou remove (cents = null) o limite de uma categoria no mês. */
export function useSaveBudget(month: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ item, cents }: { item: BudgetItem; cents: number | null }) => {
      if (!cents) return item.budgetId ? api.del(`/budgets/${item.budgetId}`) : Promise.resolve(null);
      if (cents === item.limitCents) return Promise.resolve(null);
      return api.put('/budgets', { categoryId: item.category.id, month, limitCents: cents });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budgets'] }),
  });
}

export function useCopyBudgets() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ from, to }: { from: string; to: string }) => api.post<{ copied: number }>('/budgets/copy', { from, to }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budgets'] }),
  });
}
