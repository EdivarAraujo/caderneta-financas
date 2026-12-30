import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import type { ImportBatch, ImportFormat, PreviewResult } from '@/types';
import { useInvalidateMoney } from './useInvalidateMoney';

export type ColumnMapping = { date: string; description: string; amount: string; invert: boolean };

export const useImportHistory = () => useQuery({ queryKey: ['imports'], queryFn: () => api.get<ImportBatch[]>('/imports') });

export function usePreviewImport() {
  return useMutation({
    mutationFn: ({ file, accountId, format, mapping }: { file: File; accountId: string; format: '' | ImportFormat; mapping: ColumnMapping | null }) => {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('accountId', accountId);
      if (format) fd.append('format', format);
      if (mapping) fd.append('mapping', JSON.stringify(mapping));
      return api.post<PreviewResult>('/imports/preview', fd);
    },
  });
}

export type CommitBody = {
  accountId: string;
  fileName: string;
  format: ImportFormat;
  invoiceMonth: string | null;
  rows: { date: string; description: string; amountCents: number; externalId: string | null; categoryId: string | null; include: boolean }[];
};

export function useCommitImport() {
  const qc = useQueryClient();
  const invalidate = useInvalidateMoney();
  return useMutation({
    mutationFn: (body: CommitBody) => api.post<{ imported: number; skipped: number }>('/imports/commit', body),
    onSuccess: () => Promise.all([invalidate(), qc.invalidateQueries({ queryKey: ['imports'] })]),
  });
}

export function useUndoImport() {
  const qc = useQueryClient();
  const invalidate = useInvalidateMoney();
  return useMutation({
    mutationFn: (id: string) => api.del<{ deleted: number }>(`/imports/${id}`),
    onSuccess: () => Promise.all([invalidate(), qc.invalidateQueries({ queryKey: ['imports'] })]),
  });
}
