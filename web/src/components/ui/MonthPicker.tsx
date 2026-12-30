import { addMonths, monthLabel } from '@/lib/format';

export function MonthPicker({ value, onChange }: { value: string; onChange: (month: string) => void }) {
  return (
    <div className="inline-flex items-center rounded-lg border border-line bg-sheet">
      <button className="px-3 py-2 text-ink-soft hover:text-ink" onClick={() => onChange(addMonths(value, -1))} aria-label="Mês anterior">
        ‹
      </button>
      <span className="inline-block min-w-36 text-center font-display text-sm font-semibold first-letter:uppercase">{monthLabel(value)}</span>
      <button className="px-3 py-2 text-ink-soft hover:text-ink" onClick={() => onChange(addMonths(value, 1))} aria-label="Próximo mês">
        ›
      </button>
    </div>
  );
}
