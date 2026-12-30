import { Card } from '@/components/ui';
import { cn } from '@/lib/cn';
import { money, percent } from '@/lib/format';
import type { Summary } from '@/types';

function Delta({ now, before, inverse }: { now: number; before: number; inverse?: boolean }) {
  if (!before) return <span className="text-xs text-ink-faint">sem dados do mês anterior</span>;
  const diff = (now - before) / before;
  const good = inverse ? diff <= 0 : diff >= 0;
  return (
    <span className={cn('num text-xs font-medium', good ? 'text-income' : 'text-expense')}>
      {diff >= 0 ? '▲' : '▼'} {percent(Math.abs(diff))} <span className="text-ink-faint">vs. mês anterior</span>
    </span>
  );
}

const label = 'text-xs font-semibold tracking-widest uppercase';

/** Receitas, despesas e saldo do mês. */
export function KpiCards({ summary }: { summary: Summary }) {
  const { current, previous } = summary;
  const positive = current.balanceCents >= 0;

  return (
    <div className="grid gap-4 md:grid-cols-3">
      <Card>
        <p className={cn(label, 'text-ink-faint')}>Receitas</p>
        <p className="num mt-2 text-3xl font-medium text-income">{money(current.incomeCents)}</p>
        <Delta now={current.incomeCents} before={previous.incomeCents} />
      </Card>
      <Card>
        <p className={cn(label, 'text-ink-faint')}>Despesas</p>
        <p className="num mt-2 text-3xl font-medium text-expense">{money(current.expenseCents)}</p>
        <Delta now={current.expenseCents} before={previous.expenseCents} inverse />
      </Card>
      <Card className={cn('border-transparent text-paper', positive ? 'bg-income' : 'bg-expense')}>
        <p className={cn(label, 'opacity-70')}>Saldo do mês</p>
        <p className="num mt-2 text-3xl font-medium">{money(current.balanceCents)}</p>
        <span className="text-xs opacity-70">
          {current.incomeCents
            ? `${percent(Math.max(0, current.balanceCents) / current.incomeCents)} da renda guardada`
            : 'receitas − despesas'}
        </span>
      </Card>
    </div>
  );
}
