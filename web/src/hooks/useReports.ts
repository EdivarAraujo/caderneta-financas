import { useQuery } from '@tanstack/react-query';
import { api, qs } from '@/services/api';
import type { MonthlyPoint, Summary } from '@/types';

export const useSummary = (month: string, accountId?: string) =>
  useQuery({
    queryKey: ['summary', month, accountId],
    queryFn: () => api.get<Summary>(`/reports/summary${qs({ month, accountId })}`),
  });

export const useMonthly = (month: string, accountId?: string) =>
  useQuery({
    queryKey: ['monthly', month, accountId],
    queryFn: () => api.get<MonthlyPoint[]>(`/reports/monthly${qs({ month, months: 12, accountId })}`),
  });
