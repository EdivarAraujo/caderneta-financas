import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { api } from '../lib/api';
import { centsToInput, money, parseMoney, todayISO } from '../lib/format';
import { useAccounts, useCategories, useInvalidateMoney } from '../lib/queries';
import type { Transaction } from '../lib/types';
import { Button, ErrorBox, Field, Modal } from './ui';

const schema = z.object({
  type: z.enum(['EXPENSE', 'INCOME']),
  accountId: z.string().min(1, 'Escolha a conta ou cartão'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida'),
  description: z.string().trim().min(1, 'Informe a descrição').max(200),
  amount: z.string().refine((v) => (parseMoney(v) ?? 0) > 0, 'Informe um valor maior que zero'),
  categoryId: z.string(),
  installments: z.coerce.number<string | number>().int().min(1).max(48),
  notes: z.string().max(500),
});
type FormValues = z.infer<typeof schema>;

/** Sugere um padrão de regra a partir da descrição (primeira palavra significativa). */
function suggestPattern(desc: string) {
  const words = desc.replace(/[*#\d\-/]+/g, ' ').trim().split(/\s+/).filter((w) => w.length > 2);
  return (words[0] ?? desc).toUpperCase();
}

export function TransactionForm({ open, onClose, editing }: { open: boolean; onClose: () => void; editing?: Transaction | null }) {
  const { data: accounts = [] } = useAccounts();
  const { data: categories = [] } = useCategories();
  const invalidate = useInvalidateMoney();
  const qc = useQueryClient();
  const [ruleOffer, setRuleOffer] = useState<{ pattern: string; categoryId: string; name: string } | null>(null);

  const form = useForm<z.input<typeof schema>, unknown, FormValues>({ resolver: zodResolver(schema) });
  const { register, handleSubmit, watch, reset, formState } = form;

  useEffect(() => {
    if (!open) return;
    setRuleOffer(null);
    reset(
      editing
        ? {
            type: editing.amountCents < 0 ? 'EXPENSE' : 'INCOME',
            accountId: editing.accountId,
            date: editing.date,
            description: editing.description,
            amount: centsToInput(editing.amountCents),
            categoryId: editing.categoryId ?? '',
            installments: 1,
            notes: editing.notes ?? '',
          }
        : { type: 'EXPENSE', accountId: accounts[0]?.id ?? '', date: todayISO(), description: '', amount: '', categoryId: '', installments: 1, notes: '' },
    );
  }, [open, editing, accounts, reset]);

  const type = watch('type');
  const accountId = watch('accountId');
  const installments = Number(watch('installments') || 1);
  const amountCents = parseMoney(watch('amount') ?? '') ?? 0;
  const isCard = accounts.find((a) => a.id === accountId)?.type === 'CREDIT_CARD';
  const cats = categories.filter((c) => (type === 'EXPENSE' ? c.kind !== 'INCOME' : c.kind !== 'EXPENSE'));

  const save = useMutation({
    mutationFn: async (v: FormValues) => {
      const cents = parseMoney(v.amount)!;
      if (editing) {
        return api.put<Transaction>(`/transactions/${editing.id}`, {
          date: v.date,
          description: v.description,
          amountCents: v.type === 'EXPENSE' ? -cents : cents,
          categoryId: v.categoryId || null,
          notes: v.notes || null,
        });
      }
      return api.post<Transaction[]>('/transactions', {
        accountId: v.accountId,
        date: v.date,
        description: v.description,
        amountCents: cents,
        type: v.type,
        categoryId: v.categoryId || null,
        installments: isCard ? v.installments : 1,
        notes: v.notes || null,
      });
    },
    onSuccess: async (_r, v) => {
      await invalidate();
      const changedCategory = editing && v.categoryId && v.categoryId !== editing.categoryId;
      if (changedCategory) {
        const name = categories.find((c) => c.id === v.categoryId)?.name ?? '';
        setRuleOffer({ pattern: suggestPattern(v.description), categoryId: v.categoryId, name });
      } else onClose();
    },
  });

  const createRule = useMutation({
    mutationFn: (r: { pattern: string; categoryId: string }) => api.post('/rules', r),
    onSuccess: async () => {
      await api.post('/rules/apply', { overwrite: false });
      await Promise.all([qc.invalidateQueries({ queryKey: ['rules'] }), invalidate()]);
      onClose();
    },
  });

  if (ruleOffer) {
    return (
      <Modal open={open} onClose={onClose} title="Criar uma regra?">
        <p className="text-sm text-ink-soft">
          Da próxima vez, lançamentos cuja descrição contém o texto abaixo vão para <strong className="text-ink">{ruleOffer.name}</strong> automaticamente.
        </p>
        <div className="mt-4">
          <Field label="Se a descrição contém">
            <input className="field num" value={ruleOffer.pattern} onChange={(e) => setRuleOffer({ ...ruleOffer, pattern: e.target.value })} />
          </Field>
        </div>
        <ErrorBox error={createRule.error} />
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Agora não</Button>
          <Button onClick={() => createRule.mutate(ruleOffer)} disabled={ruleOffer.pattern.trim().length < 2 || createRule.isPending}>
            Criar regra
          </Button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Editar lançamento' : 'Novo lançamento'}>
      {!accounts.length ? (
        <p className="text-sm text-ink-soft">Cadastre primeiro uma conta ou cartão em <strong>Contas e cartões</strong>.</p>
      ) : (
        <form onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-4">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-paper p-1">
            {(['EXPENSE', 'INCOME'] as const).map((t) => (
              <label
                key={t}
                className={`cursor-pointer rounded-md py-2 text-center text-sm font-semibold transition-colors ${
                  type === t ? (t === 'EXPENSE' ? 'bg-expense text-paper' : 'bg-income text-paper') : 'text-ink-soft'
                }`}
              >
                <input type="radio" value={t} {...register('type')} className="sr-only" />
                {t === 'EXPENSE' ? 'Despesa' : 'Receita'}
              </label>
            ))}
          </div>

          <Field label="Descrição" error={formState.errors.description?.message}>
            <input className="field" placeholder="Ex.: Mercado do mês" autoFocus {...register('description')} />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Valor (R$)" error={formState.errors.amount?.message}>
              <input className="field num" inputMode="decimal" placeholder="0,00" {...register('amount')} />
            </Field>
            <Field label="Data" error={formState.errors.date?.message}>
              <input type="date" className="field num" {...register('date')} />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Conta / cartão" error={formState.errors.accountId?.message}>
              <select className="field" disabled={!!editing} {...register('accountId')}>
                {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </Field>
            <Field label="Categoria" hint="Vazio = usar as regras automáticas">
              <select className="field" {...register('categoryId')}>
                <option value="">Automática</option>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
          </div>

          {isCard && !editing && type === 'EXPENSE' && (
            <Field label="Parcelas" hint={installments > 1 && amountCents ? `${installments}× de ${money(Math.floor(amountCents / installments))}` : 'À vista'}>
              <select className="field" {...register('installments')}>
                {Array.from({ length: 24 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n === 1 ? 'À vista' : `${n}×`}</option>)}
              </select>
            </Field>
          )}

          <Field label="Observações">
            <textarea rows={2} className="field" {...register('notes')} />
          </Field>

          <ErrorBox error={save.error} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={save.isPending}>{save.isPending ? 'Salvando…' : 'Salvar'}</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
