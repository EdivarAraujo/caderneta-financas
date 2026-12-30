import { Card } from '@/components/ui';
import { cn } from '@/lib/cn';
import { dateBR, money, monthShort } from '@/lib/format';
import type { InvoiceSummary } from '@/types';
import { StatusPill } from './StatusPill';

/** Lista lateral com todas as faturas do cartão. */
export function InvoiceList({ invoices, value, onChange }: { invoices: InvoiceSummary[]; value: string; onChange: (month: string) => void }) {
  return (
    <Card className="self-start p-2">
      <ul className="max-h-[70vh] space-y-0.5 overflow-y-auto">
        {invoices.map((i) => (
          <li key={i.month}>
            <button
              onClick={() => onChange(i.month)}
              className={cn(
                'flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm',
                value === i.month ? 'bg-paper ring-1 ring-ink' : 'hover:bg-paper',
              )}
            >
              <span>
                <span className="block font-semibold capitalize">
                  {monthShort(i.month)} {i.isCurrent && <span className="ml-1 text-[10px] tracking-wider text-warn uppercase">atual</span>}
                </span>
                <span className="num text-xs text-ink-faint">vence {dateBR(i.dueDate).slice(0, 5)}</span>
              </span>
              <span className="text-right">
                <span className="num block">{money(i.totalCents)}</span>
                <StatusPill status={i.status} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
