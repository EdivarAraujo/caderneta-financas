import { createHash } from 'node:crypto';
import { normalizeText } from '../lib/categorize';
import { ParsedRow } from './types';

/**
 * Gera uma chave estável para cada linha. Usa o FITID quando existe; senão, data+valor+descrição
 * mais um contador de ocorrência, para que duas compras idênticas no mesmo arquivo não se anulem.
 */
export function computeHashes(rows: Pick<ParsedRow, 'date' | 'description' | 'amountCents' | 'externalId'>[]): string[] {
  const seen = new Map<string, number>();
  return rows.map((r) => {
    if (r.externalId) return `ext:${r.externalId}`;
    const base = `${r.date}|${r.amountCents}|${normalizeText(r.description)}`;
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return 'h:' + createHash('sha256').update(`${base}|${n}`).digest('hex').slice(0, 32);
  });
}
