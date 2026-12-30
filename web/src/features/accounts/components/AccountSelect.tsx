import { Select } from '@/components/ui';
import { useAccounts } from '@/hooks/useAccounts';

type AccountSelectProps = {
  value: string;
  onChange: (id: string) => void;
  /** texto da opção vazia; omita para obrigar a escolher uma conta */
  allLabel?: string | null;
  className?: string;
  disabled?: boolean;
};

/** Seletor de conta/cartão usado em filtros e formulários. */
export function AccountSelect({ value, onChange, allLabel = 'Todas as contas', className, disabled }: AccountSelectProps) {
  const { data: accounts = [] } = useAccounts();
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)} className={className} disabled={disabled} aria-label="Conta">
      {allLabel !== null && <option value="">{allLabel}</option>}
      {accounts.map((a) => (
        <option key={a.id} value={a.id}>
          {a.name}
        </option>
      ))}
    </Select>
  );
}
