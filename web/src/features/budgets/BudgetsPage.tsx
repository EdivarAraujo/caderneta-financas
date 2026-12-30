import { useState } from 'react';
import { Button, Card, ErrorBox, Loading, MonthPicker, PageHeader } from '@/components/ui';
import { useBudgets, useCopyBudgets } from '@/hooks/useBudgets';
import { addMonths, currentMonth, monthLabel } from '@/lib/format';
import { BudgetOverview } from './components/BudgetOverview';
import { BudgetRow } from './components/BudgetRow';

export function BudgetsPage() {
  const [month, setMonth] = useState(currentMonth());
  const { data, isLoading, error } = useBudgets(month);
  const copy = useCopyBudgets();
  const previous = addMonths(month, -1);
  const items = data?.items ?? [];

  return (
    <>
      <PageHeader kicker="Planejamento" title="Orçamentos">
        <Button variant="outline" onClick={() => copy.mutate({ from: previous, to: month })} disabled={copy.isPending}>
          Copiar do mês anterior
        </Button>
        <MonthPicker value={month} onChange={setMonth} />
      </PageHeader>

      {copy.data && (
        <p className="mb-4 text-sm text-ink-soft">
          {copy.data.copied} limite(s) copiados de {monthLabel(previous)}.
        </p>
      )}
      <ErrorBox error={error ?? copy.error} />

      {isLoading ? (
        <Loading />
      ) : (
        <div className="stagger space-y-6">
          <BudgetOverview items={items} />
          <Card padded={false}>
            <ul className="divide-y divide-line">
              {items.map((i) => (
                <BudgetRow key={i.category.id} item={i} month={month} />
              ))}
            </ul>
          </Card>
          <p className="text-xs text-ink-faint">Digite o limite e saia do campo para salvar. Deixe vazio para remover. O alerta aparece a partir de 80%.</p>
        </div>
      )}
    </>
  );
}
