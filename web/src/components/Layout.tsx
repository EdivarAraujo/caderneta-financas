import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import { useMe } from '../lib/queries';
import { TransactionForm } from './TransactionForm';

const NAV = [
  { to: '/', label: 'Painel', n: '01' },
  { to: '/transacoes', label: 'Lançamentos', n: '02' },
  { to: '/faturas', label: 'Faturas', n: '03' },
  { to: '/orcamentos', label: 'Orçamentos', n: '04' },
  { to: '/importar', label: 'Importar extrato', n: '05' },
  { to: '/contas', label: 'Contas e cartões', n: '06' },
  { to: '/categorias', label: 'Categorias e regras', n: '07' },
];

export function Layout() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [newTx, setNewTx] = useState(false);
  const [menu, setMenu] = useState(false);

  async function logout() {
    await api.post('/auth/logout');
    qc.clear();
    navigate('/login');
  }

  return (
    <div className="min-h-screen md:grid md:grid-cols-[260px_1fr]">
      <aside className={`${menu ? 'flex' : 'hidden'} fixed inset-0 z-40 flex-col bg-ink text-paper md:sticky md:top-0 md:flex md:h-screen`}>
        <div className="border-b border-paper/15 px-6 py-6">
          <p className="font-display text-3xl font-extrabold italic tracking-tight">Caderneta</p>
          <p className="mt-1 text-xs uppercase tracking-[0.25em] text-paper/50">finanças pessoais</p>
        </div>

        <div className="px-4 pt-5">
          <button
            onClick={() => { setNewTx(true); setMenu(false); }}
            className="flex w-full items-center justify-between rounded-lg bg-warn px-4 py-3 text-sm font-semibold text-ink transition-transform hover:-translate-y-0.5"
          >
            Novo lançamento <span className="text-lg leading-none">+</span>
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-5">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMenu(false)}
              className={({ isActive }) =>
                `group flex items-baseline gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                  isActive ? 'bg-paper text-ink' : 'text-paper/70 hover:bg-paper/10 hover:text-paper'
                }`
              }
            >
              <span className="num text-[10px] opacity-50">{item.n}</span>
              <span className="font-medium">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-paper/15 px-6 py-4 text-sm">
          <p className="truncate font-medium">{me?.name}</p>
          <p className="truncate text-xs text-paper/50">{me?.email}</p>
          <button onClick={logout} className="mt-3 text-xs uppercase tracking-wider text-paper/60 underline-offset-4 hover:text-paper hover:underline">
            Sair
          </button>
        </div>
      </aside>

      <div className="min-w-0">
        <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-paper/90 px-4 py-3 backdrop-blur md:hidden">
          <span className="font-display text-xl font-extrabold italic">Caderneta</span>
          <button onClick={() => setMenu(true)} className="rounded-md border border-line px-3 py-1 text-sm">Menu</button>
        </div>
        {menu && <button className="fixed right-4 top-4 z-50 text-3xl text-paper md:hidden" onClick={() => setMenu(false)} aria-label="Fechar menu">×</button>}
        <main className="mx-auto max-w-6xl px-4 py-8 md:px-10 md:py-12">
          <Outlet />
        </main>
      </div>

      <TransactionForm open={newTx} onClose={() => setNewTx(false)} />
    </div>
  );
}
