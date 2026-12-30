import { useMutation, useQuery } from '@tanstack/react-query';
import { api, qs } from '@/services/api';
import type { Paged, Transaction } from '@/types';
import { useInvalidateMoney } from './useInvalidateMoney';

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

export const exportUrl = (f: TxFilters) => `/api/transactions/export${qs({ ...f })}`;

export type NewTransaction = {
  accountId: string;
  date: string;
  description: string;
  amountCents: number;
  type: 'EXPENSE' | 'INCOME';
  categoryId: string | null;
  installments: number;
  notes: string | null;
};

export type TransactionPatch = {
  date: string;
  description: string;
  amountCents: number;
  categoryId: string | null;
  notes: string | null;
};

export function useSaveTransaction(editingId?: string) {
  const invalidate = useInvalidateMoney();
  return useMutation({
    // criar devolve a lista de parcelas; editar devolve o lançamento alterado
    mutationFn: (body: NewTransaction | TransactionPatch): Promise<Transaction | Transaction[]> =>
      editingId ? api.put<Transaction>(`/transactions/${editingId}`, body) : api.post<Transaction[]>('/transactions', body),
    onSuccess: invalidate,
  });
}

export function useDeleteTransaction() {
  const invalidate = useInvalidateMoney();
  return useMutation({
    mutationFn: ({ id, group }: { id: string; group?: boolean }) => api.del(`/transactions/${id}${group ? '?group=true' : ''}`),
    onSuccess: invalidate,
  });
}
