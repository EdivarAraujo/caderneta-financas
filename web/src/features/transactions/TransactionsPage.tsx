import { useState } from 'react';
import { Empty, Loading, PageHeader } from '@/components/ui';
import { exportUrl, useTransactions } from '@/hooks/useTransactions';
import { currentMonth, monthBounds } from '@/lib/format';
import type { Transaction } from '@/types';
import { DeleteTransactionModal } from './components/DeleteTransactionModal';
import { TransactionFilters, type FilterState } from './components/TransactionFilters';
import { TransactionForm } from './components/TransactionForm';
import { TransactionTable } from './components/TransactionTable';

const PAGE_SIZE = 50;

export function TransactionsPage() {
  const [filters, setFilters] = useState<FilterState>({ month: currentMonth(), allPeriod: false, accountId: '', categoryId: '', type: '', q: '' });
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);

  const query = {
    ...(filters.allPeriod ? {} : monthBounds(filters.month)),
    accountId: filters.accountId || undefined,
    categoryId: filters.categoryId || undefined,
    type: filters.type || undefined,
    q: filters.q.trim() || undefined,
  };
  const { data, isLoading } = useTransactions({ ...query, page, pageSize: PAGE_SIZE });
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <>
      <PageHeader kicker="Livro-caixa" title="Lançamentos">
        <a href={exportUrl(query)} className="rounded-lg border border-ink/80 px-4 py-2 text-sm font-medium hover:bg-ink hover:text-paper">
          Exportar CSV
        </a>
      </PageHeader>

      <TransactionFilters
        value={filters}
        onChange={(patch) => {
          setFilters((f) => ({ ...f, ...patch }));
          setPage(1);
        }}
      />

      {isLoading ? (
        <Loading />
      ) : !data?.items.length ? (
        <Empty title="Nenhum lançamento encontrado">Ajuste os filtros ou crie um novo lançamento.</Empty>
      ) : (
        <TransactionTable data={data} pages={pages} onPage={setPage} onEdit={setEditing} onDelete={setDeleting} />
      )}

      <TransactionForm open={!!editing} editing={editing} onClose={() => setEditing(null)} />
      <DeleteTransactionModal transaction={deleting} onClose={() => setDeleting(null)} />
    </>
  );
}
