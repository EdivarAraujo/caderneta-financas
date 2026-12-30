import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import type { Category, CategoryKind, Rule } from '@/types';
import { useInvalidateMoney } from './useInvalidateMoney';

export const useCategories = () => useQuery({ queryKey: ['categories'], queryFn: () => api.get<Category[]>('/categories') });
export const useRules = () => useQuery({ queryKey: ['rules'], queryFn: () => api.get<Rule[]>('/rules') });

export function useSaveCategory(id?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; kind: CategoryKind; color: string }) =>
      id ? api.put(`/categories/${id}`, body) : api.post('/categories', body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categories'] }),
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  const invalidate = useInvalidateMoney();
  return useMutation({
    mutationFn: (id: string) => api.del(`/categories/${id}`),
    onSuccess: () => Promise.all([invalidate(), qc.invalidateQueries({ queryKey: ['rules'] })]),
  });
}

export function useCreateRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (r: { pattern: string; categoryId: string; priority?: number }) => api.post('/rules', r),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rules'] }),
  });
}

export function useDeleteRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.del(`/rules/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rules'] }),
  });
}

/** Aplica as regras aos lançamentos que ainda estão sem categoria. */
export function useApplyRules() {
  const invalidate = useInvalidateMoney();
  return useMutation({
    mutationFn: () => api.post<{ updated: number }>('/rules/apply', { overwrite: false }),
    onSuccess: invalidate,
  });
}
