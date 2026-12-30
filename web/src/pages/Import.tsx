import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, Empty, ErrorBox, Field, Money, PageHeader, Select } from '../components/ui';
import { api } from '../lib/api';
import { dateBR, monthLabel } from '../lib/format';
import { useAccounts, useCategories, useInvalidateMoney } from '../lib/queries';
import type { ImportBatch, ImportFormat, PreviewResult, PreviewRow } from '../lib/types';

const FORMATS: { value: '' | ImportFormat; label: string }[] = [
  { value: '', label: 'Detectar automaticamente' },
  { value: 'ofx', label: 'OFX (qualquer banco)' },
  { value: 'nubank-card', label: 'CSV fatura Nubank' },
  { value: 'nubank-account', label: 'CSV conta Nubank' },
  { value: 'csv-generic', label: 'CSV de outro banco' },
];

const FORMAT_LABEL: Record<string, string> = Object.fromEntries(FORMATS.filter((f) => f.value).map((f) => [f.value, f.label]));

type Row = PreviewRow & { include: boolean };
type Mapping = { date: string; description: string; amount: string; invert: boolean };

export function ImportPage() {
  const { data: accounts = [] } = useAccounts();
  const { data: categories = [] } = useCategories();
  const invalidate = useInvalidateMoney();
  const qc = useQueryClient();

  const [accountId, setAccountId] = useState('');
  const [format, setFormat] = useState<'' | ImportFormat>('');
  const [file, setFile] = useState<File | null>(null);
  const [mapping, setMapping] = useState<Mapping | null>(null);
  const [headers, setHeaders] = useState<{ headers: string[]; sample: Record<string, string>[] } | null>(null);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [meta, setMeta] = useState<{ format: ImportFormat; isCard: boolean } | null>(null);
  const [invoiceMonth, setInvoiceMonth] = useState('');
  const [done, setDone] = useState<{ imported: number; skipped: number } | null>(null);
  const [confirmUndo, setConfirmUndo] = useState<string | null>(null);

  useEffect(() => {
    if (!accountId && accounts[0]) setAccountId(accounts[0].id);
  }, [accounts, accountId]);

  const history = useQuery({ queryKey: ['imports'], queryFn: () => api.get<ImportBatch[]>('/imports') });

  function resetPreview() {
    setRows(null);
    setMeta(null);
    setHeaders(null);
    setDone(null);
  }

  const preview = useMutation({
    mutationFn: async (m: Mapping | null) => {
      const fd = new FormData();
      fd.append('file', file!);
      fd.append('accountId', accountId);
      if (format) fd.append('format', format);
      if (m) fd.append('mapping', JSON.stringify(m));
      return api.post<PreviewResult>('/imports/preview', fd);
    },
    onSuccess: (r) => {
      setDone(null);
      if (r.status === 'needs-mapping') {
        setHeaders({ headers: r.headers, sample: r.sample });
        setMapping({ date: r.headers[0], description: r.headers[1] ?? r.headers[0], amount: r.headers[2] ?? r.headers[0], invert: false });
        setRows(null);
        return;
      }
      setHeaders(null);
      setMeta({ format: r.format, isCard: r.isCard });
      setInvoiceMonth(r.suggestedInvoiceMonth ?? '');
      setRows(r.rows.map((row) => ({ ...row, include: !row.duplicate })));
    },
  });

  const commit = useMutation({
    mutationFn: () =>
      api.post<{ imported: number; skipped: number }>('/imports/commit', {
        accountId,
        fileName: file?.name ?? 'arquivo',
        format: meta!.format,
        invoiceMonth: meta!.isCard && invoiceMonth ? invoiceMonth : null,
        rows: rows!.map((r) => ({
          date: r.date,
          description: r.description,
          amountCents: r.amountCents,
          externalId: r.externalId ?? null,
          categoryId: r.categoryId,
          include: r.include,
        })),
      }),
    onSuccess: async (r) => {
      setDone(r);
      setRows(null);
      setFile(null);
      await Promise.all([invalidate(), qc.invalidateQueries({ queryKey: ['imports'] })]);
    },
  });

  const undo = useMutation({
    mutationFn: (id: string) => api.del<{ deleted: number }>(`/imports/${id}`),
    onSuccess: () => Promise.all([invalidate(), qc.invalidateQueries({ queryKey: ['imports'] })]),
  });

  const selected = useMemo(() => rows?.filter((r) => r.include) ?? [], [rows]);
  const selectedSum = selected.reduce((s, r) => s + r.amountCents, 0);
  const update = (i: number, patch: Partial<Row>) => setRows((rs) => rs!.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  if (!accounts.length)
    return (
      <>
        <PageHeader kicker="Trazer dados do banco" title="Importar extrato" />
        <Empty title="Cadastre uma conta primeiro">Crie a conta ou o cartão em <Link to="/contas" className="underline">Contas e cartões</Link> para onde o extrato vai.</Empty>
      </>
    );

  return (
    <>
      <PageHeader kicker="Trazer dados do banco" title="Importar extrato" />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="stagger space-y-6">
          <Card title="1. Arquivo">
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Para qual conta / cartão?">
                <Select value={accountId} onChange={(e) => { setAccountId(e.target.value); resetPreview(); }}>
                  {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </Select>
              </Field>
              <Field label="Formato">
                <Select value={format} onChange={(e) => { setFormat(e.target.value as ImportFormat | ''); resetPreview(); }}>
                  {FORMATS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                </Select>
              </Field>
            </div>
            <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line bg-paper/60 px-6 py-8 text-center transition-colors hover:border-ink">
              <input type="file" accept=".ofx,.csv,.txt" className="sr-only" onChange={(e) => { setFile(e.target.files?.[0] ?? null); resetPreview(); }} />
              <span className="font-display text-lg font-semibold">{file ? file.name : 'Escolha o arquivo .ofx ou .csv'}</span>
              <span className="mt-1 text-xs text-ink-faint">{file ? `${(file.size / 1024).toFixed(1)} KB` : 'até 5 MB'}</span>
            </label>
            <div className="mt-4 flex justify-end">
              <Button disabled={!file || !accountId || preview.isPending} onClick={() => preview.mutate(null)}>
                {preview.isPending ? 'Lendo…' : 'Ler arquivo'}
              </Button>
            </div>
            <ErrorBox error={preview.error} />
          </Card>

          {headers && mapping && (
            <Card title="2. Quais colunas são o quê?">
              <div className="grid gap-4 md:grid-cols-3">
                {(['date', 'description', 'amount'] as const).map((k) => (
                  <Field key={k} label={{ date: 'Data', description: 'Descrição', amount: 'Valor' }[k]}>
                    <Select value={mapping[k]} onChange={(e) => setMapping({ ...mapping, [k]: e.target.value })}>
                      {headers.headers.map((h) => <option key={h} value={h}>{h}</option>)}
                    </Select>
                  </Field>
                ))}
              </div>
              <label className="mt-3 flex items-center gap-2 text-sm">
                <input type="checkbox" checked={mapping.invert} onChange={(e) => setMapping({ ...mapping, invert: e.target.checked })} />
                Compras aparecem com valor positivo (comum em faturas de cartão) — inverter o sinal
              </label>
              <div className="mt-4 overflow-x-auto rounded-lg border border-line">
                <table className="w-full text-xs">
                  <thead><tr className="bg-paper">{headers.headers.map((h) => <th key={h} className="px-3 py-2 text-left font-semibold">{h}</th>)}</tr></thead>
                  <tbody>
                    {headers.sample.map((r, i) => (
                      <tr key={i} className="border-t border-line">{headers.headers.map((h) => <td key={h} className="num px-3 py-1.5">{r[h]}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 flex justify-end">
                <Button onClick={() => preview.mutate(mapping)} disabled={preview.isPending}>Continuar</Button>
              </div>
            </Card>
          )}

          {rows && meta && (
            <Card
              title="Confira antes de importar"
              aside={<Badge>{FORMAT_LABEL[meta.format]}</Badge>}
            >
              <div className="mb-4 flex flex-wrap items-end gap-4 text-sm">
                <span><strong className="num">{rows.length}</strong> linhas</span>
                <span className="text-ink-soft"><strong className="num">{rows.filter((r) => r.duplicate).length}</strong> já importadas (desmarcadas)</span>
                <span className="text-ink-soft"><strong className="num">{rows.filter((r) => r.categoryId).length}</strong> categorizadas pelas regras</span>
                {meta.isCard && (
                  <div className="ml-auto w-48">
                    <Field label="Fatura" hint={invoiceMonth ? monthLabel(invoiceMonth) : 'calcular pela data de cada compra'}>
                      <input type="month" className="field num" value={invoiceMonth} onChange={(e) => setInvoiceMonth(e.target.value)} />
                    </Field>
                  </div>
                )}
              </div>
              <div className="max-h-[55vh] overflow-auto rounded-lg border border-line">
                <table className="ledger w-full text-sm">
                  <thead className="sticky top-0 bg-sheet">
                    <tr className="border-b-2 border-ink text-left text-[11px] uppercase tracking-widest text-ink-faint">
                      <th className="px-3 py-2"><input type="checkbox" aria-label="Selecionar todas" checked={rows.every((r) => r.include)} onChange={(e) => setRows(rows.map((r) => ({ ...r, include: e.target.checked })))} /></th>
                      <th className="px-2 py-2">Data</th>
                      <th className="px-2 py-2">Descrição</th>
                      <th className="px-2 py-2">Categoria</th>
                      <th className="px-3 py-2 text-right">Valor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={r.hash} className={r.include ? '' : 'opacity-45'}>
                        <td className="px-3 py-1.5"><input type="checkbox" checked={r.include} onChange={(e) => update(i, { include: e.target.checked })} /></td>
                        <td className="num whitespace-nowrap px-2 py-1.5 text-ink-soft">{dateBR(r.date)}</td>
                        <td className="px-2 py-1.5">
                          {r.description}
                          {r.duplicate && <span className="ml-2 rounded bg-warn-soft px-1.5 text-[10px] font-semibold uppercase text-[#8a6416]">duplicada</span>}
                        </td>
                        <td className="px-2 py-1.5">
                          <select className="field !py-1 text-xs" value={r.categoryId ?? ''} onChange={(e) => update(i, { categoryId: e.target.value || null })}>
                            <option value="">— sem categoria —</option>
                            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                          </select>
                        </td>
                        <td className="px-3 py-1.5 text-right"><Money cents={r.amountCents} signed /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-end gap-4">
                <span className="text-sm text-ink-soft">{selected.length} selecionadas · <Money cents={selectedSum} signed /></span>
                <Button onClick={() => commit.mutate()} disabled={!selected.length || commit.isPending}>
                  {commit.isPending ? 'Importando…' : `Importar ${selected.length}`}
                </Button>
              </div>
              <ErrorBox error={commit.error} />
            </Card>
          )}

          {done && (
            <div className="rounded-xl border-l-4 border-income bg-income-soft px-5 py-4">
              <p className="font-display text-lg font-semibold text-income">Importação concluída</p>
              <p className="text-sm">
                {done.imported} lançamentos importados{done.skipped ? `, ${done.skipped} ignorados por já existirem` : ''}.{' '}
                <Link to="/transacoes" className="font-semibold underline underline-offset-4">Ver lançamentos</Link>
              </p>
            </div>
          )}
        </div>

        <aside className="space-y-6">
          <Card title="Como baixar o extrato">
            <div className="space-y-4 text-sm text-ink-soft">
              <div>
                <p className="font-semibold text-ink">Nubank</p>
                <p>Fatura do cartão: no app, abra a fatura e use a opção de exportar (chega um CSV por e-mail). Conta: em extrato, peça a exportação em CSV ou OFX.</p>
              </div>
              <div>
                <p className="font-semibold text-ink">PagBank (PagSeguro)</p>
                <p>No extrato da conta, exporte o período em OFX ou CSV.</p>
              </div>
              <div>
                <p className="font-semibold text-ink">Digio</p>
                <p>Se o app só oferecer PDF, passe as linhas para uma planilha e salve como CSV (use "CSV de outro banco"), ou lance à mão.</p>
              </div>
              <p className="text-xs text-ink-faint">Os menus dos apps mudam com frequência; procure por "exportar" ou "extrato". Reimportar o mesmo arquivo não duplica nada.</p>
            </div>
          </Card>

          <Card title="Importações recentes">
            {!history.data?.length ? <p className="text-sm text-ink-faint">Nenhuma ainda.</p> : (
              <ul className="space-y-3 text-sm">
                {history.data.map((b) => (
                  <li key={b.id} className="flex items-start justify-between gap-2 border-b border-line pb-3 last:border-0">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{b.fileName}</p>
                      <p className="text-xs text-ink-faint">{b.account.name} · {b.importedCount} itens · {dateBR(b.createdAt)}</p>
                    </div>
                    <button
                      className="shrink-0 text-xs font-semibold text-expense hover:underline"
                      onClick={() => (confirmUndo === b.id ? undo.mutate(b.id, { onSettled: () => setConfirmUndo(null) }) : setConfirmUndo(b.id))}
                      onBlur={() => setConfirmUndo(null)}
                      disabled={undo.isPending}
                    >
                      {confirmUndo === b.id ? `Apagar ${b.importedCount}?` : 'Desfazer'}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <ErrorBox error={undo.error} />
          </Card>
        </aside>
      </div>
    </>
  );
}
