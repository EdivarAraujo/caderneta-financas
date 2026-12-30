import type { ImportFormat } from '@/types';

export const FORMATS: { value: '' | ImportFormat; label: string }[] = [
  { value: '', label: 'Detectar automaticamente' },
  { value: 'ofx', label: 'OFX (qualquer banco)' },
  { value: 'nubank-card', label: 'CSV fatura Nubank' },
  { value: 'nubank-account', label: 'CSV conta Nubank' },
  { value: 'csv-generic', label: 'CSV de outro banco' },
];

export const FORMAT_LABEL = Object.fromEntries(FORMATS.filter((f) => f.value).map((f) => [f.value, f.label])) as Record<ImportFormat, string>;
