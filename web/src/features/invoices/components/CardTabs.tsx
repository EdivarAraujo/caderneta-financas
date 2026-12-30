import { cn } from '@/lib/cn';
import type { Account } from '@/types';

export function CardTabs({ cards, value, onChange }: { cards: Account[]; value: string; onChange: (id: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-lg border border-line bg-sheet p-1" role="tablist">
      {cards.map((c) => (
        <button
          key={c.id}
          role="tab"
          aria-selected={value === c.id}
          onClick={() => onChange(c.id)}
          className={cn(
            'flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium',
            value === c.id ? 'bg-ink text-paper' : 'text-ink-soft hover:text-ink',
          )}
        >
          <span className="size-2.5 rounded-full" style={{ background: c.color }} />
          {c.name}
        </button>
      ))}
    </div>
  );
}
