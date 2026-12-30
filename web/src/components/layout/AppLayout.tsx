import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { TransactionForm } from '@/features/transactions/components/TransactionForm';
import { MobileTopbar } from './MobileTopbar';
import { Sidebar } from './Sidebar';

/** Moldura das páginas logadas: menu lateral + conteúdo + formulário de novo lançamento. */
export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [newTx, setNewTx] = useState(false);

  return (
    <div className="min-h-screen md:grid md:grid-cols-[260px_1fr]">
      <Sidebar
        open={menuOpen}
        onNavigate={() => setMenuOpen(false)}
        onNewTransaction={() => {
          setNewTx(true);
          setMenuOpen(false);
        }}
      />

      <div className="min-w-0">
        <MobileTopbar onOpenMenu={() => setMenuOpen(true)} />
        {menuOpen && (
          <button className="fixed top-4 right-4 z-50 text-3xl text-paper md:hidden" onClick={() => setMenuOpen(false)} aria-label="Fechar menu">
            ×
          </button>
        )}
        <main className="mx-auto max-w-6xl px-4 py-8 md:px-10 md:py-12">
          <Outlet />
        </main>
      </div>

      <TransactionForm open={newTx} onClose={() => setNewTx(false)} />
    </div>
  );
}
