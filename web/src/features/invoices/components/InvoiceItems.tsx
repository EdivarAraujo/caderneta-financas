import { Badge, Card, Empty, Money } from '@/components/ui';
import { dateBR } from '@/lib/format';
import type { Transaction } from '@/types';

export function InvoiceItems({ items }: { items: Transaction[] }) {
  return (
    <Card title="Compras">
      {!items.length ? (
        <Empty title="Nenhuma compra nesta fatura" />
      ) : (
        <table className="ledger w-full text-sm">
          <tbody>
            {items.map((t) => (
              <tr key={t.id}>
                <td className="num w-20 py-2.5 text-ink-soft">{dateBR(t.date).slice(0, 5)}</td>
                <td className="py-2.5">
                  {t.description}
                  {t.installmentTotal && (
                    <span className="num ml-2 text-xs text-ink-faint">
                      {t.installmentNumber}/{t.installmentTotal}
                    </span>
                  )}
                  {t.category?.kind === 'TRANSFER' && <span className="ml-2 text-xs text-ink-faint">(não soma)</span>}
                </td>
                <td className="py-2.5">{t.category && <Badge color={t.category.color}>{t.category.name}</Badge>}</td>
                <td className="py-2.5 text-right">
                  {/* na fatura, compra aparece positiva */}
                  <Money cents={-t.amountCents} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}
