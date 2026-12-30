import { useState } from 'react';
import { TransactionForm } from '../components/TransactionForm';
import { Badge, Button, Card, Empty, ErrorBox, Loading, Modal, Money, MonthPicker, PageHeader, Select } from '../components/ui';
import { qs } from '../lib/api';
import { currentMonth, dateBR, monthBounds, monthShort } from '../lib/format';
import { useAccounts, useCategories, useDeleteTransaction, useTransactions } from '../lib/queries';
import type { Transaction } from '../lib/types';

const PAGE_SIZE = 50;

export function TransactionsPage() {
  const [month, setMonth] = useState(currentMonth());
  const [allPeriod, setAllPeriod] = useState(false);
  const [accountId, setAccountId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [type, setType] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);

  const { data: accounts = [] } = useAccounts();
  const { data: categories = [] } = useCategories();
  const filters = {
    ...(allPeriod ? {} : monthBounds(month)),
    accountId: accountId || undefined,
    categoryId: categoryId || undefined,
    type: type || undefined,
    q: q.trim() || undefined,
  };
  const { data, isLoading } = useTransactions({ ...filters, page, pageSize: PAGE_SIZE });
  const del = useDeleteTransaction();

  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <>
      <PageHeader kicker="Livro-caixa" title="Lançamentos">
        <a href={`/api/transactions/export${qs(filters)}`} className="rounded-lg border border-ink/80 px-4 py-2 text-sm font-medium hover:bg-ink hover:text-paper">
          Exportar CSV
        </a>
      </PageHeader>

      <Card className="mb-6">
        <div className="grid gap-3 md:grid-cols-[auto_1fr_1fr_1fr_auto]">
          <div className="flex items-center gap-2">
            {allPeriod ? <span className="px-2 text-sm font-semibold">Todo o período</span> : <MonthPicker value={month} onChange={reset(setMonth)} />}
            <label className="flex items-center gap-1 text-xs text-ink-soft">
              <input type="checkbox" checked={allPeriod} onChange={(e) => reset(setAllPeriod)(e.target.checked)} /> tudo
            </label>
          </div>
          <Select value={accountId} onChange={(e) => reset(setAccountId)(e.target.value)}>
            <option value="">Todas as contas</option>
            {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
          <Select value={categoryId} onChange={(e) => reset(setCategoryId)(e.target.value)}>
            <option value="">Todas as categorias</option>
            <option value="none">— Sem categoria —</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Select value={type} onChange={(e) => reset(setType)(e.target.value)}>
            <option value="">Entradas e saídas</option>
            <option value="EXPENSE">Só despesas</option>
            <option value="INCOME">Só receitas</option>
          </Select>
          <input className="field" placeholder="Buscar descrição…" value={q} onChange={(e) => reset(setQ)(e.target.value)} />
        </div>
      </Card>

      {isLoading ? (
        <Loading />
      ) : !data?.items.length ? (
        <Empty title="Nenhum lançamento encontrado">Ajuste os filtros ou crie um novo lançamento.</Empty>
      ) : (
        <Card className="!p-0 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="ledger w-full text-sm">
              <thead>
                <tr className="border-b-2 border-ink text-left text-[11px] uppercase tracking-widest text-ink-faint">
                  <th className="px-5 py-3 font-semibold">Data</th>
                  <th className="px-3 py-3 font-semibold">Descrição</th>
                  <th className="px-3 py-3 font-semibold">Categoria</th>
                  <th className="px-3 py-3 font-semibold">Conta</th>
                  <th className="px-5 py-3 text-right font-semibold">Valor</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.items.map((t) => (
                  <tr key={t.id} className="cursor-pointer" onClick={() => setEditing(t)}>
                    <td className="num whitespace-nowrap px-5 py-3 text-ink-soft">{dateBR(t.date)}</td>
                    <td className="px-3 py-3">
                      <span className="font-medium">{t.description}</span>
                      {t.installmentTotal && <span className="num ml-2 text-xs text-ink-faint">{t.installmentNumber}/{t.installmentTotal}</span>}
                      {t.invoiceMonth && <span className="ml-2 text-xs text-ink-faint">fatura {monthShort(t.invoiceMonth)}</span>}
                    </td>
                    <td className="px-3 py-3">
                      {t.category ? <Badge color={t.category.color}>{t.category.name}</Badge> : <span className="text-xs italic text-warn">sem categoria</span>}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-ink-soft">{t.account.name}</td>
                    <td className="px-5 py-3 text-right"><Money cents={t.amountCents} signed /></td>
                    <td className="pr-4">
                      <button
                        className="rounded px-2 py-1 text-ink-faint hover:bg-expense-soft hover:text-expense"
                        onClick={(e) => { e.stopPropagation(); setDeleting(t); }}
                        aria-label="Excluir"
                      >×</button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-ink">
                  <td colSpan={4} className="px-5 py-3 text-xs uppercase tracking-widest text-ink-faint">{data.total} lançamentos · saldo filtrado</td>
                  <td className="px-5 py-3 text-right font-semibold"><Money cents={data.sumCents} signed /></td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
          {pages > 1 && (
            <div className="flex items-center justify-end gap-2 border-t border-line px-5 py-3 text-sm">
              <Button variant="ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>‹ Anterior</Button>
              <span className="num">{page} / {pages}</span>
              <Button variant="ghost" disabled={page >= pages} onClick={() => setPage(page + 1)}>Próxima ›</Button>
            </div>
          )}
        </Card>
      )}

      <TransactionForm open={!!editing} editing={editing} onClose={() => setEditing(null)} />

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Excluir lançamento">
        {deleting && (
          <>
            <p className="text-sm">
              <strong>{deleting.description}</strong> — <Money cents={deleting.amountCents} signed /> em {dateBR(deleting.date)}
            </p>
            <ErrorBox error={del.error} />
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <Button variant="ghost" onClick={() => setDeleting(null)}>Cancelar</Button>
              {deleting.groupId && (
                <Button variant="outline" onClick={() => del.mutate({ id: deleting.id, group: true }, { onSuccess: () => setDeleting(null) })}>
                  Excluir todas as {deleting.installmentTotal} parcelas
                </Button>
              )}
              <Button className="!bg-expense" onClick={() => del.mutate({ id: deleting.id }, { onSuccess: () => setDeleting(null) })}>
                {deleting.groupId ? 'Só esta parcela' : 'Excluir'}
              </Button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
