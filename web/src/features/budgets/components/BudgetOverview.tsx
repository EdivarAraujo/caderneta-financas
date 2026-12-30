import { Card, Money, ProgressBar } from '@/components/ui';
import { money, percent } from '@/lib/format';
import type { BudgetItem } from '@/types';

/** Soma de todos os limites do mês vs. o que já foi gasto nessas categorias. */
export function BudgetOverview({ items }: { items: BudgetItem[] }) {
  const withLimit = items.filter((i) => i.limitCents);
  const totalLimit = withLimit.reduce((s, i) => s + (i.limitCents ?? 0), 0);
  if (!totalLimit) return null;

  const totalSpent = withLimit.reduce((s, i) => s + i.spentCents, 0);
  const ratio = totalSpent / totalLimit;
  const left = totalLimit - totalSpent;

  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold tracking-widest text-ink-faint uppercase">Total planejado</p>
          <p className="num text-3xl">
            <Money cents={totalSpent} /> <span className="text-lg text-ink-faint">de {money(totalLimit)}</span>
          </p>
        </div>
        <p className="num text-sm text-ink-soft">
          {left >= 0 ? `Restam ${money(left)}` : `Passou ${money(-left)}`} · {percent(ratio)}
        </p>
      </div>
      <ProgressBar ratio={ratio} status={ratio >= 1 ? 'over' : ratio >= 0.8 ? 'warning' : 'ok'} />
    </Card>
  );
}
