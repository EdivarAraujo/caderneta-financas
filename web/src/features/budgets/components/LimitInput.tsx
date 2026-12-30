import { useEffect, useState } from 'react';
import { ErrorBox, Input } from '@/components/ui';
import { useSaveBudget } from '@/hooks/useBudgets';
import { centsToInput, parseMoney } from '@/lib/format';
import type { BudgetItem } from '@/types';

/** Campo do limite: salva ao sair do campo (ou Enter); vazio remove o limite. */
export function LimitInput({ item, month }: { item: BudgetItem; month: string }) {
  const save = useSaveBudget(month);
  const initial = item.limitCents ? centsToInput(item.limitCents) : '';
  const [value, setValue] = useState(initial);
  useEffect(() => setValue(initial), [initial]);

  return (
    <div>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs text-ink-faint">R$</span>
        <Input
          className="num pl-9 text-right"
          inputMode="decimal"
          placeholder="sem limite"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={() => save.mutate({ item, cents: parseMoney(value) })}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          aria-label={`Limite de ${item.category.name}`}
        />
      </div>
      <ErrorBox error={save.error} />
    </div>
  );
}
