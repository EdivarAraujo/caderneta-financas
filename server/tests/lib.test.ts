import { describe, expect, it } from 'vitest';
import { categorize } from '../src/lib/categorize';
import { addMonths, addMonthsToKey, parseFlexibleDate, parseISODate, toISODate } from '../src/lib/dates';
import { detectInstallment, invoiceDates, invoiceMonthFor, planInstallments, splitAmount } from '../src/lib/installments';
import { parseMoneyToCents } from '../src/lib/money';

describe('parseMoneyToCents', () => {
  it.each([
    ['1.234,56', 123456],
    ['R$ 1.234,56', 123456],
    ['-12.50', -1250],
    ['1,234.56', 123456],
    ['10', 1000],
    ['-250,00', -25000],
    ['1.000', 100000],
    ['(45,90)', -4590],
    ['0.1', 10],
  ])('%s -> %i', (input, expected) => {
    expect(parseMoneyToCents(input)).toBe(expected);
  });

  it('retorna null para texto inválido', () => {
    expect(parseMoneyToCents('abc')).toBeNull();
    expect(parseMoneyToCents('')).toBeNull();
  });
});

describe('datas', () => {
  it('interpreta formatos brasileiros e ISO', () => {
    expect(toISODate(parseFlexibleDate('05/12/2026')!)).toBe('2026-12-05');
    expect(toISODate(parseFlexibleDate('2026-12-05')!)).toBe('2026-12-05');
    expect(toISODate(parseFlexibleDate('05/12/26')!)).toBe('2026-12-05');
    expect(toISODate(parseFlexibleDate('20261205120000[-3:BRT]')!)).toBe('2026-12-05');
    expect(parseFlexibleDate('31/02/2026')).toBeNull();
  });

  it('soma meses respeitando o fim do mês', () => {
    expect(addMonthsToKey('2026-11', 3)).toBe('2027-02');
    expect(addMonthsToKey('2026-01', -1)).toBe('2025-12');
    expect(toISODate(addMonths(parseISODate('2026-01-31'), 1))).toBe('2026-02-28');
  });
});

describe('fatura do cartão', () => {
  // Nubank-like: fecha dia 3, vence dia 10 (mesmo mês)
  it('compra antes do fechamento entra na fatura do mês', () => {
    expect(invoiceMonthFor(parseISODate('2026-12-02'), 3, 10)).toBe('2026-12');
  });
  it('compra no dia do fechamento ou depois vai para a próxima', () => {
    expect(invoiceMonthFor(parseISODate('2026-12-03'), 3, 10)).toBe('2027-01');
    expect(invoiceMonthFor(parseISODate('2026-12-20'), 3, 10)).toBe('2027-01');
  });
  // fecha dia 25, vence dia 5 do mês seguinte
  it('vencimento no mês seguinte ao fechamento', () => {
    expect(invoiceMonthFor(parseISODate('2026-12-20'), 25, 5)).toBe('2027-01');
    expect(invoiceMonthFor(parseISODate('2026-12-26'), 25, 5)).toBe('2027-02');
  });
  it('fechamento dia 31 em fevereiro usa o último dia', () => {
    expect(invoiceMonthFor(parseISODate('2026-02-27'), 31, 10)).toBe('2026-03');
    expect(invoiceMonthFor(parseISODate('2026-02-28'), 31, 10)).toBe('2026-04');
  });
  it('calcula datas de fechamento e vencimento', () => {
    const d = invoiceDates('2027-01', 25, 5);
    expect(toISODate(d.closingDate)).toBe('2026-12-25');
    expect(toISODate(d.dueDate)).toBe('2027-01-05');
  });
});

describe('parcelamento', () => {
  it('divide o valor com o resto na primeira parcela', () => {
    expect(splitAmount(10000, 3)).toEqual([3334, 3333, 3333]);
    expect(splitAmount(-10000, 3)).toEqual([-3334, -3333, -3333]);
    expect(splitAmount(10000, 3).reduce((a, b) => a + b)).toBe(10000);
  });

  it('distribui as parcelas nas faturas seguintes', () => {
    const plan = planInstallments(-30000, 3, parseISODate('2026-12-20'), { closingDay: 3, dueDay: 10 });
    expect(plan.map((p) => p.invoiceMonth)).toEqual(['2027-01', '2027-02', '2027-03']);
    expect(plan.map((p) => toISODate(p.date))).toEqual(['2026-12-20', '2027-01-20', '2027-02-20']);
    expect(plan.map((p) => `${p.number}/${p.total}`)).toEqual(['1/3', '2/3', '3/3']);
  });

  it('sem cartão não há fatura', () => {
    expect(planInstallments(-1000, 1, parseISODate('2026-12-20'))[0].invoiceMonth).toBeNull();
  });

  it('detecta parcela na descrição', () => {
    expect(detectInstallment('Magalu - Parcela 3/10')).toEqual({ number: 3, total: 10 });
    expect(detectInstallment('LOJA PARC 02/06')).toEqual({ number: 2, total: 6 });
    expect(detectInstallment('Compra 15/03')).toBeNull();
  });
});

describe('categorize', () => {
  const rules = [
    { pattern: 'MERCADO', categoryId: 'mercado', priority: 0 },
    { pattern: 'mercadolivre', categoryId: 'compras', priority: 0 },
    { pattern: 'ifood', categoryId: 'alimentacao', priority: 0 },
    { pattern: 'Pagamento de fatura', categoryId: 'transfer', priority: 10 },
  ];
  it('ignora maiúsculas e acentos', () => {
    expect(categorize('Ifood *Restaurante', rules)).toBe('alimentacao');
    expect(categorize('SUPERMÉRCADO X', rules)).toBe('mercado');
  });
  it('prefere o padrão mais específico', () => {
    expect(categorize('MERCADOLIVRE*TENIS', rules)).toBe('compras');
  });
  it('respeita a prioridade', () => {
    expect(categorize('Pagamento de fatura mercado', rules)).toBe('transfer');
  });
  it('sem regra retorna null', () => {
    expect(categorize('Algo desconhecido', rules)).toBeNull();
  });
});
