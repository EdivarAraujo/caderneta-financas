import { Badge, Button, Card, ErrorBox, Field, Input, Money } from '@/components/ui';
import { CategorySelect } from '@/features/categories/components/CategorySelect';
import { cn } from '@/lib/cn';
import { dateBR, monthLabel } from '@/lib/format';
import type { ImportFormat, PreviewRow } from '@/types';
import { FORMAT_LABEL } from '../constants';

export type ReviewRow = PreviewRow & { include: boolean };

type Props = {
  rows: ReviewRow[];
  format: ImportFormat;
  isCard: boolean;
  invoiceMonth: string;
  onInvoiceMonth: (m: string) => void;
  onRows: (rows: ReviewRow[]) => void;
  onCommit: () => void;
  pending: boolean;
  error: unknown;
};

/** Etapa final: conferir linhas (duplicadas vêm desmarcadas), ajustar categorias e importar. */
export function PreviewStep({ rows, format, isCard, invoiceMonth, onInvoiceMonth, onRows, onCommit, pending, error }: Props) {
  const selected = rows.filter((r) => r.include);
  const selectedSum = selected.reduce((s, r) => s + r.amountCents, 0);
  const update = (i: number, patch: Partial<ReviewRow>) => onRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  return (
    <Card title="Confira antes de importar" aside={<Badge>{FORMAT_LABEL[format]}</Badge>}>
      <div className="mb-4 flex flex-wrap items-end gap-4 text-sm">
        <span>
          <strong className="num">{rows.length}</strong> linhas
        </span>
        <span className="text-ink-soft">
          <strong className="num">{rows.filter((r) => r.duplicate).length}</strong> já importadas (desmarcadas)
        </span>
        <span className="text-ink-soft">
          <strong className="num">{rows.filter((r) => r.categoryId).length}</strong> categorizadas pelas regras
        </span>
        {isCard && (
          <div className="ml-auto w-48">
            <Field label="Fatura" hint={invoiceMonth ? monthLabel(invoiceMonth) : 'calcular pela data de cada compra'}>
              <Input type="month" className="num" value={invoiceMonth} onChange={(e) => onInvoiceMonth(e.target.value)} />
            </Field>
          </div>
        )}
      </div>

      <div className="max-h-[55vh] overflow-auto rounded-lg border border-line">
        <table className="ledger w-full text-sm">
          <thead className="sticky top-0 bg-sheet">
            <tr className="border-b-2 border-ink text-left text-[11px] tracking-widest text-ink-faint uppercase">
              <th className="px-3 py-2">
                <input
                  type="checkbox"
                  aria-label="Selecionar todas"
                  checked={rows.every((r) => r.include)}
                  onChange={(e) => onRows(rows.map((r) => ({ ...r, include: e.target.checked })))}
                />
              </th>
              <th className="px-2 py-2">Data</th>
              <th className="px-2 py-2">Descrição</th>
              <th className="px-2 py-2">Categoria</th>
              <th className="px-3 py-2 text-right">Valor</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.hash} className={cn(!r.include && 'opacity-45')}>
                <td className="px-3 py-1.5">
                  <input type="checkbox" checked={r.include} onChange={(e) => update(i, { include: e.target.checked })} aria-label={`Importar ${r.description}`} />
                </td>
                <td className="num px-2 py-1.5 whitespace-nowrap text-ink-soft">{dateBR(r.date)}</td>
                <td className="px-2 py-1.5">
                  {r.description}
                  {r.duplicate && <span className="ml-2 rounded bg-warn-soft px-1.5 text-[10px] font-semibold text-warn-ink uppercase">duplicada</span>}
                </td>
                <td className="px-2 py-1.5">
                  <CategorySelect
                    value={r.categoryId ?? ''}
                    onChange={(id) => update(i, { categoryId: id || null })}
                    emptyLabel="— sem categoria —"
                    className="py-1 text-xs"
                  />
                </td>
                <td className="px-3 py-1.5 text-right">
                  <Money cents={r.amountCents} signed />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-4">
        <span className="text-sm text-ink-soft">
          {selected.length} selecionadas · <Money cents={selectedSum} signed />
        </span>
        <Button onClick={onCommit} disabled={!selected.length || pending}>
          {pending ? 'Importando…' : `Importar ${selected.length}`}
        </Button>
      </div>
      <ErrorBox error={error} />
    </Card>
  );
}
