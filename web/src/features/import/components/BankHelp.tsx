import { Card } from '@/components/ui';

const BANKS = [
  {
    name: 'Nubank',
    text: 'Fatura do cartão: no app, abra a fatura e use a opção de exportar (chega um CSV por e-mail). Conta: em extrato, peça a exportação em CSV ou OFX.',
  },
  { name: 'PagBank (PagSeguro)', text: 'No extrato da conta, exporte o período em OFX ou CSV.' },
  {
    name: 'Digio',
    text: 'Se o app só oferecer PDF, passe as linhas para uma planilha e salve como CSV (use "CSV de outro banco"), ou lance à mão.',
  },
];

export function BankHelp() {
  return (
    <Card title="Como baixar o extrato">
      <div className="space-y-4 text-sm text-ink-soft">
        {BANKS.map((b) => (
          <div key={b.name}>
            <p className="font-semibold text-ink">{b.name}</p>
            <p>{b.text}</p>
          </div>
        ))}
        <p className="text-xs text-ink-faint">
          Os menus dos apps mudam com frequência; procure por "exportar" ou "extrato". Reimportar o mesmo arquivo não duplica nada.
        </p>
      </div>
    </Card>
  );
}
