import { useState } from 'react';
import { Card, ErrorBox } from '@/components/ui';
import { useImportHistory, useUndoImport } from '@/hooks/useImports';
import { dateBR } from '@/lib/format';

/** Últimas importações, com "Desfazer" em dois cliques (o segundo confirma). */
export function ImportHistory() {
  const history = useImportHistory();
  const undo = useUndoImport();
  const [confirmId, setConfirmId] = useState<string | null>(null);

  return (
    <Card title="Importações recentes">
      {!history.data?.length ? (
        <p className="text-sm text-ink-faint">Nenhuma ainda.</p>
      ) : (
        <ul className="space-y-3 text-sm">
          {history.data.map((b) => (
            <li key={b.id} className="flex items-start justify-between gap-2 border-b border-line pb-3 last:border-0">
              <div className="min-w-0">
                <p className="truncate font-medium">{b.fileName}</p>
                <p className="text-xs text-ink-faint">
                  {b.account.name} · {b.importedCount} itens · {dateBR(b.createdAt)}
                </p>
              </div>
              <button
                className="shrink-0 text-xs font-semibold text-expense hover:underline"
                onClick={() => (confirmId === b.id ? undo.mutate(b.id, { onSettled: () => setConfirmId(null) }) : setConfirmId(b.id))}
                onBlur={() => setConfirmId(null)}
                disabled={undo.isPending}
              >
                {confirmId === b.id ? `Apagar ${b.importedCount}?` : 'Desfazer'}
              </button>
            </li>
          ))}
        </ul>
      )}
      <ErrorBox error={undo.error} />
    </Card>
  );
}
