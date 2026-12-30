import { cn } from '@/lib/cn';
import { money } from '@/lib/format';

/** Valor em reais. Com `signed`, despesa fica terracota, receita verde e ganha "+". */
export function Money({ cents, signed = false, className }: { cents: number; signed?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'num whitespace-nowrap',
        signed && (cents < 0 ? 'text-expense' : cents > 0 ? 'text-income' : 'text-ink-faint'),
        className,
      )}
    >
      {signed && cents > 0 ? '+' : ''}
      {money(cents)}
    </span>
  );
}
