import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, Empty, Loading, Money, MonthPicker, PageHeader, ProgressBar, Select } from '../components/ui';
import { currentMonth, dateBR, money, moneyCompact, monthBounds, monthShort, percent } from '../lib/format';
import { useAccounts, useBudgets, useMonthly, useSummary, useTransactions } from '../lib/queries';

function Delta({ now, before, inverse }: { now: number; before: number; inverse?: boolean }) {
  if (!before) return <span className="text-xs text-ink-faint">sem dados do mês anterior</span>;
  const diff = (now - before) / before;
  const good = inverse ? diff <= 0 : diff >= 0;
  return (
    <span className={`num text-xs font-medium ${good ? 'text-income' : 'text-expense'}`}>
      {diff >= 0 ? '▲' : '▼'} {percent(Math.abs(diff))} <span className="text-ink-faint">vs. mês anterior</span>
    </span>
  );
}

const tooltipStyle = { background: '#1b1a17', border: 'none', borderRadius: 8, color: '#f3ede2', fontFamily: 'IBM Plex Mono', fontSize: 12 };

export function DashboardPage() {
  const [month, setMonth] = useState(currentMonth());
  const [accountId, setAccountId] = useState('');
  const { data: accounts = [] } = useAccounts();
  const summary = useSummary(month, accountId || undefined);
  const monthly = useMonthly(month, accountId || undefined);
  const budgets = useBudgets(month);
  const recent = useTransactions({ ...monthBounds(month), accountId: accountId || undefined, pageSize: 6 });

  const s = summary.data;
  const totalExpense = s?.current.expenseCents ?? 0;
  const alerts = (budgets.data?.items ?? []).filter((b) => b.status === 'warning' || b.status === 'over');
  const tracked = (budgets.data?.items ?? []).filter((b) => b.limitCents).sort((a, b) => (b.ratio ?? 0) - (a.ratio ?? 0));

  return (
    <>
      <PageHeader kicker="Visão geral" title="Painel">
        <Select value={accountId} onChange={(e) => setAccountId(e.target.value)} className="!w-auto">
          <option value="">Todas as contas</option>
          {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </Select>
        <MonthPicker value={month} onChange={setMonth} />
      </PageHeader>

      {!s ? (
        <Loading />
      ) : (
        <div className="stagger space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <p className="text-xs font-semibold uppercase tracking-widest text-ink-faint">Receitas</p>
              <p className="num mt-2 text-3xl font-medium text-income">{money(s.current.incomeCents)}</p>
              <Delta now={s.current.incomeCents} before={s.previous.incomeCents} />
            </Card>
            <Card>
              <p className="text-xs font-semibold uppercase tracking-widest text-ink-faint">Despesas</p>
              <p className="num mt-2 text-3xl font-medium text-expense">{money(s.current.expenseCents)}</p>
              <Delta now={s.current.expenseCents} before={s.previous.expenseCents} inverse />
            </Card>
            <Card className={s.current.balanceCents >= 0 ? '!bg-income !text-paper' : '!bg-expense !text-paper'}>
              <p className="text-xs font-semibold uppercase tracking-widest opacity-70">Saldo do mês</p>
              <p className="num mt-2 text-3xl font-medium">{money(s.current.balanceCents)}</p>
              <span className="text-xs opacity-70">
                {s.current.incomeCents ? `${percent(Math.max(0, s.current.balanceCents) / s.current.incomeCents)} da renda guardada` : 'receitas − despesas'}
              </span>
            </Card>
          </div>

          {alerts.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border-l-4 border-warn bg-warn-soft px-4 py-3 text-sm">
              <strong className="font-display text-base">Atenção ao orçamento:</strong>
              {alerts.map((a) => (
                <span key={a.category.id} className={a.status === 'over' ? 'font-semibold text-expense' : ''}>
                  {a.category.name} {percent(a.ratio ?? 0)}
                </span>
              ))}
              <Link to="/orcamentos" className="ml-auto font-semibold underline underline-offset-4">Ver orçamentos</Link>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
            <Card title="Para onde foi o dinheiro">
              {!s.byCategory.length ? (
                <Empty title="Nenhuma despesa neste mês" />
              ) : (
                <div className="grid items-center gap-4 sm:grid-cols-[180px_1fr]">
                  <div className="relative h-44">
                    <ResponsiveContainer>
                      <PieChart>
                        <Pie data={s.byCategory} dataKey="totalCents" nameKey="name" innerRadius="62%" outerRadius="100%" paddingAngle={2} stroke="none">
                          {s.byCategory.map((c) => <Cell key={c.name} fill={c.color} />)}
                        </Pie>
                        <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: '#f3ede2' }} formatter={(v) => money(Number(v))} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[10px] uppercase tracking-widest text-ink-faint">total</span>
                      <span className="num text-sm font-medium">{moneyCompact(totalExpense)}</span>
                    </div>
                  </div>
                  <ul className="space-y-2 text-sm">
                    {s.byCategory.slice(0, 7).map((c) => (
                      <li key={c.name} className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: c.color }} />
                        <span className="truncate">{c.name}</span>
                        <span className="mx-1 flex-1 border-b border-dotted border-line" />
                        <span className="num text-ink-soft">{money(c.totalCents)}</span>
                        <span className="num w-10 text-right text-xs text-ink-faint">{percent(c.totalCents / totalExpense)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>

            <Card title="Últimos 12 meses" aside={<span className="flex gap-3 text-xs text-ink-soft"><span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-income" />Receitas</span><span className="flex items-center gap-1"><i className="h-2 w-2 rounded-sm bg-expense" />Despesas</span></span>}>
              <div className="h-56">
                <ResponsiveContainer>
                  <BarChart data={monthly.data ?? []} barGap={2}>
                    <CartesianGrid vertical={false} stroke="#ddd4c4" strokeDasharray="2 4" />
                    <XAxis dataKey="month" tickFormatter={monthShort} tick={{ fontSize: 11, fill: '#8f877a' }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={(v) => moneyCompact(v)} tick={{ fontSize: 11, fill: '#8f877a' }} axisLine={false} tickLine={false} width={64} />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(201,146,39,0.12)' }} labelFormatter={(l) => monthShort(String(l))} formatter={(v, n) => [money(Number(v)), n === 'incomeCents' ? 'Receitas' : 'Despesas']} />
                    <Bar dataKey="incomeCents" fill="#1f5e4a" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="expenseCents" fill="#b4462a" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Orçamentos do mês" aside={<Link to="/orcamentos" className="text-xs font-semibold underline underline-offset-4">Editar</Link>}>
              {!tracked.length ? (
                <Empty title="Nenhum limite definido">Defina quanto quer gastar por categoria em <Link className="underline" to="/orcamentos">Orçamentos</Link>.</Empty>
              ) : (
                <ul className="space-y-4">
                  {tracked.slice(0, 5).map((b) => (
                    <li key={b.category.id}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span>{b.category.name}</span>
                        <span className="num text-ink-soft">{money(b.spentCents)} <span className="text-ink-faint">/ {money(b.limitCents!)}</span></span>
                      </div>
                      <ProgressBar ratio={b.ratio ?? 0} status={b.status} />
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title="Últimos lançamentos" aside={<Link to="/transacoes" className="text-xs font-semibold underline underline-offset-4">Ver todos</Link>}>
              {!recent.data?.items.length ? (
                <Empty title="Nada lançado neste mês">Use <strong>Novo lançamento</strong> ou <Link className="underline" to="/importar">importe um extrato</Link>.</Empty>
              ) : (
                <ul className="divide-y divide-line">
                  {recent.data.items.map((t) => (
                    <li key={t.id} className="flex items-center gap-3 py-2.5 text-sm">
                      <span className="num w-12 text-xs text-ink-faint">{dateBR(t.date).slice(0, 5)}</span>
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: t.category?.color ?? '#bdb5a6' }} />
                      <span className="min-w-0 flex-1 truncate">{t.description}</span>
                      <Money cents={t.amountCents} signed />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}
    </>
  );
}
