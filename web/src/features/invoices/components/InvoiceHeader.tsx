import { Badge, Button, Card, ErrorBox } from '@/components/ui';
import { useSetInvoicePaid } from '@/hooks/useInvoices';
import { dateBR, money, monthLabel } from '@/lib/format';
import type { InvoiceDetail } from '@/types';
import { StatusPill } from './StatusPill';

/** Cabeçalho da fatura: mês, total, datas e botão de pagamento. */
export function InvoiceHeader({ invoice: d }: { invoice: InvoiceDetail }) {
  const pay = useSetInvoicePaid(d.account.id, d.month);

  return (
    <Card className="relative overflow-hidden">
      <div aria-hidden className="absolute -top-10 -right-6 size-40 rounded-full opacity-15" style={{ background: d.account.color }} />
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <p className="text-xs font-semibold tracking-widest text-ink-faint uppercase">Fatura de</p>
          <p className="font-display text-3xl font-bold first-letter:uppercase">{monthLabel(d.month)}</p>
          <div className="mt-2 flex gap-2">
            <StatusPill status={d.status} />
            <Badge>{d.items.length} lançamentos</Badge>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs font-semibold tracking-widest text-ink-faint uppercase">Total</p>
          <p className="num text-4xl font-medium">{money(d.totalCents)}</p>
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-dashed border-line pt-4 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-ink-faint">Fechamento</dt>
          <dd className="num font-medium">{dateBR(d.closingDate)}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-faint">Vencimento</dt>
          <dd className="num font-medium">{dateBR(d.dueDate)}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-faint">Pago em</dt>
          <dd className="num font-medium">{d.paidAt ? dateBR(d.paidAt) : '—'}</dd>
        </div>
        <div className="flex items-end justify-end">
          {d.status === 'PAID' ? (
            <Button variant="ghost" onClick={() => pay.mutate(false)} disabled={pay.isPending}>
              Desmarcar pagamento
            </Button>
          ) : (
            <Button onClick={() => pay.mutate(true)} disabled={pay.isPending}>
              Marcar como paga
            </Button>
          )}
        </div>
      </dl>
      <ErrorBox error={pay.error} />
    </Card>
  );
}
