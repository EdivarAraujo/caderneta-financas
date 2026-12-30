import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card } from '@/components/ui';
import { money, moneyCompact, monthShort } from '@/lib/format';
import type { MonthlyPoint } from '@/types';
import { chart } from './chartTheme';

function Legend() {
  return (
    <span className="flex gap-3 text-xs text-ink-soft">
      <span className="flex items-center gap-1">
        <i className="size-2 rounded-sm bg-income" />
        Receitas
      </span>
      <span className="flex items-center gap-1">
        <i className="size-2 rounded-sm bg-expense" />
        Despesas
      </span>
    </span>
  );
}

/** Barras de receitas x despesas dos últimos 12 meses. */
export function MonthlyChart({ data }: { data: MonthlyPoint[] }) {
  const tick = { fontSize: 11, fill: chart.tick };
  return (
    <Card title="Últimos 12 meses" aside={<Legend />}>
      <div className="h-56">
        <ResponsiveContainer>
          <BarChart data={data} barGap={2}>
            <CartesianGrid vertical={false} stroke={chart.grid} strokeDasharray="2 4" />
            <XAxis dataKey="month" tickFormatter={monthShort} tick={tick} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={(v) => moneyCompact(v)} tick={tick} axisLine={false} tickLine={false} width={64} />
            <Tooltip
              contentStyle={chart.tooltip}
              cursor={{ fill: chart.cursor }}
              labelFormatter={(l) => monthShort(String(l))}
              formatter={(v, n) => [money(Number(v)), n === 'incomeCents' ? 'Receitas' : 'Despesas']}
            />
            <Bar dataKey="incomeCents" fill={chart.income} radius={[3, 3, 0, 0]} />
            <Bar dataKey="expenseCents" fill={chart.expense} radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
