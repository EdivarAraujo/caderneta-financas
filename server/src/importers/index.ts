import { readCsv, isNubankAccount, isNubankCard, parseGenericCsv, parseNubankAccount, parseNubankCard } from './csv';
import { isOfx, parseOfx } from './ofx';
import { GenericMapping, ImportError, ImportFormat, ParsedRow } from './types';

export * from './types';

export type ParseResult =
  | { status: 'ok'; format: ImportFormat; rows: ParsedRow[] }
  | { status: 'needs-mapping'; format: 'csv-generic'; headers: string[]; sample: Record<string, string>[] };

export function parseStatement(text: string, opts: { format?: ImportFormat; mapping?: GenericMapping }): ParseResult {
  if (opts.format === 'ofx' || (!opts.format && isOfx(text))) {
    return { status: 'ok', format: 'ofx', rows: parseOfx(text) };
  }

  const table = readCsv(text);
  const format =
    opts.format ?? (isNubankCard(table.headers) ? 'nubank-card' : isNubankAccount(table.headers) ? 'nubank-account' : 'csv-generic');

  switch (format) {
    case 'nubank-card':
      if (!isNubankCard(table.headers)) throw new ImportError('Colunas esperadas: date, title, amount');
      return { status: 'ok', format, rows: parseNubankCard(table) };
    case 'nubank-account':
      if (!isNubankAccount(table.headers)) throw new ImportError('Colunas esperadas: Data, Valor, Identificador, Descrição');
      return { status: 'ok', format, rows: parseNubankAccount(table) };
    default:
      if (!opts.mapping) {
        return { status: 'needs-mapping', format: 'csv-generic', headers: table.headers, sample: table.rows.slice(0, 5) };
      }
      return { status: 'ok', format: 'csv-generic', rows: parseGenericCsv(table, opts.mapping) };
  }
}
