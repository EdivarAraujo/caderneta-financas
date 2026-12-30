import { useState } from 'react';
import { Button, ConfirmModal, Loading, PageHeader } from '@/components/ui';
import { useCategories, useDeleteCategory } from '@/hooks/useCategories';
import type { Category } from '@/types';
import { CategoryList } from './components/CategoryList';
import { CategoryModal } from './components/CategoryModal';
import { RulesPanel } from './components/RulesPanel';

export function CategoriesPage() {
  const { data: categories = [], isLoading } = useCategories();
  const del = useDeleteCategory();
  const [editing, setEditing] = useState<Partial<Category> | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);

  if (isLoading) return <Loading />;

  return (
    <>
      <PageHeader kicker="Organização" title="Categorias e regras">
        <Button onClick={() => setEditing({})}>+ Nova categoria</Button>
      </PageHeader>

      <div className="stagger grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <CategoryList categories={categories} onEdit={setEditing} onDelete={setDeleting} />
        <RulesPanel />
      </div>

      {editing && <CategoryModal key={editing.id ?? 'new'} editing={editing} onClose={() => setEditing(null)} />}

      <ConfirmModal
        open={!!deleting}
        title="Excluir categoria"
        confirmLabel="Excluir"
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && del.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
        pending={del.isPending}
        error={del.error}
      >
        Os {deleting?._count?.transactions ?? 0} lançamentos de <strong>{deleting?.name}</strong> ficarão sem categoria, e as regras e
        orçamentos dela serão removidos.
      </ConfirmModal>
    </>
  );
}
