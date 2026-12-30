import type { ReactNode } from 'react';

export function PageHeader({ kicker, title, children }: { kicker?: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b-2 border-ink pb-4">
      <div>
        {kicker && <p className="mb-1 text-xs font-semibold tracking-[0.2em] text-ink-faint uppercase">{kicker}</p>}
        <h1 className="font-display text-4xl leading-none font-extrabold tracking-tight md:text-5xl">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}
