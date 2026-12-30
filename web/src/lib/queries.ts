import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, qs } from './api';
import type { Account, BudgetItem, Category, MonthlyPoint, Paged, Rule, Summary, Transaction, User } from './types';

export const useMe = () =>
  useQuery({
    queryKey: ['me'],
    queryFn: () => api.get<User>('/auth/me'),
    retry: false,
    staleTime: 5 * 60_000,
  });

export const useAccounts = () => useQuery({ queryKey: ['accounts'], queryFn: () => api.get<Account[]>('/accounts') });
export const useCategories = () => useQuery({ queryKey: ['categories'], queryFn: () => api.get<Category[]>('/categories') });
export const useRules = () => useQuery({ queryKey: ['rules'], queryFn: () => api.get<Rule[]>('/rules') });

export interface TxFilters {
  from?: string;
  to?: string;
  accountId?: string;
  categoryId?: string;
  type?: string;
  q?: string;
  page?: number;
  pageSize?: number;
}

export const useTransactions = (f: TxFilters) =>
  useQuery({
    queryKey: ['transactions', f],
    queryFn: () => api.get<Paged<Transaction>>(`/transactions${qs({ ...f })}`),
    placeholderData: (prev) => prev,
  });

export const useSummary = (month: string, accountId?: string) =>
  useQuery({ queryKey: ['summary', month, accountId], queryFn: () => api.get<Summary>(`/reports/summary${qs({ month, accountId })}`) });

export const useMonthly = (month: string, accountId?: string) =>
  useQuery({
    queryKey: ['monthly', month, accountId],
    queryFn: () => api.get<MonthlyPoint[]>(`/reports/monthly${qs({ month, months: 12, accountId })}`),
  });

export const useBudgets = (month: string) =>
  useQuery({ queryKey: ['budgets', month], queryFn: () => api.get<{ month: string; items: BudgetItem[] }>(`/budgets${qs({ month })}`) });

/** Invalida tudo que depende de transações. */
export function useInvalidateMoney() {
  const qc = useQueryClient();
  return () =>
    Promise.all(
      ['transactions', 'summary', 'monthly', 'budgets', 'accounts', 'invoices', 'invoice', 'categories'].map((k) =>
        qc.invalidateQueries({ queryKey: [k] }),
      ),
    );
}

export function useDeleteTransaction() {
  const invalidate = useInvalidateMoney();
  return useMutation({
    mutationFn: ({ id, group }: { id: string; group?: boolean }) => api.del(`/transactions/${id}${group ? '?group=true' : ''}`),
    onSuccess: invalidate,
  });
}
