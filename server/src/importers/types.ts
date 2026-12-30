export interface ParsedRow {
  /** YYYY-MM-DD */
  date: string;
  description: string;
  /** negativo = saída, positivo = entrada */
  amountCents: number;
  externalId?: string;
}

export type ImportFormat = 'ofx' | 'nubank-card' | 'nubank-account' | 'csv-generic';

export interface GenericMapping {
  date: string;
  description: string;
  amount: string;
  /** inverte o sinal (útil para faturas, onde compra aparece positiva) */
  invert?: boolean;
}

export class ImportError extends Error {}
