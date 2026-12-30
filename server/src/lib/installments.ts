import { addMonths, addMonthsToKey, dayInMonth, monthKey } from './dates';

/**
 * A fatura é identificada pelo mês de VENCIMENTO ("YYYY-MM").
 * Compras feitas a partir do dia de fechamento entram na fatura seguinte.
 * Se o vencimento cai depois do fechamento no mesmo mês (ex.: fecha 3, vence 10), a fatura
 * vence no mesmo mês do fechamento; senão (ex.: fecha 25, vence 5), vence no mês seguinte.
 */
export function invoiceMonthFor(purchaseDate: Date, closingDay: number, dueDay: number): string {
  const key = monthKey(purchaseDate);
  const closingThisMonth = dayInMonth(key, closingDay);
  const closingMonth = purchaseDate.getTime() < closingThisMonth.getTime() ? key : addMonthsToKey(key, 1);
  return dueDay > closingDay ? closingMonth : addMonthsToKey(closingMonth, 1);
}

/** Datas de fechamento e vencimento de uma fatura identificada pelo mês de vencimento. */
export function invoiceDates(invoiceMonth: string, closingDay: number, dueDay: number) {
  const closingMonth = dueDay > closingDay ? invoiceMonth : addMonthsToKey(invoiceMonth, -1);
  return {
    closingDate: dayInMonth(closingMonth, closingDay),
    dueDate: dayInMonth(invoiceMonth, dueDay),
  };
}

/** Divide um valor em n parcelas; a diferença de arredondamento fica na primeira. */
export function splitAmount(totalCents: number, n: number): number[] {
  if (!Number.isInteger(n) || n < 1) throw new Error('Número de parcelas inválido');
  const sign = totalCents < 0 ? -1 : 1;
  const abs = Math.abs(totalCents);
  const base = Math.floor(abs / n);
  const rest = abs - base * n;
  return Array.from({ length: n }, (_, i) => sign * (i === 0 ? base + rest : base));
}

export interface InstallmentPlan {
  number: number;
  total: number;
  amountCents: number;
  date: Date;
  invoiceMonth: string | null;
}

export function planInstallments(
  totalCents: number,
  n: number,
  purchaseDate: Date,
  card?: { closingDay: number; dueDay: number } | null,
): InstallmentPlan[] {
  const amounts = splitAmount(totalCents, n);
  const firstInvoice = card ? invoiceMonthFor(purchaseDate, card.closingDay, card.dueDay) : null;
  return amounts.map((amountCents, i) => ({
    number: i + 1,
    total: n,
    amountCents,
    date: addMonths(purchaseDate, i),
    invoiceMonth: firstInvoice ? addMonthsToKey(firstInvoice, i) : null,
  }));
}

/** Detecta "Parcela 2/10" ou "Parc 2/10" na descrição. */
export function detectInstallment(description: string): { number: number; total: number } | null {
  const m = /parc(?:ela)?\.?\s*(\d{1,2})\s*(?:\/|de)\s*(\d{1,2})/i.exec(description);
  if (!m) return null;
  const number = +m[1];
  const total = +m[2];
  if (number < 1 || total < 2 || number > total) return null;
  return { number, total };
}
