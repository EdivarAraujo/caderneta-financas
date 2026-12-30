import { cn } from '@/lib/cn';
import type { InvoiceStatus } from '@/types';

const STATUS: Record<InvoiceStatus, { label: string; className: string }> = {
  OPEN: { label: 'Aberta', className: 'bg-blue/10 text-blue' },
  CLOSED: { label: 'Fechada', className: 'bg-warn-soft text-warn-ink' },
  PAID: { label: 'Paga', className: 'bg-income-soft text-income' },
};

export function StatusPill({ status }: { status: InvoiceStatus }) {
  return <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', STATUS[status].className)}>{STATUS[status].label}</span>;
}
