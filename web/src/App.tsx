import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Loading } from './components/ui';
import { useMe } from './lib/queries';
import { AccountsPage } from './pages/Accounts';
import { AuthPage } from './pages/Auth';
import { BudgetsPage } from './pages/Budgets';
import { CategoriesPage } from './pages/Categories';
import { DashboardPage } from './pages/Dashboard';
import { ImportPage } from './pages/Import';
import { InvoicesPage } from './pages/Invoices';
import { TransactionsPage } from './pages/Transactions';

function RequireAuth({ children }: { children: ReactNode }) {
  const { data, isLoading } = useMe();
  if (isLoading) return <Loading />;
  if (!data) return <Navigate to="/login" replace />;
  return children;
}

function GuestOnly({ children }: { children: ReactNode }) {
  const { data, isLoading } = useMe();
  if (isLoading) return <Loading />;
  if (data) return <Navigate to="/" replace />;
  return children;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<GuestOnly><AuthPage mode="login" /></GuestOnly>} />
      <Route path="/cadastro" element={<GuestOnly><AuthPage mode="register" /></GuestOnly>} />
      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route index element={<DashboardPage />} />
        <Route path="transacoes" element={<TransactionsPage />} />
        <Route path="faturas" element={<InvoicesPage />} />
        <Route path="orcamentos" element={<BudgetsPage />} />
        <Route path="importar" element={<ImportPage />} />
        <Route path="contas" element={<AccountsPage />} />
        <Route path="categorias" element={<CategoriesPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
