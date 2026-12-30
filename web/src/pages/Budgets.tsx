import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Button, Card, ErrorBox, Loading, Money, MonthPicker, PageHeader, ProgressBar } from '../components/ui';
import { api } from '../lib/api';
import { addMonths, centsToInput, currentMonth, money, monthLabel, parseMoney, percent } from '../lib/format';
import { useBudgets } from '../lib/queries';
import type { BudgetItem } from '../lib/types';

function LimitInput({ item, month }: { item: BudgetItem; month: string }) {
  const qc = useQueryClient();
  const [value, setValue] = useState(item.limitCents ? centsToInput(item.limitCents) : '');
  useEffect(() => setValue(item.limitCents ? centsToInput(item.limitCents) : ''), [item.limitCents]);

  const save = useMutation({
    mutationFn: async () => {
      const cents = parseMoney(value);
      if (!cents) return item.budgetId ? api.del(`/budgets/${item.budgetId}`) : null;
      if (cents === item.limitCents) return null;
      return api.put('/budgets', { categoryId: item.category.id, month, limitCents: cents });
    },
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['budgets'] })]),
  });

  return (
    <div>
      <div className="relative">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-ink-faint">R$</span>
        <input
          className="field num !pl-9 text-right"
          inputMode="decimal"
          placeholder="sem limite"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={() => save.mutate()}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          aria-label={`Limite de ${item.category.name}`}
        />
      </div>
      {save.error && <ErrorBox error={save.error} />}
    </div>
  );
}

const STATUS_TEXT = { over: 'estourou', warning: 'perto do limite', ok: 'dentro do limite', none: '' };

export function BudgetsPage() {
  const [month, setMonth] = useState(currentMonth());
  const { data, isLoading } = useBudgets(month);
  const qc = useQueryClient();
  const copy = useMutation({
    mutationFn: () => api.post<{ copied: number }>('/budgets/copy', { from: addMonths(month, -1), to: month }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budgets'] }),
  });

  const items = data?.items ?? [];
  const withLimit = items.filter((i) => i.limitCents);
  const totalLimit = withLimit.reduce((s, i) => s + (i.limitCents ?? 0), 0);
  const totalSpent = withLimit.reduce((s, i) => s + i.spentCents, 0);
  const ratio = totalLimit ? totalSpent / totalLimit : 0;
  const overall = ratio >= 1 ? 'over' : ratio >= 0.8 ? 'warning' : 'ok';

  return (
    <>
      <PageHeader kicker="Planejamento" title="Orçamentos">
        <Button variant="outline" onClick={() => copy.mutate()} disabled={copy.isPending}>Copiar do mês anterior</Button>
        <MonthPicker value={month} onChange={setMonth} />
      </PageHeader>
      {copy.data && <p className="mb-4 text-sm text-ink-soft">{copy.data.copied} limite(s) copiados de {monthLabel(addMonths(month, -1))}.</p>}

      {isLoading ? <Loading /> : (
        <div className="stagger space-y-6">
          {totalLimit > 0 && (
            <Card>
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-ink-faint">Total planejado</p>
                  <p className="num text-3xl"><Money cents={totalSpent} /> <span className="text-lg text-ink-faint">de {money(totalLimit)}</span></p>
                </div>
                <p className="num text-sm text-ink-soft">
                  {totalLimit - totalSpent >= 0 ? `Restam ${money(totalLimit - totalSpent)}` : `Passou ${money(totalSpent - totalLimit)}`} · {percent(ratio)}
                </p>
              </div>
              <ProgressBar ratio={ratio} status={overall} />
            </Card>
          )}

          <Card className="!p-0">
            <ul className="divide-y divide-line">
              {items.map((i) => (
                <li key={i.category.id} className="grid items-center gap-4 px-5 py-4 md:grid-cols-[1.2fr_2fr_170px]">
                  <div className="flex items-center gap-3">
                    <span className="h-3 w-3 rounded-sm" style={{ background: i.category.color }} />
                    <span className="font-medium">{i.category.name}</span>
                  </div>
                  <div>
                    {i.limitCents ? (
                      <>
                        <div className="mb-1 flex justify-between text-xs">
                          <span className="num">{money(i.spentCents)} · {percent(i.ratio ?? 0)}</span>
                          <span className={i.status === 'over' ? 'font-semibold text-expense' : i.status === 'warning' ? 'font-semibold text-[#8a6416]' : 'text-ink-faint'}>
                            {i.status === 'over' ? '⚠ ' : ''}{STATUS_TEXT[i.status]}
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
              ))}
            </ul>
          </Card>
          <p className="text-xs text-ink-faint">Digite o limite e saia do campo para salvar. Deixe vazio para remover. O alerta aparece a partir de 80%.</p>
        </div>
      )}
    </>
  );
}
