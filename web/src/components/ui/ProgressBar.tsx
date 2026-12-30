import { cn } from '@/lib/cn';
import type { BudgetItem } from '@/types';

/** Barra de progresso do orçamento; a marca fina indica 80% (início do alerta). */
export function ProgressBar({ ratio, status }: { ratio: number; status: BudgetItem['status'] }) {
  return (
    <div className="relative h-2.5 overflow-hidden rounded-full bg-line/70">
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-700',
          status === 'over' ? 'bg-expense' : status === 'warning' ? 'bg-warn' : 'bg-income',
        )}
        style={{ width: `${Math.min(100, ratio * 100)}%` }}
      />
      <div className="absolute inset-y-0 left-[80%] w-px bg-ink/30" title="80%" />
    </div>
  );
}
