import { Card, Input, MonthPicker, Select } from '@/components/ui';
import { AccountSelect } from '@/features/accounts/components/AccountSelect';
import { CategorySelect } from '@/features/categories/components/CategorySelect';

export type FilterState = {
  month: string;
  allPeriod: boolean;
  accountId: string;
  categoryId: string;
  type: string;
  q: string;
};

type Props = { value: FilterState; onChange: (patch: Partial<FilterState>) => void };

export function TransactionFilters({ value: f, onChange }: Props) {
  return (
    <Card className="mb-6">
      <div className="grid gap-3 md:grid-cols-[auto_1fr_1fr_1fr_auto]">
        <div className="flex items-center gap-2">
          {f.allPeriod ? (
            <span className="px-2 text-sm font-semibold">Todo o período</span>
          ) : (
            <MonthPicker value={f.month} onChange={(month) => onChange({ month })} />
          )}
          <label className="flex items-center gap-1 text-xs text-ink-soft">
            <input type="checkbox" checked={f.allPeriod} onChange={(e) => onChange({ allPeriod: e.target.checked })} /> tudo
          </label>
        </div>
        <AccountSelect value={f.accountId} onChange={(accountId) => onChange({ accountId })} />
        <CategorySelect
          value={f.categoryId}
          onChange={(categoryId) => onChange({ categoryId })}
          emptyLabel="Todas as categorias"
          extraOptions={[{ value: 'none', label: '— Sem categoria —' }]}
        />
        <Select value={f.type} onChange={(e) => onChange({ type: e.target.value })} aria-label="Tipo">
          <option value="">Entradas e saídas</option>
          <option value="EXPENSE">Só despesas</option>
          <option value="INCOME">Só receitas</option>
        </Select>
        <Input placeholder="Buscar descrição…" value={f.q} onChange={(e) => onChange({ q: e.target.value })} aria-label="Buscar" />
      </div>
    </Card>
  );
}
