import Papa from 'papaparse';
import { normalizeText } from '../lib/categorize';
import { parseFlexibleDate, toISODate } from '../lib/dates';
import { parseMoneyToCents } from '../lib/money';
import { GenericMapping, ImportError, ParsedRow } from './types';

export interface CsvTable {
  headers: string[];
  rows: Record<string, string>[];
}

export function readCsv(text: string): CsvTable {
  const result = Papa.parse<Record<string, string>>(text.trim(), {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim(),
  });
  const headers = (result.meta.fields ?? []).filter(Boolean);
  if (!headers.length || !result.data.length) throw new ImportError('CSV vazio ou sem cabeçalho');
  return { headers, rows: result.data };
}

const norm = (h: string) => normalizeText(h).toLowerCase();

function findHeader(headers: string[], ...candidates: string[]): string | undefined {
  return headers.find((h) => candidates.includes(norm(h)));
}

/** Nubank cartão: date,title,amount (compra positiva, pagamento/estorno negativo). */
export function isNubankCard(headers: string[]): boolean {
  return !!(findHeader(headers, 'date') && findHeader(headers, 'title') && findHeader(headers, 'amount'));
}

/** Nubank conta: Data,Valor,Identificador,Descrição (saída negativa). */
export function isNubankAccount(headers: string[]): boolean {
  return !!(
    findHeader(headers, 'data') &&
    findHeader(headers, 'valor') &&
    findHeader(headers, 'identificador') &&
    findHeader(headers, 'descricao')
  );
}

function buildRow(
  rawDate: string | undefined,
  rawDesc: string | undefined,
  rawAmount: string | undefined,
  invert: boolean,
  line: number,
  externalId?: string,
): ParsedRow {
  const date = rawDate ? parseFlexibleDate(rawDate) : null;
  if (!date) throw new ImportError(`Linha ${line}: data inválida "${rawDate ?? ''}"`);
  const cents = rawAmount !== undefined ? parseMoneyToCents(rawAmount) : null;
  if (cents === null) throw new ImportError(`Linha ${line}: valor inválido "${rawAmount ?? ''}"`);
  return {
    date: toISODate(date),
    description: (rawDesc ?? '').replace(/\s+/g, ' ').trim() || 'Sem descrição',
    amountCents: invert ? -cents : cents,
    externalId: externalId?.trim() || undefined,
  };
}

export function parseNubankCard(table: CsvTable): ParsedRow[] {
  const d = findHeader(table.headers, 'date')!;
  const t = findHeader(table.headers, 'title')!;
  const a = findHeader(table.headers, 'amount')!;
  return table.rows.map((r, i) => buildRow(r[d], r[t], r[a], true, i + 2));
}

export function parseNubankAccount(table: CsvTable): ParsedRow[] {
  const d = findHeader(table.headers, 'data')!;
  const v = findHeader(table.headers, 'valor')!;
  const id = findHeader(table.headers, 'identificador')!;
  const desc = findHeader(table.headers, 'descricao')!;
  return table.rows.map((r, i) => buildRow(r[d], r[desc], r[v], false, i + 2, r[id]));
}

export function parseGenericCsv(table: CsvTable, mapping: GenericMapping): ParsedRow[] {
  for (const col of [mapping.date, mapping.description, mapping.amount]) {
    if (!table.headers.includes(col)) throw new ImportError(`Coluna "${col}" não existe no arquivo`);
  }
  return table.rows.map((r, i) =>
    buildRow(r[mapping.date], r[mapping.description], r[mapping.amount], !!mapping.invert, i + 2),
  );
}
