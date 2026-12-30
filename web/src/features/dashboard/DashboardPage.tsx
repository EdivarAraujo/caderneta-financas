import { useState } from 'react';
import { ErrorBox, Loading, MonthPicker, PageHeader } from '@/components/ui';
import { AccountSelect } from '@/features/accounts/components/AccountSelect';
import { useBudgets } from '@/hooks/useBudgets';
import { useMonthly, useSummary } from '@/hooks/useReports';
import { useTransactions } from '@/hooks/useTransactions';
import { currentMonth, monthBounds } from '@/lib/format';
import { BudgetAlerts } from './components/BudgetAlerts';
import { BudgetSummary } from './components/BudgetSummary';
import { CategoryDonut } from './components/CategoryDonut';
import { KpiCards } from './components/KpiCards';
import { MonthlyChart } from './components/MonthlyChart';
import { RecentTransactions } from './components/RecentTransactions';

export function DashboardPage() {
  const [month, setMonth] = useState(currentMonth());
  const [accountId, setAccountId] = useState('');
  const account = accountId || undefined;

  const summary = useSummary(month, account);
  const monthly = useMonthly(month, account);
  const budgets = useBudgets(month);
  const recent = useTransactions({ ...monthBounds(month), accountId: account, pageSize: 6 });
  const budgetItems = budgets.data?.items ?? [];

  return (
    <>
      <PageHeader kicker="Visão geral" title="Painel">
        <AccountSelect value={accountId} onChange={setAccountId} className="w-auto" />
        <MonthPicker value={month} onChange={setMonth} />
      </PageHeader>

      <ErrorBox error={summary.error} />
      {!summary.data ? (
        !summary.error && <Loading />
      ) : (
        <div className="stagger space-y-6">
          <KpiCards summary={summary.data} />
          <BudgetAlerts items={budgetItems} />
          <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
            <CategoryDonut data={summary.data.byCategory} totalCents={summary.data.current.expenseCents} />
            <MonthlyChart data={monthly.data ?? []} />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <BudgetSummary items={budgetItems} />
            <RecentTransactions items={recent.data?.items ?? []} />
          </div>
        </div>
      )}
    </>
  );
}
