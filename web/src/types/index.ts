export type AccountType = 'CHECKING' | 'WALLET' | 'CREDIT_CARD';
export type CategoryKind = 'EXPENSE' | 'INCOME' | 'TRANSFER';

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  institution: string | null;
  color: string;
  closingDay: number | null;
  dueDay: number | null;
  balanceCents: number;
}

export interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
  color: string;
  _count?: { transactions: number };
}

export interface Rule {
  id: string;
  pattern: string;
  categoryId: string;
  priority: number;
  category: Pick<Category, 'id' | 'name' | 'color' | 'kind'>;
}

export interface Transaction {
  id: string;
  date: string;
  description: string;
  amountCents: number;
  invoiceMonth: string | null;
  installmentNumber: number | null;
  installmentTotal: number | null;
  groupId: string | null;
  notes: string | null;
  categoryId: string | null;
  accountId: string;
  category: Pick<Category, 'id' | 'name' | 'color' | 'kind'> | null;
  account: Pick<Account, 'id' | 'name' | 'color' | 'type'>;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  sumCents: number;
}

export interface Totals {
  incomeCents: number;
  expenseCents: number;
  balanceCents: number;
}

export interface Summary {
  month: string;
  current: Totals;
  previous: Totals;
  byCategory: { categoryId: string | null; name: string; color: string; totalCents: number }[];
}

export interface MonthlyPoint extends Totals {
  month: string;
}

export interface BudgetItem {
  category: { id: string; name: string; color: string };
  budgetId: string | null;
  limitCents: number | null;
  spentCents: number;
  ratio: number | null;
  status: 'none' | 'ok' | 'warning' | 'over';
}

export type InvoiceStatus = 'OPEN' | 'CLOSED' | 'PAID';

export interface InvoiceSummary {
  month: string;
  closingDate: string;
  dueDate: string;
  totalCents: number;
  count: number;
  status: InvoiceStatus;
  paidAt: string | null;
  isCurrent: boolean;
}

export interface InvoiceDetail {
  account: Account;
  month: string;
  previousMonth: string;
  nextMonth: string;
  closingDate: string;
  dueDate: string;
  status: InvoiceStatus;
  paidAt: string | null;
  totalCents: number;
  items: Transaction[];
}

export type ImportFormat = 'ofx' | 'nubank-card' | 'nubank-account' | 'csv-generic';

export interface PreviewRow {
  date: string;
  description: string;
  amountCents: number;
  externalId?: string;
  hash: string;
  duplicate: boolean;
  categoryId: string | null;
  installmentNumber: number | null;
  installmentTotal: number | null;
}

export type PreviewResult =
  | {
      status: 'ok';
      format: ImportFormat;
      isCard: boolean;
      suggestedInvoiceMonth: string | null;
      rows: PreviewRow[];
      summary: { total: number; duplicates: number; categorized: number };
    }
  | { status: 'needs-mapping'; format: 'csv-generic'; headers: string[]; sample: Record<string, string>[] };

export interface ImportBatch {
  id: string;
  fileName: string;
  format: string;
  importedCount: number;
  skippedCount: number;
  createdAt: string;
  account: { name: string };
}

export const ACCOUNT_TYPE_LABEL: Record<AccountType, string> = {
  CHECKING: 'Conta corrente',
  WALLET: 'Carteira / dinheiro',
  CREDIT_CARD: 'Cartão de crédito',
};

export const KIND_LABEL: Record<CategoryKind, string> = {
  EXPENSE: 'Despesa',
  INCOME: 'Receita',
  TRANSFER: 'Transferência',
};
