import { Link } from 'react-router-dom';
import { Card, Empty, Money, TextLink } from '@/components/ui';
import { dateBR } from '@/lib/format';
import type { Transaction } from '@/types';
import { chart } from './chartTheme';

export function RecentTransactions({ items }: { items: Transaction[] }) {
  return (
    <Card title="Últimos lançamentos" aside={<TextLink to="/transacoes">Ver todos</TextLink>}>
      {!items.length ? (
        <Empty title="Nada lançado neste mês">
          Use <strong>Novo lançamento</strong> ou{' '}
          <Link className="underline" to="/importar">
            importe um extrato
          </Link>
          .
        </Empty>
      ) : (
        <ul className="divide-y divide-line">
          {items.map((t) => (
            <li key={t.id} className="flex items-center gap-3 py-2.5 text-sm">
              <span className="num w-12 text-xs text-ink-faint">{dateBR(t.date).slice(0, 5)}</span>
              <span className="size-2 shrink-0 rounded-full" style={{ background: t.category?.color ?? chart.noCategory }} />
              <span className="min-w-0 flex-1 truncate">{t.description}</span>
              <Money cents={t.amountCents} signed />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
