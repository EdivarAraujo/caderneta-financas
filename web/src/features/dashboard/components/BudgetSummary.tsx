import { Link } from 'react-router-dom';
import { Card, Empty, ProgressBar, TextLink } from '@/components/ui';
import { money } from '@/lib/format';
import type { BudgetItem } from '@/types';

/** Os 5 orçamentos mais próximos do limite. */
export function BudgetSummary({ items }: { items: BudgetItem[] }) {
  const tracked = items.filter((b) => b.limitCents).sort((a, b) => (b.ratio ?? 0) - (a.ratio ?? 0));

  return (
    <Card title="Orçamentos do mês" aside={<TextLink to="/orcamentos">Editar</TextLink>}>
      {!tracked.length ? (
        <Empty title="Nenhum limite definido">
          Defina quanto quer gastar por categoria em{' '}
          <Link className="underline" to="/orcamentos">
            Orçamentos
          </Link>
          .
        </Empty>
      ) : (
        <ul className="space-y-4">
          {tracked.slice(0, 5).map((b) => (
            <li key={b.category.id}>
              <div className="mb-1 flex justify-between text-sm">
                <span>{b.category.name}</span>
                <span className="num text-ink-soft">
                  {money(b.spentCents)} <span className="text-ink-faint">/ {money(b.limitCents!)}</span>
                </span>
              </div>
              <ProgressBar ratio={b.ratio ?? 0} status={b.status} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
