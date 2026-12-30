import { Button, Card, Field, Select } from '@/components/ui';
import type { ColumnMapping } from '@/hooks/useImports';

type Props = {
  headers: string[];
  sample: Record<string, string>[];
  mapping: ColumnMapping;
  onChange: (m: ColumnMapping) => void;
  onContinue: () => void;
  pending: boolean;
};

const LABELS = { date: 'Data', description: 'Descrição', amount: 'Valor' } as const;

/** Etapa 2 (só CSV desconhecido): dizer qual coluna é data, descrição e valor. */
export function ColumnMappingStep({ headers, sample, mapping, onChange, onContinue, pending }: Props) {
  return (
    <Card title="2. Quais colunas são o quê?">
      <div className="grid gap-4 md:grid-cols-3">
        {(Object.keys(LABELS) as (keyof typeof LABELS)[]).map((k) => (
          <Field key={k} label={LABELS[k]}>
            <Select value={mapping[k]} onChange={(e) => onChange({ ...mapping, [k]: e.target.value })}>
              {headers.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </Select>
          </Field>
        ))}
      </div>

      <label className="mt-3 flex items-center gap-2 text-sm">
        <input type="checkbox" checked={mapping.invert} onChange={(e) => onChange({ ...mapping, invert: e.target.checked })} />
        Compras aparecem com valor positivo (comum em faturas de cartão) — inverter o sinal
      </label>

      <div className="mt-4 overflow-x-auto rounded-lg border border-line">
        <table className="w-full text-xs">
          <thead>
            <tr className="bg-paper">
              {headers.map((h) => (
                <th key={h} className="px-3 py-2 text-left font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sample.map((r, i) => (
              <tr key={i} className="border-t border-line">
                {headers.map((h) => (
                  <td key={h} className="num px-3 py-1.5">
                    {r[h]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex justify-end">
        <Button onClick={onContinue} disabled={pending}>
          Continuar
        </Button>
      </div>
    </Card>
  );
}
