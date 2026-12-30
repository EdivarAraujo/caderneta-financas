import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Empty, Notice, PageHeader } from '@/components/ui';
import { useAccounts } from '@/hooks/useAccounts';
import { useCommitImport, usePreviewImport, type ColumnMapping } from '@/hooks/useImports';
import type { ImportFormat } from '@/types';
import { BankHelp } from './components/BankHelp';
import { ColumnMappingStep } from './components/ColumnMappingStep';
import { ImportHistory } from './components/ImportHistory';
import { PreviewStep, type ReviewRow } from './components/PreviewStep';
import { UploadStep } from './components/UploadStep';

type Review = { format: ImportFormat; isCard: boolean; rows: ReviewRow[] };
type MappingState = { headers: string[]; sample: Record<string, string>[]; mapping: ColumnMapping };

export function ImportPage() {
  const { data: accounts = [] } = useAccounts();
  const preview = usePreviewImport();
  const commit = useCommitImport();

  const [accountId, setAccountId] = useState('');
  const [format, setFormat] = useState<'' | ImportFormat>('');
  const [file, setFile] = useState<File | null>(null);
  const [mapping, setMapping] = useState<MappingState | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [invoiceMonth, setInvoiceMonth] = useState('');

  useEffect(() => {
    if (!accountId && accounts[0]) setAccountId(accounts[0].id);
  }, [accounts, accountId]);

  /** Qualquer mudança na etapa 1 invalida a pré-visualização. */
  const resetSteps = () => {
    setMapping(null);
    setReview(null);
    commit.reset();
  };

  const read = (m: ColumnMapping | null) =>
    preview.mutate(
      { file: file!, accountId, format, mapping: m },
      {
        onSuccess: (r) => {
          commit.reset();
          if (r.status === 'needs-mapping') {
            const [a, b = a, c = a] = r.headers;
            setMapping({ headers: r.headers, sample: r.sample, mapping: { date: a, description: b, amount: c, invert: false } });
            setReview(null);
            return;
          }
          setMapping(null);
          setInvoiceMonth(r.suggestedInvoiceMonth ?? '');
          setReview({ format: r.format, isCard: r.isCard, rows: r.rows.map((row) => ({ ...row, include: !row.duplicate })) });
        },
      },
    );

  const save = () =>
    commit.mutate(
      {
        accountId,
        fileName: file?.name ?? 'arquivo',
        format: review!.format,
        invoiceMonth: review!.isCard && invoiceMonth ? invoiceMonth : null,
        rows: review!.rows.map((r) => ({
          date: r.date,
          description: r.description,
          amountCents: r.amountCents,
          externalId: r.externalId ?? null,
          categoryId: r.categoryId,
          include: r.include,
        })),
      },
      {
        onSuccess: () => {
          setReview(null);
          setFile(null);
        },
      },
    );

  if (!accounts.length) {
    return (
      <>
        <PageHeader kicker="Trazer dados do banco" title="Importar extrato" />
        <Empty title="Cadastre uma conta primeiro">
          Crie a conta ou o cartão em{' '}
          <Link to="/contas" className="underline">
            Contas e cartões
          </Link>{' '}
          para onde o extrato vai.
        </Empty>
      </>
    );
  }

  return (
    <>
      <PageHeader kicker="Trazer dados do banco" title="Importar extrato" />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="stagger space-y-6">
          <UploadStep
            accountId={accountId}
            format={format}
            file={file}
            onAccount={(id) => {
              setAccountId(id);
              resetSteps();
            }}
            onFormat={(f) => {
              setFormat(f);
              resetSteps();
            }}
            onFile={(f) => {
              setFile(f);
              resetSteps();
            }}
            onRead={() => read(null)}
            pending={preview.isPending}
            error={preview.error}
          />

          {mapping && (
            <ColumnMappingStep
              headers={mapping.headers}
              sample={mapping.sample}
              mapping={mapping.mapping}
              onChange={(m) => setMapping({ ...mapping, mapping: m })}
              onContinue={() => read(mapping.mapping)}
              pending={preview.isPending}
            />
          )}

          {review && (
            <PreviewStep
              rows={review.rows}
              format={review.format}
              isCard={review.isCard}
              invoiceMonth={invoiceMonth}
              onInvoiceMonth={setInvoiceMonth}
              onRows={(rows) => setReview({ ...review, rows })}
              onCommit={save}
              pending={commit.isPending}
              error={commit.error}
            />
          )}

          {commit.data && (
            <Notice tone="success" title="Importação concluída">
              {commit.data.imported} lançamentos importados
              {commit.data.skipped ? `, ${commit.data.skipped} ignorados por já existirem` : ''}.{' '}
              <Link to="/transacoes" className="font-semibold underline underline-offset-4">
                Ver lançamentos
              </Link>
            </Notice>
          )}
        </div>

        <aside className="space-y-6">
          <BankHelp />
          <ImportHistory />
        </aside>
      </div>
    </>
  );
}
