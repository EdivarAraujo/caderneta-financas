import { Card } from '@/components/ui';
import { KIND_LABEL, type Category } from '@/types';

type CategoryListProps = { categories: Category[]; onEdit: (c: Category) => void; onDelete: (c: Category) => void };

/** Categorias agrupadas por tipo; ações aparecem ao passar o mouse. */
export function CategoryList({ categories, onEdit, onDelete }: CategoryListProps) {
  return (
    <Card title="Categorias">
      {(['EXPENSE', 'INCOME', 'TRANSFER'] as const).map((kind) => (
        <div key={kind} className="mb-5 last:mb-0">
          <p className="mb-2 text-[11px] font-semibold tracking-widest text-ink-faint uppercase">{KIND_LABEL[kind]}</p>
          <ul className="divide-y divide-line">
            {categories
              .filter((c) => c.kind === kind)
              .map((c) => (
                <li key={c.id} className="group flex items-center gap-3 py-2 text-sm">
                  <span className="size-3 rounded-sm" style={{ background: c.color }} />
                  <span className="flex-1">{c.name}</span>
                  <span className="num text-xs text-ink-faint" title="lançamentos">
                    {c._count?.transactions ?? 0}
                  </span>
                  <button className="text-xs text-ink-soft opacity-0 group-hover:opacity-100 hover:text-ink focus:opacity-100" onClick={() => onEdit(c)}>
                    editar
                  </button>
                  <button className="text-xs text-expense opacity-0 group-hover:opacity-100 focus:opacity-100" onClick={() => onDelete(c)}>
                    excluir
                  </button>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </Card>
  );
}
