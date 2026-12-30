import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

/** Link sublinhado padrão para "Ver todos", "Editar" etc. */
export function TextLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="text-xs font-semibold underline underline-offset-4 hover:text-ink-soft">
      {children}
    </Link>
  );
}
