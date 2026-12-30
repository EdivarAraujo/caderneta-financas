import { Button, Card, ErrorBox, Field, Select } from '@/components/ui';
import { AccountSelect } from '@/features/accounts/components/AccountSelect';
import type { ImportFormat } from '@/types';
import { FORMATS } from '../constants';

type Props = {
  accountId: string;
  format: '' | ImportFormat;
  file: File | null;
  onAccount: (id: string) => void;
  onFormat: (f: '' | ImportFormat) => void;
  onFile: (f: File | null) => void;
  onRead: () => void;
  pending: boolean;
  error: unknown;
};

/** Etapa 1: escolher conta, formato e arquivo. */
export function UploadStep({ accountId, format, file, onAccount, onFormat, onFile, onRead, pending, error }: Props) {
  return (
    <Card title="1. Arquivo">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Para qual conta / cartão?">
          <AccountSelect value={accountId} onChange={onAccount} allLabel={null} />
        </Field>
        <Field label="Formato">
          <Select value={format} onChange={(e) => onFormat(e.target.value as '' | ImportFormat)}>
            {FORMATS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line bg-paper/60 px-6 py-8 text-center transition-colors hover:border-ink">
        <input
          type="file"
          accept=".ofx,.csv,.txt"
          className="sr-only"
          onChange={(e) => {
            onFile(e.target.files?.[0] ?? null);
            e.target.value = ''; // permite escolher o mesmo arquivo de novo
          }}
        />
        <span className="font-display text-lg font-semibold">{file ? file.name : 'Escolha o arquivo .ofx ou .csv'}</span>
        <span className="mt-1 text-xs text-ink-faint">{file ? `${(file.size / 1024).toFixed(1)} KB` : 'até 5 MB'}</span>
      </label>

      <div className="mt-4 flex justify-end">
        <Button disabled={!file || !accountId || pending} onClick={onRead}>
          {pending ? 'Lendo…' : 'Ler arquivo'}
        </Button>
      </div>
      <ErrorBox error={error} />
    </Card>
  );
}
