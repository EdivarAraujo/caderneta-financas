import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type CardProps = {
  children: ReactNode;
  title?: ReactNode;
  /** conteúdo à direita do título (links, botões, legendas) */
  aside?: ReactNode;
  /** false = sem padding interno (para tabelas encostadas na borda) */
  padded?: boolean;
  className?: string;
};

export function Card({ children, title, aside, padded = true, className }: CardProps) {
  return (
    <section className={cn('rounded-2xl border border-line bg-sheet/90 shadow-sheet', padded && 'p-5', className)}>
      {(title || aside) && (
        <header className={cn('flex items-baseline justify-between gap-4', padded ? 'mb-4' : 'px-5 pt-5 pb-3')}>
          {title && <h2 className="font-display text-lg font-semibold tracking-tight">{title}</h2>}
          {aside}
        </header>
      )}
      {children}
    </section>
  );
}
