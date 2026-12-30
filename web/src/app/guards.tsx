import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { Loading } from '@/components/ui';
import { useMe } from '@/hooks/useAuth';

/** Só renderiza se houver usuário logado; senão manda para /login. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { data, isLoading } = useMe();
  if (isLoading) return <Loading />;
  if (!data) return <Navigate to="/login" replace />;
  return children;
}

/** Login/cadastro: quem já está logado vai direto para o painel. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { data, isLoading } = useMe();
  if (isLoading) return <Loading />;
  if (data) return <Navigate to="/" replace />;
  return children;
}
