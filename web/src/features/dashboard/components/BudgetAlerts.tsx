import { Link } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { percent } from '@/lib/format';
import type { BudgetItem } from '@/types';

/** Faixa de aviso quando alguma categoria passou de 80% do limite. */
export function BudgetAlerts({ items }: { items: BudgetItem[] }) {
  const alerts = items.filter((b) => b.status === 'warning' || b.status === 'over');
  if (!alerts.length) return null;

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border-l-4 border-warn bg-warn-soft px-4 py-3 text-sm">
      <strong className="font-display text-base">Atenção ao orçamento:</strong>
      {alerts.map((a) => (
        <span key={a.category.id} className={cn(a.status === 'over' && 'font-semibold text-expense')}>
          {a.category.name} {percent(a.ratio ?? 0)}
        </span>
      ))}
      <Link to="/orcamentos" className="ml-auto font-semibold underline underline-offset-4">
        Ver orçamentos
      </Link>
    </div>
  );
}
