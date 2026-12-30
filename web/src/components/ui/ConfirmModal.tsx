import type { ReactNode } from 'react';
import { Button } from './Button';
import { ErrorBox } from './ErrorBox';
import { Modal } from './Modal';

type ConfirmModalProps = {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  pending?: boolean;
  error?: unknown;
  /** botões extras entre "Cancelar" e a confirmação */
  extraActions?: ReactNode;
};

/** Confirmação para ações destrutivas (excluir, desfazer). */
export function ConfirmModal({ open, title, children, confirmLabel, onConfirm, onClose, pending, error, extraActions }: ConfirmModalProps) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <div className="text-sm">{children}</div>
      <ErrorBox error={error} />
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancelar
        </Button>
        {extraActions}
        <Button variant="destructive" onClick={onConfirm} disabled={pending}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
