import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { AccountsPage } from '@/features/accounts/AccountsPage';
import { AuthPage } from '@/features/auth/AuthPage';
import { BudgetsPage } from '@/features/budgets/BudgetsPage';
import { CategoriesPage } from '@/features/categories/CategoriesPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { ImportPage } from '@/features/import/ImportPage';
import { InvoicesPage } from '@/features/invoices/InvoicesPage';
import { TransactionsPage } from '@/features/transactions/TransactionsPage';
import { GuestOnly, RequireAuth } from './guards';

/**
 * Rotas do app. Ao criar uma página nova, adicione a rota também no netlify.toml
 * (lá não há regra "/*" genérica, para não capturar /api/*).
 */
export function App() {
  return (
    <Routes>
      <Route path="/login" element={<GuestOnly><AuthPage mode="login" /></GuestOnly>} />
      <Route path="/cadastro" element={<GuestOnly><AuthPage mode="register" /></GuestOnly>} />
      <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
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
