import { useState } from 'react';
import { Badge, Button, Card, ErrorBox, Input } from '@/components/ui';
import { useApplyRules, useCreateRule, useDeleteRule, useRules } from '@/hooks/useCategories';
import { CategorySelect } from './CategorySelect';

/** Regras "descrição contém X → categoria", com formulário de criação. */
export function RulesPanel() {
  const { data: rules = [] } = useRules();
  const create = useCreateRule();
  const remove = useDeleteRule();
  const apply = useApplyRules();
  const [form, setForm] = useState({ pattern: '', categoryId: '', priority: '0' });

  const canAdd = form.pattern.trim().length >= 2 && !!form.categoryId && !create.isPending;

  return (
    <Card
      title="Regras automáticas"
      aside={
        <Button variant="outline" size="sm" onClick={() => apply.mutate()} disabled={apply.isPending}>
          Aplicar aos sem categoria
        </Button>
      }
    >
      <p className="mb-4 text-sm text-ink-soft">
        Se a descrição do lançamento <strong>contém</strong> o texto, ele vai para a categoria. Maiúsculas e acentos são ignorados; com
        empate, vale o texto mais longo ou a maior prioridade.
      </p>
      {apply.data && <p className="mb-3 text-sm text-income">{apply.data.updated} lançamento(s) categorizados.</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate(
            { pattern: form.pattern, categoryId: form.categoryId, priority: Number(form.priority) || 0 },
            { onSuccess: () => setForm({ ...form, pattern: '' }) },
          );
        }}
        className="mb-5 grid gap-2 rounded-xl bg-paper p-3 sm:grid-cols-[1fr_1fr_70px_auto]"
      >
        <Input className="num" placeholder="ex.: IFOOD" value={form.pattern} onChange={(e) => setForm({ ...form, pattern: e.target.value })} aria-label="Texto da regra" />
        <CategorySelect value={form.categoryId} onChange={(categoryId) => setForm({ ...form, categoryId })} emptyLabel="Categoria…" aria-label="Categoria da regra" />
        <Input className="num" title="Prioridade" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} aria-label="Prioridade" />
        <Button type="submit" disabled={!canAdd}>
          Adicionar
        </Button>
      </form>
      <ErrorBox error={create.error} />

      <ul className="max-h-[60vh] divide-y divide-line overflow-y-auto">
        {rules.map((r) => (
          <li key={r.id} className="flex items-center gap-3 py-2 text-sm">
            <code className="num rounded bg-paper px-2 py-0.5 text-xs">{r.pattern}</code>
            <span className="text-ink-faint">→</span>
            <Badge color={r.category.color}>{r.category.name}</Badge>
            {r.priority > 0 && <span className="num text-xs text-ink-faint">prio {r.priority}</span>}
            <button className="ml-auto text-xs text-ink-faint hover:text-expense" onClick={() => remove.mutate(r.id)} aria-label={`Remover regra ${r.pattern}`}>
              remover
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
