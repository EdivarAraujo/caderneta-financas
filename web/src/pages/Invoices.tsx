import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, Empty, ErrorBox, Loading, Money, PageHeader } from '../components/ui';
import { api } from '../lib/api';
import { dateBR, money, monthLabel, monthShort } from '../lib/format';
import { useAccounts } from '../lib/queries';
import type { InvoiceDetail, InvoiceStatus, InvoiceSummary } from '../lib/types';

const STATUS: Record<InvoiceStatus, { label: string; cls: string }> = {
  OPEN: { label: 'Aberta', cls: 'bg-blue/10 text-blue' },
  CLOSED: { label: 'Fechada', cls: 'bg-warn-soft text-[#8a6416]' },
  PAID: { label: 'Paga', cls: 'bg-income-soft text-income' },
};

function StatusPill({ s }: { s: InvoiceStatus }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS[s].cls}`}>{STATUS[s].label}</span>;
}

export function InvoicesPage() {
  const { data: accounts = [], isLoading } = useAccounts();
  const cards = accounts.filter((a) => a.type === 'CREDIT_CARD');
  const [cardId, setCardId] = useState('');
  const [month, setMonth] = useState('');
  const qc = useQueryClient();

  useEffect(() => {
    if (!cardId && cards[0]) setCardId(cards[0].id);
  }, [cards, cardId]);

  const list = useQuery({
    queryKey: ['invoices', cardId],
    queryFn: () => api.get<{ currentMonth: string; invoices: InvoiceSummary[] }>(`/invoices/${cardId}`),
    enabled: !!cardId,
  });

  useEffect(() => {
    if (list.data && !list.data.invoices.some((i) => i.month === month)) setMonth(list.data.currentMonth);
  }, [list.data, month]);

  const detail = useQuery({
    queryKey: ['invoice', cardId, month],
    queryFn: () => api.get<InvoiceDetail>(`/invoices/${cardId}/${month}`),
    enabled: !!cardId && !!month,
  });

  const pay = useMutation({
    mutationFn: (paid: boolean) =>
      paid ? api.post(`/invoices/${cardId}/${month}/pay`) : api.del(`/invoices/${cardId}/${month}/pay`),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['invoices'] }), qc.invalidateQueries({ queryKey: ['invoice'] })]),
  });

  if (isLoading) return <Loading />;
  if (!cards.length)
    return (
      <>
        <PageHeader kicker="Cartões de crédito" title="Faturas" />
        <Empty title="Nenhum cartão cadastrado">
          Cadastre seu cartão (Nubank, Digio…) com dia de fechamento e vencimento em <Link to="/contas" className="underline">Contas e cartões</Link>.
        </Empty>
      </>
    );

  const d = detail.data;

  return (
    <>
      <PageHeader kicker="Cartões de crédito" title="Faturas">
        <div className="flex flex-wrap gap-1 rounded-lg border border-line bg-sheet p-1">
          {cards.map((c) => (
            <button
              key={c.id}
              onClick={() => { setCardId(c.id); setMonth(''); }}
              className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium ${cardId === c.id ? 'bg-ink text-paper' : 'text-ink-soft hover:text-ink'}`}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
              {c.name}
            </button>
          ))}
        </div>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <Card className="!p-2 self-start">
          {list.isLoading ? <Loading /> : (
            <ul className="max-h-[70vh] space-y-0.5 overflow-y-auto">
              {list.data?.invoices.map((i) => (
                <li key={i.month}>
                  <button
                    onClick={() => setMonth(i.month)}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm ${month === i.month ? 'bg-paper ring-1 ring-ink' : 'hover:bg-paper'}`}
                  >
                    <span>
                      <span className="block font-semibold capitalize">{monthShort(i.month)} {i.isCurrent && <span className="ml-1 text-[10px] uppercase tracking-wider text-warn">atual</span>}</span>
                      <span className="num text-xs text-ink-faint">vence {dateBR(i.dueDate).slice(0, 5)}</span>
                    </span>
                    <span className="text-right">
                      <span className="num block">{money(i.totalCents)}</span>
                      <StatusPill s={i.status} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {!d ? <Loading /> : (
          <div className="stagger space-y-6">
            <Card className="relative overflow-hidden">
              <div aria-hidden className="absolute -right-6 -top-10 h-40 w-40 rounded-full opacity-15" style={{ background: d.account.color }} />
              <div className="flex flex-wrap items-start justify-between gap-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-ink-faint">Fatura de</p>
                  <p className="font-display text-3xl font-bold capitalize">{monthLabel(d.month)}</p>
                  <div className="mt-2 flex gap-2"><StatusPill s={d.status} /><Badge>{d.items.length} lançamentos</Badge></div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold uppercase tracking-widest text-ink-faint">Total</p>
                  <p className="num text-4xl font-medium">{money(d.totalCents)}</p>
                </div>
              </div>
              <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-dashed border-line pt-4 text-sm sm:grid-cols-4">
                <div><dt className="text-xs text-ink-faint">Fechamento</dt><dd className="num font-medium">{dateBR(d.closingDate)}</dd></div>
                <div><dt className="text-xs text-ink-faint">Vencimento</dt><dd className="num font-medium">{dateBR(d.dueDate)}</dd></div>
                <div><dt className="text-xs text-ink-faint">Pago em</dt><dd className="num font-medium">{d.paidAt ? dateBR(d.paidAt) : '—'}</dd></div>
                <div className="flex items-end justify-end">
                  {d.status === 'PAID' ? (
                    <Button variant="ghost" onClick={() => pay.mutate(false)} disabled={pay.isPending}>Desmarcar pagamento</Button>
                  ) : (
                    <Button onClick={() => pay.mutate(true)} disabled={pay.isPending}>Marcar como paga</Button>
                  )}
                </div>
              </dl>
              <ErrorBox error={pay.error} />
            </Card>

            <Card title="Compras">
              {!d.items.length ? (
                <Empty title="Nenhuma compra nesta fatura" />
              ) : (
                <table className="ledger w-full text-sm">
                  <tbody>
                    {d.items.map((t) => (
                      <tr key={t.id}>
                        <td className="num w-20 py-2.5 text-ink-soft">{dateBR(t.date).slice(0, 5)}</td>
                        <td className="py-2.5">
                          {t.description}
                          {t.installmentTotal && <span className="num ml-2 text-xs text-ink-faint">{t.installmentNumber}/{t.installmentTotal}</span>}
                          {t.category?.kind === 'TRANSFER' && <span className="ml-2 text-xs text-ink-faint">(não soma)</span>}
                        </td>
                        <td className="py-2.5">{t.category && <Badge color={t.category.color}>{t.category.name}</Badge>}</td>
                        <td className="py-2.5 text-right"><Money cents={-t.amountCents} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
          </div>
        )}
      </div>
    </>
  );
}
