import type { ReactNode } from 'react';

/** Estado vazio com moldura tracejada. */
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

/** Aviso colorido (sucesso, atenção). */
export function Notice({ tone, title, children }: { tone: 'success' | 'warning'; title?: string; children: ReactNode }) {
  const styles = tone === 'success' ? 'border-income bg-income-soft' : 'border-warn bg-warn-soft';
  return (
    <div className={`rounded-xl border-l-4 px-5 py-4 text-sm ${styles}`}>
      {title && <p className={`font-display text-lg font-semibold ${tone === 'success' ? 'text-income' : ''}`}>{title}</p>}
      {children}
    </div>
  );
}
