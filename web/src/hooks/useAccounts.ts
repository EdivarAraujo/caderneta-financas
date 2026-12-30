import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import type { Account, AccountType } from '@/types';
import { useInvalidateMoney } from './useInvalidateMoney';

export const useAccounts = () => useQuery({ queryKey: ['accounts'], queryFn: () => api.get<Account[]>('/accounts') });

export type AccountInput = {
  name: string;
  type: AccountType;
  institution: string | null;
  color: string;
  closingDay: number | null;
  dueDay: number | null;
};

export function useSaveAccount(id?: string) {
  const invalidate = useInvalidateMoney();
  return useMutation({
    mutationFn: (body: AccountInput) => (id ? api.put(`/accounts/${id}`, body) : api.post('/accounts', body)),
    onSuccess: invalidate,
  });
}

export function useDeleteAccount() {
  const invalidate = useInvalidateMoney();
  return useMutation({ mutationFn: (id: string) => api.del(`/accounts/${id}`), onSuccess: invalidate });
}
