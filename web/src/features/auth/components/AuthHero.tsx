/** Painel escuro à esquerda da tela de login (só em telas grandes). */
export function AuthHero() {
  return (
    <div className="relative hidden overflow-hidden bg-ink p-12 text-paper lg:flex lg:flex-col lg:justify-between">
      <p className="font-display text-3xl font-extrabold italic">Caderneta</p>
      <div className="stagger relative z-10 max-w-md">
        <p className="font-display text-6xl leading-[0.95] font-extrabold tracking-tight">
          Cada real
          <br />
          no seu <em className="text-warn">lugar</em>.
        </p>
        <p className="mt-6 text-lg text-paper/70">
          Importe os extratos do Nubank, Digio e PagBank, defina limites por categoria e veja para onde o dinheiro vai — mês a mês.
        </p>
      </div>
      {/* pauta de livro-caixa decorativa */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,var(--color-paper)_0_1px,transparent_1px_34px)] opacity-[0.07]"
      />
      <div aria-hidden className="absolute inset-y-0 left-24 w-px bg-expense/60" />
      <p className="num relative z-10 text-xs text-paper/40">R$ 0,00 → controle</p>
    </div>
  );
}
