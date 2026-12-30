/** Barra do topo no celular (o menu lateral fica escondido). */
export function MobileTopbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  return (
    <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-paper/90 px-4 py-3 backdrop-blur md:hidden">
      <span className="font-display text-xl font-extrabold italic">Caderneta</span>
      <button onClick={onOpenMenu} className="rounded-md border border-line px-3 py-1 text-sm">
        Menu
      </button>
    </div>
  );
}
