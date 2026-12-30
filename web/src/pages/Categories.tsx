import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Badge, Button, Card, ErrorBox, Field, Loading, Modal, PageHeader, Select } from '../components/ui';
import { api } from '../lib/api';
import { useCategories, useInvalidateMoney, useRules } from '../lib/queries';
import { KIND_LABEL, type Category, type CategoryKind } from '../lib/types';

function CategoryModal({ editing, onClose }: { editing: Partial<Category> | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(editing?.name ?? '');
  const [kind, setKind] = useState<CategoryKind>(editing?.kind ?? 'EXPENSE');
  const [color, setColor] = useState(editing?.color ?? '#8a8172');
  const save = useMutation({
    mutationFn: () => (editing?.id ? api.put(`/categories/${editing.id}`, { name, kind, color }) : api.post('/categories', { name, kind, color })),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['categories'] }); onClose(); },
  });
  return (
    <Modal open onClose={onClose} title={editing?.id ? 'Editar categoria' : 'Nova categoria'}>
      <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-4">
        <div className="grid grid-cols-[1fr_80px] gap-3">
          <Field label="Nome"><input className="field" value={name} onChange={(e) => setName(e.target.value)} autoFocus /></Field>
          <Field label="Cor"><input type="color" className="field h-[42px] !p-1" value={color} onChange={(e) => setColor(e.target.value)} /></Field>
        </div>
        <Field label="Tipo" hint={kind === 'TRANSFER' ? 'Transferências (ex.: pagamento de fatura) não entram nos relatórios' : undefined}>
          <Select value={kind} onChange={(e) => setKind(e.target.value as CategoryKind)}>
            {Object.entries(KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </Field>
        <ErrorBox error={save.error} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={!name.trim() || save.isPending}>Salvar</Button>
        </div>
      </form>
    </Modal>
  );
}

export function CategoriesPage() {
  const { data: categories = [], isLoading } = useCategories();
  const { data: rules = [] } = useRules();
  const qc = useQueryClient();
  const invalidate = useInvalidateMoney();
  const [editing, setEditing] = useState<Partial<Category> | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [rule, setRule] = useState({ pattern: '', categoryId: '', priority: '0' });

  const delCat = useMutation({
    mutationFn: (id: string) => api.del(`/categories/${id}`),
    onSuccess: async () => { await Promise.all([invalidate(), qc.invalidateQueries({ queryKey: ['rules'] })]); setDeleting(null); },
  });
  const addRule = useMutation({
    mutationFn: () => api.post('/rules', { pattern: rule.pattern, categoryId: rule.categoryId, priority: Number(rule.priority) || 0 }),
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['rules'] }); setRule({ ...rule, pattern: '' }); },
  });
  const delRule = useMutation({
    mutationFn: (id: string) => api.del(`/rules/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['rules'] }),
  });
  const apply = useMutation({
    mutationFn: () => api.post<{ updated: number }>('/rules/apply', { overwrite: false }),
    onSuccess: invalidate,
  });

  if (isLoading) return <Loading />;

  return (
    <>
      <PageHeader kicker="Organização" title="Categorias e regras">
        <Button onClick={() => setEditing({})}>+ Nova categoria</Button>
      </PageHeader>

      <div className="stagger grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <Card title="Categorias">
          {(['EXPENSE', 'INCOME', 'TRANSFER'] as const).map((kind) => (
            <div key={kind} className="mb-5 last:mb-0">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-widest text-ink-faint">{KIND_LABEL[kind]}</p>
              <ul className="divide-y divide-line">
                {categories.filter((c) => c.kind === kind).map((c) => (
                  <li key={c.id} className="group flex items-center gap-3 py-2 text-sm">
                    <span className="h-3 w-3 rounded-sm" style={{ background: c.color }} />
                    <span className="flex-1">{c.name}</span>
                    <span className="num text-xs text-ink-faint">{c._count?.transactions ?? 0}</span>
                    <button className="text-xs text-ink-soft opacity-0 hover:text-ink group-hover:opacity-100 focus:opacity-100" onClick={() => setEditing(c)}>editar</button>
                    <button className="text-xs text-expense opacity-0 group-hover:opacity-100 focus:opacity-100" onClick={() => setDeleting(c)}>excluir</button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </Card>

        <Card
          title="Regras automáticas"
          aside={<Button variant="outline" className="!py-1 text-xs" onClick={() => apply.mutate()} disabled={apply.isPending}>Aplicar aos sem categoria</Button>}
        >
          <p className="mb-4 text-sm text-ink-soft">
            Se a descrição do lançamento <strong>contém</strong> o texto, ele vai para a categoria. Maiúsculas e acentos são ignorados; com empate, vale o texto mais longo ou a maior prioridade.
          </p>
          {apply.data && <p className="mb-3 text-sm text-income">{apply.data.updated} lançamento(s) categorizados.</p>}
          <form
            onSubmit={(e) => { e.preventDefault(); addRule.mutate(); }}
            className="mb-5 grid gap-2 rounded-xl bg-paper p-3 sm:grid-cols-[1fr_1fr_70px_auto]"
          >
            <input className="field num" placeholder="ex.: IFOOD" value={rule.pattern} onChange={(e) => setRule({ ...rule, pattern: e.target.value })} aria-label="Texto da regra" />
            <Select value={rule.categoryId} onChange={(e) => setRule({ ...rule, categoryId: e.target.value })} aria-label="Categoria da regra">
              <option value="">Categoria…</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            <input className="field num" title="Prioridade" value={rule.priority} onChange={(e) => setRule({ ...rule, priority: e.target.value })} aria-label="Prioridade" />
            <Button type="submit" disabled={rule.pattern.trim().length < 2 || !rule.categoryId || addRule.isPending}>Adicionar</Button>
          </form>
          <ErrorBox error={addRule.error} />
          <ul className="max-h-[60vh] divide-y divide-line overflow-y-auto">
            {rules.map((r) => (
              <li key={r.id} className="flex items-center gap-3 py-2 text-sm">
                <code className="num rounded bg-paper px-2 py-0.5 text-xs">{r.pattern}</code>
                <span className="text-ink-faint">→</span>
                <Badge color={r.category.color}>{r.category.name}</Badge>
                {r.priority > 0 && <span className="num text-xs text-ink-faint">prio {r.priority}</span>}
                <button className="ml-auto text-xs text-ink-faint hover:text-expense" onClick={() => delRule.mutate(r.id)} aria-label={`Remover regra ${r.pattern}`}>remover</button>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {editing && <CategoryModal key={editing.id ?? 'new'} editing={editing} onClose={() => setEditing(null)} />}

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Excluir categoria">
        <p className="text-sm">
          Os {deleting?._count?.transactions ?? 0} lançamentos de <strong>{deleting?.name}</strong> ficarão sem categoria, e as regras e orçamentos dela serão removidos.
        </p>
        <ErrorBox error={delCat.error} />
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleting(null)}>Cancelar</Button>
          <Button className="!bg-expense" onClick={() => deleting && delCat.mutate(deleting.id)} disabled={delCat.isPending}>Excluir</Button>
        </div>
      </Modal>
    </>
  );
}
