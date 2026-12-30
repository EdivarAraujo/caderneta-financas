import { NavLink } from 'react-router-dom';
import { Button } from '@/components/ui';
import { useLogout, useMe } from '@/hooks/useAuth';
import { cn } from '@/lib/cn';
import { NAV_ITEMS } from './navigation';

type SidebarProps = {
  open: boolean;
  onNavigate: () => void;
  onNewTransaction: () => void;
};

export function Sidebar({ open, onNavigate, onNewTransaction }: SidebarProps) {
  const { data: me } = useMe();
  const logout = useLogout();

  return (
    <aside className={cn('fixed inset-0 z-40 flex-col bg-ink text-paper md:sticky md:top-0 md:flex md:h-screen', open ? 'flex' : 'hidden')}>
      <div className="border-b border-paper/15 px-6 py-6">
        <p className="font-display text-3xl font-extrabold tracking-tight italic">Caderneta</p>
        <p className="mt-1 text-xs tracking-[0.25em] text-paper/50 uppercase">finanças pessoais</p>
      </div>

      <div className="px-4 pt-5">
        <Button variant="accent" size="lg" className="w-full justify-between font-semibold" onClick={onNewTransaction}>
          Novo lançamento <span className="text-lg leading-none">+</span>
        </Button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-5">
        {NAV_ITEMS.map((item, i) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-baseline gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
                isActive ? 'bg-paper text-ink' : 'text-paper/70 hover:bg-paper/10 hover:text-paper',
              )
            }
          >
            <span className="num text-[10px] opacity-50">{String(i + 1).padStart(2, '0')}</span>
            <span className="font-medium">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-paper/15 px-6 py-4 text-sm">
        <p className="truncate font-medium">{me?.name}</p>
        <p className="truncate text-xs text-paper/50">{me?.email}</p>
        <button onClick={logout} className="mt-3 text-xs tracking-wider text-paper/60 uppercase underline-offset-4 hover:text-paper hover:underline">
          Sair
        </button>
      </div>
    </aside>
  );
}
