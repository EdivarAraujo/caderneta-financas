import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Card, Empty } from '@/components/ui';
import { money, moneyCompact, percent } from '@/lib/format';
import type { Summary } from '@/types';
import { chart } from './chartTheme';

/** Pizza de despesas por categoria + legenda com valores. */
export function CategoryDonut({ data, totalCents }: { data: Summary['byCategory']; totalCents: number }) {
  return (
    <Card title="Para onde foi o dinheiro">
      {!data.length ? (
        <Empty title="Nenhuma despesa neste mês" />
      ) : (
        <div className="grid items-center gap-4 sm:grid-cols-[180px_1fr]">
          <div className="relative h-44">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={data} dataKey="totalCents" nameKey="name" innerRadius="62%" outerRadius="100%" paddingAngle={2} stroke="none">
                  {data.map((c) => (
                    <Cell key={c.name} fill={c.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={chart.tooltip} itemStyle={{ color: chart.tooltip.color }} formatter={(v) => money(Number(v))} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[10px] tracking-widest text-ink-faint uppercase">total</span>
              <span className="num text-sm font-medium">{moneyCompact(totalCents)}</span>
            </div>
          </div>

          <ul className="space-y-2 text-sm">
            {data.slice(0, 7).map((c) => (
              <li key={c.name} className="flex items-center gap-2">
                <span className="size-2.5 shrink-0 rounded-sm" style={{ background: c.color }} />
                <span className="truncate">{c.name}</span>
                <span className="mx-1 flex-1 border-b border-dotted border-line" />
                <span className="num text-ink-soft">{money(c.totalCents)}</span>
                <span className="num w-10 text-right text-xs text-ink-faint">{percent(c.totalCents / totalCents)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
