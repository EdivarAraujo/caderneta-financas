import { Button, Card, Money } from '@/components/ui';
import { ACCOUNT_TYPE_LABEL, type Account } from '@/types';

type AccountCardProps = { account: Account; onEdit: () => void; onDelete: () => void };

export function AccountCard({ account: a, onEdit, onDelete }: AccountCardProps) {
  const isCard = a.type === 'CREDIT_CARD';
  return (
    <Card className="relative overflow-hidden">
      <div aria-hidden className="absolute inset-x-0 top-0 h-1.5" style={{ background: a.color }} />
      <p className="text-xs font-semibold tracking-widest text-ink-faint uppercase">{a.institution ?? ACCOUNT_TYPE_LABEL[a.type]}</p>
      <p className="mt-1 font-display text-2xl font-semibold">{a.name}</p>
      <p className="text-sm text-ink-soft">{ACCOUNT_TYPE_LABEL[a.type]}</p>

      <div className="mt-5 flex items-end justify-between">
        <div>
          <p className="text-[11px] tracking-widest text-ink-faint uppercase">{isCard ? 'Movimentado' : 'Saldo lançado'}</p>
          <Money cents={a.balanceCents} signed className="text-xl" />
        </div>
        {isCard && (
          <p className="num text-right text-xs text-ink-soft">
            fecha dia {a.closingDay}
            <br />
            vence dia {a.dueDay}
          </p>
        )}
      </div>

      <div className="mt-4 flex gap-1 border-t border-line pt-3">
        <Button variant="ghost" size="sm" onClick={onEdit}>
          Editar
        </Button>
        <Button variant="danger" size="sm" onClick={onDelete}>
          Excluir
        </Button>
      </div>
    </Card>
  );
}
