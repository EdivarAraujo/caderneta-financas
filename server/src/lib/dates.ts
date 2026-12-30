/** Datas tratadas sempre em UTC ("dia civil"), sem fuso, para casar com a coluna @db.Date. */

export function utcDate(year: number, month1: number, day: number): Date {
  return new Date(Date.UTC(year, month1 - 1, day));
}

export function daysInMonth(year: number, month1: number): number {
  return new Date(Date.UTC(year, month1, 0)).getUTCDate();
}

/** "2026-03-15" -> Date UTC */
export function parseISODate(s: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (!m) throw new Error(`Data inválida: ${s}`);
  return utcDate(+m[1], +m[2], +m[3]);
}

export function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Aceita dd/mm/aaaa, dd/mm/aa, dd-mm-aaaa, aaaa-mm-dd, aaaammdd. */
export function parseFlexibleDate(input: string): Date | null {
  const s = input.trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return validDate(+m[1], +m[2], +m[3]);
  m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/.exec(s);
  if (m) {
    let y = +m[3];
    if (y < 100) y += 2000;
    return validDate(y, +m[2], +m[1]);
  }
  m = /^(\d{4})(\d{2})(\d{2})/.exec(s);
  if (m) return validDate(+m[1], +m[2], +m[3]);
  return null;
}

function validDate(y: number, mo: number, d: number): Date | null {
  if (mo < 1 || mo > 12 || d < 1 || d > daysInMonth(y, mo)) return null;
  return utcDate(y, mo, d);
}

/** Hoje (data local do servidor) como Date UTC à meia-noite. */
export function todayUtc(): Date {
  const n = new Date();
  return utcDate(n.getFullYear(), n.getMonth() + 1, n.getDate());
}

export function currentMonthKey(): string {
  return monthKey(todayUtc());
}

/** "YYYY-MM" */
export function monthKey(d: Date): string {
  return d.toISOString().slice(0, 7);
}

export function parseMonthKey(key: string): { year: number; month: number } {
  const m = /^(\d{4})-(\d{2})$/.exec(key);
  if (!m) throw new Error(`Mês inválido: ${key}`);
  return { year: +m[1], month: +m[2] };
}

export function addMonthsToKey(key: string, n: number): string {
  const { year, month } = parseMonthKey(key);
  const total = year * 12 + (month - 1) + n;
  const y = Math.floor(total / 12);
  const mo = (total % 12) + 1;
  return `${y}-${String(mo).padStart(2, '0')}`;
}

/** Soma meses mantendo o dia (limitado ao último dia do mês destino). */
export function addMonths(d: Date, n: number): Date {
  const key = addMonthsToKey(monthKey(d), n);
  const { year, month } = parseMonthKey(key);
  return utcDate(year, month, Math.min(d.getUTCDate(), daysInMonth(year, month)));
}

export function monthRange(key: string): { start: Date; end: Date } {
  const { year, month } = parseMonthKey(key);
  return { start: utcDate(year, month, 1), end: utcDate(year, month, daysInMonth(year, month)) };
}

export function dayInMonth(key: string, day: number): Date {
  const { year, month } = parseMonthKey(key);
  return utcDate(year, month, Math.min(day, daysInMonth(year, month)));
}
