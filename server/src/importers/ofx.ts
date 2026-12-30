import { parseFlexibleDate, toISODate } from '../lib/dates';
import { parseMoneyToCents } from '../lib/money';
import { ImportError, ParsedRow } from './types';

/** Lê um campo de um bloco OFX; funciona em OFX 1.x (SGML, sem tag de fechamento) e 2.x (XML). */
function field(block: string, tag: string): string | undefined {
  const m = new RegExp(`<${tag}>\\s*([^<\\r\\n]*)`, 'i').exec(block);
  const v = m?.[1]?.trim();
  return v ? decodeEntities(v) : undefined;
}

function decodeEntities(s: string): string {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

export function isOfx(text: string): boolean {
  return /OFXHEADER|<OFX>/i.test(text.slice(0, 2000));
}

export function parseOfx(text: string): ParsedRow[] {
  if (!isOfx(text)) throw new ImportError('O arquivo não parece ser um OFX válido');

  const blocks = text.match(/<STMTTRN>[\s\S]*?(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>)/gi) ?? [];
  const rows: ParsedRow[] = [];

  for (const block of blocks) {
    const rawDate = field(block, 'DTPOSTED');
    const rawAmount = field(block, 'TRNAMT');
    if (!rawDate || !rawAmount) continue;

    const date = parseFlexibleDate(rawDate.slice(0, 8));
    const amountCents = parseMoneyToCents(rawAmount);
    if (!date || amountCents === null) continue;

    const memo = field(block, 'MEMO');
    const name = field(block, 'NAME');
    const description = (memo && name && !memo.includes(name) ? `${name} - ${memo}` : memo || name || 'Sem descrição')
      .replace(/\s+/g, ' ')
      .trim();

    rows.push({ date: toISODate(date), description, amountCents, externalId: field(block, 'FITID') });
  }

  if (!rows.length) throw new ImportError('Nenhuma transação encontrada no OFX');
  return rows;
}
