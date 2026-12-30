import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { api } from '@/services/api';
import type { User } from '@/types';

export const useMe = () =>
  useQuery({
    queryKey: ['me'],
    queryFn: () => api.get<User>('/auth/me'),
    retry: false,
    staleTime: 5 * 60_000,
  });

export type Credentials = { name?: string; email: string; password: string };

export function useAuthSubmit(mode: 'login' | 'register') {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: (v: Credentials) => api.post<User>(mode === 'login' ? '/auth/login' : '/auth/register', v),
    onSuccess: (user) => {
      qc.setQueryData(['me'], user);
      navigate('/');
    },
  });
}

export function useLogout() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return async () => {
    await api.post('/auth/logout');
    qc.clear();
    navigate('/login');
  };
}
