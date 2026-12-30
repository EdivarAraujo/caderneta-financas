import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';
import type { InvoiceDetail, InvoiceSummary } from '@/types';

export const useInvoiceList = (cardId: string) =>
  useQuery({
    queryKey: ['invoices', cardId],
    queryFn: () => api.get<{ currentMonth: string; invoices: InvoiceSummary[] }>(`/invoices/${cardId}`),
    enabled: !!cardId,
  });

export const useInvoice = (cardId: string, month: string) =>
  useQuery({
    queryKey: ['invoice', cardId, month],
    queryFn: () => api.get<InvoiceDetail>(`/invoices/${cardId}/${month}`),
    enabled: !!cardId && !!month,
  });

export function useSetInvoicePaid(cardId: string, month: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (paid: boolean) =>
      paid ? api.post(`/invoices/${cardId}/${month}/pay`) : api.del(`/invoices/${cardId}/${month}/pay`),
    onSuccess: () =>
      Promise.all([qc.invalidateQueries({ queryKey: ['invoices'] }), qc.invalidateQueries({ queryKey: ['invoice'] })]),
  });
}
