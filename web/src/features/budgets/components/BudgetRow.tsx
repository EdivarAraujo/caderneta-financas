import { ProgressBar } from '@/components/ui';
import { cn } from '@/lib/cn';
import { money, percent } from '@/lib/format';
import type { BudgetItem } from '@/types';
import { LimitInput } from './LimitInput';

const STATUS_TEXT: Record<BudgetItem['status'], string> = {
  over: '⚠ estourou',
  warning: 'perto do limite',
  ok: 'dentro do limite',
  none: '',
};

export function BudgetRow({ item: i, month }: { item: BudgetItem; month: string }) {
  return (
    <li className="grid items-center gap-4 px-5 py-4 md:grid-cols-[1.2fr_2fr_170px]">
      <div className="flex items-center gap-3">
        <span className="size-3 rounded-sm" style={{ background: i.category.color }} />
        <span className="font-medium">{i.category.name}</span>
      </div>

      <div>
        {i.limitCents ? (
          <>
            <div className="mb-1 flex justify-between text-xs">
              <span className="num">
                {money(i.spentCents)} · {percent(i.ratio ?? 0)}
              </span>
              <span
                className={cn(
                  i.status === 'over' && 'font-semibold text-expense',
                  i.status === 'warning' && 'font-semibold text-warn-ink',
                  i.status === 'ok' && 'text-ink-faint',
                )}
              >
                {STATUS_TEXT[i.status]}
              </span>
            </div>
            <ProgressBar ratio={i.ratio ?? 0} status={i.status} />
          </>
        ) : (
          <span className="num text-xs text-ink-faint">gasto no mês: {money(i.spentCents)}</span>
        )}
      </div>

      <LimitInput item={i} month={month} />
    </li>
  );
}
