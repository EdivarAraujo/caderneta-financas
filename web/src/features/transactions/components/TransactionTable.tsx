import { Badge, Button, Card, Money } from '@/components/ui';
import { dateBR, monthShort } from '@/lib/format';
import type { Paged, Transaction } from '@/types';

type Props = {
  data: Paged<Transaction>;
  pages: number;
  onPage: (page: number) => void;
  onEdit: (t: Transaction) => void;
  onDelete: (t: Transaction) => void;
};

const th = 'px-3 py-3 font-semibold';

/** Tabela estilo livro-caixa, com total filtrado no rodapé e paginação. */
export function TransactionTable({ data, pages, onPage, onEdit, onDelete }: Props) {
  return (
    <Card padded={false} className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="ledger w-full text-sm">
          <thead>
            <tr className="border-b-2 border-ink text-left text-[11px] tracking-widest text-ink-faint uppercase">
              <th className={`${th} pl-5`}>Data</th>
              <th className={th}>Descrição</th>
              <th className={th}>Categoria</th>
              <th className={th}>Conta</th>
              <th className={`${th} pr-5 text-right`}>Valor</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.items.map((t) => (
              <tr key={t.id} className="cursor-pointer" onClick={() => onEdit(t)}>
                <td className="num px-5 py-3 whitespace-nowrap text-ink-soft">{dateBR(t.date)}</td>
                <td className="px-3 py-3">
                  <span className="font-medium">{t.description}</span>
                  {t.installmentTotal && (
                    <span className="num ml-2 text-xs text-ink-faint">
                      {t.installmentNumber}/{t.installmentTotal}
                    </span>
                  )}
                  {t.invoiceMonth && <span className="ml-2 text-xs text-ink-faint">fatura {monthShort(t.invoiceMonth)}</span>}
                </td>
                <td className="px-3 py-3">
                  {t.category ? <Badge color={t.category.color}>{t.category.name}</Badge> : <span className="text-xs text-warn italic">sem categoria</span>}
                </td>
                <td className="px-3 py-3 whitespace-nowrap text-ink-soft">{t.account.name}</td>
                <td className="px-5 py-3 text-right">
                  <Money cents={t.amountCents} signed />
                </td>
                <td className="pr-4">
                  <button
                    className="rounded px-2 py-1 text-ink-faint hover:bg-expense-soft hover:text-expense"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(t);
                    }}
                    aria-label={`Excluir ${t.description}`}
                  >
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-ink">
              <td colSpan={4} className="px-5 py-3 text-xs tracking-widest text-ink-faint uppercase">
                {data.total} lançamentos · saldo filtrado
              </td>
              <td className="px-5 py-3 text-right font-semibold">
                <Money cents={data.sumCents} signed />
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-end gap-2 border-t border-line px-5 py-3 text-sm">
          <Button variant="ghost" disabled={data.page <= 1} onClick={() => onPage(data.page - 1)}>
            ‹ Anterior
          </Button>
          <span className="num">
            {data.page} / {pages}
          </span>
          <Button variant="ghost" disabled={data.page >= pages} onClick={() => onPage(data.page + 1)}>
            Próxima ›
          </Button>
        </div>
      )}
    </Card>
  );
}
