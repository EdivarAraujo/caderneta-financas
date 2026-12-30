import { useState } from 'react';
import { Button, ConfirmModal, Empty, Loading, PageHeader } from '@/components/ui';
import { useAccounts, useDeleteAccount } from '@/hooks/useAccounts';
import type { Account } from '@/types';
import { AccountCard } from './components/AccountCard';
import { AccountForm } from './components/AccountForm';

export function AccountsPage() {
  const { data: accounts = [], isLoading } = useAccounts();
  const del = useDeleteAccount();
  const [form, setForm] = useState<{ open: boolean; editing: Account | null }>({ open: false, editing: null });
  const [deleting, setDeleting] = useState<Account | null>(null);

  return (
    <>
      <PageHeader kicker="Onde está o dinheiro" title="Contas e cartões">
        <Button onClick={() => setForm({ open: true, editing: null })}>+ Nova conta</Button>
      </PageHeader>

      {isLoading ? (
        <Loading />
      ) : !accounts.length ? (
        <Empty title="Nenhuma conta ainda">Cadastre seus cartões Nubank, Digio e a conta PagBank para começar.</Empty>
      ) : (
        <div className="stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((a) => (
            <AccountCard key={a.id} account={a} onEdit={() => setForm({ open: true, editing: a })} onDelete={() => setDeleting(a)} />
          ))}
        </div>
      )}

      <AccountForm open={form.open} editing={form.editing} onClose={() => setForm({ open: false, editing: null })} />

      <ConfirmModal
        open={!!deleting}
        title="Excluir conta"
        confirmLabel="Excluir conta"
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && del.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
        pending={del.isPending}
        error={del.error}
      >
        Excluir <strong>{deleting?.name}</strong> apaga também <strong>todos os lançamentos</strong> e faturas dela. Isso não pode ser desfeito.
      </ConfirmModal>
    </>
  );
}
