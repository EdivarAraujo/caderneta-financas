import { Button, ConfirmModal, Money } from '@/components/ui';
import { useDeleteTransaction } from '@/hooks/useTransactions';
import { dateBR } from '@/lib/format';
import type { Transaction } from '@/types';

/** Excluir um lançamento; se for parcelado, permite excluir todas as parcelas. */
export function DeleteTransactionModal({ transaction: t, onClose }: { transaction: Transaction | null; onClose: () => void }) {
  const del = useDeleteTransaction();
  if (!t) return null;

  return (
    <ConfirmModal
      open
      title="Excluir lançamento"
      confirmLabel={t.groupId ? 'Só esta parcela' : 'Excluir'}
      onClose={onClose}
      onConfirm={() => del.mutate({ id: t.id }, { onSuccess: onClose })}
      pending={del.isPending}
      error={del.error}
      extraActions={
        t.groupId && (
          <Button variant="outline" disabled={del.isPending} onClick={() => del.mutate({ id: t.id, group: true }, { onSuccess: onClose })}>
            Excluir todas as {t.installmentTotal} parcelas
          </Button>
        )
      }
    >
      <strong>{t.description}</strong> — <Money cents={t.amountCents} signed /> em {dateBR(t.date)}
    </ConfirmModal>
  );
}
