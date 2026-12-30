import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseStatement } from '../src/importers';
import { decodeBuffer } from '../src/importers/decode';
import { computeHashes } from '../src/importers/dedupe';

const fixture = (name: string) => decodeBuffer(readFileSync(join(__dirname, '..', '..', 'exemplos', name)));

describe('importação', () => {
  it('lê CSV de cartão Nubank invertendo o sinal', () => {
    const r = parseStatement(fixture('nubank-cartao.csv'), {});
    expect(r.status).toBe('ok');
    if (r.status !== 'ok') return;
    expect(r.format).toBe('nubank-card');
    expect(r.rows).toHaveLength(9);
    expect(r.rows[0]).toMatchObject({ date: '2026-11-28', description: 'Ifood *Restaurante Sabor', amountCents: -4590 });
    expect(r.rows[7].amountCents).toBe(125000); // pagamento entra como positivo
  });

  it('lê CSV de conta Nubank com identificador', () => {
    const r = parseStatement(fixture('nubank-conta.csv'), {});
    if (r.status !== 'ok') throw new Error('esperava ok');
    expect(r.format).toBe('nubank-account');
    expect(r.rows[1]).toMatchObject({ date: '2026-12-03', amountCents: -180000 });
    expect(r.rows[0].externalId).toBe('6750a1f2-0001-4c1b-9f00-aaaaaaaaaaa1');
  });

  it('lê OFX SGML (PagBank) com vírgula decimal e NAME+MEMO', () => {
    const r = parseStatement(fixture('pagbank-extrato.ofx'), {});
    if (r.status !== 'ok') throw new Error('esperava ok');
    expect(r.format).toBe('ofx');
    expect(r.rows).toHaveLength(3);
    expect(r.rows[0]).toMatchObject({ date: '2026-12-05', amountCents: 120000, externalId: 'PB202612050001' });
    expect(r.rows[2]).toMatchObject({ amountCents: -25000, description: 'POSTO IPIRANGA - COMBUSTIVEL' });
  });

  it('lê OFX 2.x (XML)', () => {
    const xml = `<?xml version="1.0"?><?OFX OFXHEADER="200"?><OFX><BANKTRANLIST>
      <STMTTRN><TRNTYPE>DEBIT</TRNTYPE><DTPOSTED>20261201</DTPOSTED><TRNAMT>-10.00</TRNAMT><FITID>A1</FITID><MEMO>CAFE &amp; CIA</MEMO></STMTTRN>
      </BANKTRANLIST></OFX>`;
    const r = parseStatement(xml, {});
    if (r.status !== 'ok') throw new Error('esperava ok');
    expect(r.rows[0]).toMatchObject({ date: '2026-12-01', amountCents: -1000, description: 'CAFE & CIA', externalId: 'A1' });
  });

  it('CSV genérico pede mapeamento e depois importa', () => {
    const csv = 'Data Lançamento;Histórico;Valor (R$)\n05/12/2026;COMPRA PADARIA;-12,50\n06/12/2026;PIX RECEBIDO;100,00';
    const first = parseStatement(csv, {});
    expect(first.status).toBe('needs-mapping');
    if (first.status !== 'needs-mapping') return;
    expect(first.headers).toEqual(['Data Lançamento', 'Histórico', 'Valor (R$)']);

    const second = parseStatement(csv, {
      mapping: { date: 'Data Lançamento', description: 'Histórico', amount: 'Valor (R$)' },
    });
    if (second.status !== 'ok') throw new Error('esperava ok');
    expect(second.rows.map((r) => r.amountCents)).toEqual([-1250, 10000]);
  });

  it('gera hashes diferentes para compras idênticas no mesmo arquivo e iguais entre importações', () => {
    const r = parseStatement(fixture('nubank-cartao.csv'), {});
    if (r.status !== 'ok') throw new Error();
    const h1 = computeHashes(r.rows);
    const h2 = computeHashes(r.rows);
    expect(h1).toEqual(h2);
    expect(new Set(h1).size).toBe(h1.length); // as duas "Uber *Trip" do dia 01/12 são distintas
  });

  it('decodifica arquivo em Windows-1252', () => {
    const buf = Buffer.from([0x50, 0x41, 0x44, 0x41, 0x52, 0x49, 0x41, 0x20, 0x53, 0xc3, 0x4f]); // "PADARIA SÃO" em 1252
    expect(decodeBuffer(buf)).toBe('PADARIA SÃO');
  });
});
