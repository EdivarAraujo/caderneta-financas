import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { addMonths, money, monthLabel } from '../lib/format';

type Variant = 'primary' | 'ghost' | 'danger' | 'outline';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-ink text-paper hover:bg-ink/85',
  outline: 'border border-ink/80 text-ink hover:bg-ink hover:text-paper',
  ghost: 'text-ink-soft hover:text-ink hover:bg-ink/5',
  danger: 'text-expense hover:bg-expense-soft',
};

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}

export function Card({ children, className = '', title, aside }: { children: ReactNode; className?: string; title?: ReactNode; aside?: ReactNode }) {
  return (
    <section className={`rounded-2xl border border-line bg-sheet/90 p-5 shadow-[0_1px_0_#fff_inset,0_10px_30px_-18px_rgba(60,45,20,0.35)] ${className}`}>
      {(title || aside) && (
        <header className="mb-4 flex items-baseline justify-between gap-4">
          {title && <h2 className="font-display text-lg font-semibold tracking-tight">{title}</h2>}
          {aside}
        </header>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ kicker, title, children }: { kicker?: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink pb-4">
      <div>
        {kicker && <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint">{kicker}</p>}
        <h1 className="font-display text-4xl font-extrabold leading-none tracking-tight md:text-5xl">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function Money({ cents, signed = false, className = '' }: { cents: number; signed?: boolean; className?: string }) {
  const color = !signed ? '' : cents < 0 ? 'text-expense' : cents > 0 ? 'text-income' : 'text-ink-faint';
  const prefix = signed && cents > 0 ? '+' : '';
  return <span className={`num whitespace-nowrap ${color} ${className}`}>{prefix}{money(cents)}</span>;
}

export function Field({ label, error, children, hint }: { label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wider text-ink-soft">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-ink-faint">{hint}</span>}
      {error && <span className="mt-1 block text-xs font-medium text-expense">{error}</span>}
    </label>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/40 p-4 pt-[8vh] backdrop-blur-[2px]" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`animate-rise w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} rounded-2xl border border-line bg-sheet p-6 shadow-2xl`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold">{title}</h2>
          <button onClick={onClose} className="rounded-md px-2 text-2xl leading-none text-ink-faint hover:text-ink" aria-label="Fechar">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Badge({ children, color }: { children: ReactNode; color?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-2 py-0.5 text-xs font-medium text-ink-soft">
      {color && <span className="h-2 w-2 rounded-full" style={{ background: color }} />}
      {children}
    </span>
  );
}

export function ProgressBar({ ratio, status }: { ratio: number; status: 'ok' | 'warning' | 'over' | 'none' }) {
  const color = status === 'over' ? 'bg-expense' : status === 'warning' ? 'bg-warn' : 'bg-income';
  return (
    <div className="relative h-2.5 overflow-hidden rounded-full bg-line/70">
      <div className={`h-full rounded-full ${color} transition-[width] duration-700`} style={{ width: `${Math.min(100, ratio * 100)}%` }} />
      <div className="absolute inset-y-0 left-[80%] w-px bg-ink/30" title="80%" />
    </div>
  );
}

export function MonthPicker({ value, onChange }: { value: string; onChange: (m: string) => void }) {
  return (
    <div className="inline-flex items-center rounded-lg border border-line bg-sheet">
      <button className="px-3 py-2 text-ink-soft hover:text-ink" onClick={() => onChange(addMonths(value, -1))} aria-label="Mês anterior">‹</button>
      <span className="min-w-36 text-center font-display text-sm font-semibold capitalize">{monthLabel(value)}</span>
      <button className="px-3 py-2 text-ink-soft hover:text-ink" onClick={() => onChange(addMonths(value, 1))} aria-label="Próximo mês">›</button>
    </div>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border-2 border-dashed border-line px-6 py-10 text-center">
      <p className="font-display text-xl font-semibold">{title}</p>
      {children && <div className="mt-2 text-sm text-ink-soft">{children}</div>}
    </div>
  );
}

export function Loading() {
  return <p className="animate-pulse py-8 text-center text-sm text-ink-faint">Carregando…</p>;
}

export function ErrorBox({ error }: { error: unknown }) {
  if (!error) return null;
  return (
    <p className="rounded-lg border border-expense/30 bg-expense-soft px-3 py-2 text-sm text-expense">
      {error instanceof Error ? error.message : 'Algo deu errado'}
    </p>
  );
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`field ${props.className ?? ''}`} />;
}
