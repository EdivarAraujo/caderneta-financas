import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, ErrorBox, Field, Input, Modal, Select, Textarea } from '@/components/ui';
import { useAccounts } from '@/hooks/useAccounts';
import { useCategories } from '@/hooks/useCategories';
import { useSaveTransaction } from '@/hooks/useTransactions';
import { cn } from '@/lib/cn';
import { centsToInput, money, parseMoney, todayISO } from '@/lib/format';
import type { Transaction } from '@/types';
import { RuleSuggestion, suggestPattern, type RuleOffer } from './RuleSuggestion';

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
type FormInput = z.input<typeof schema>;
type FormValues = z.infer<typeof schema>;

type Props = { open: boolean; onClose: () => void; editing?: Transaction | null };

/** Criar ou editar um lançamento (com parcelas no cartão). */
export function TransactionForm({ open, onClose, editing }: Props) {
  const { data: accounts = [] } = useAccounts();
  const { data: categories = [] } = useCategories();
  const save = useSaveTransaction(editing?.id);
  const [ruleOffer, setRuleOffer] = useState<RuleOffer | null>(null);
  const { register, handleSubmit, watch, reset, formState } = useForm<FormInput, unknown, FormValues>({ resolver: zodResolver(schema) });
  const { errors } = formState;

  useEffect(() => {
    if (!open) return;
    setRuleOffer(null);
    save.reset();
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing, accounts, reset]);

  const type = watch('type');
  const accountId = watch('accountId');
  const installments = Number(watch('installments') || 1);
  const amountCents = parseMoney(watch('amount') ?? '') ?? 0;
  const isCard = accounts.find((a) => a.id === accountId)?.type === 'CREDIT_CARD';
  const options = categories.filter((c) => (type === 'EXPENSE' ? c.kind !== 'INCOME' : c.kind !== 'EXPENSE'));

  const onSubmit = (v: FormValues) => {
    const cents = parseMoney(v.amount)!;
    const body = editing
      ? { date: v.date, description: v.description, amountCents: v.type === 'EXPENSE' ? -cents : cents, categoryId: v.categoryId || null, notes: v.notes || null }
      : {
          accountId: v.accountId,
          date: v.date,
          description: v.description,
          amountCents: cents,
          type: v.type,
          categoryId: v.categoryId || null,
          installments: isCard ? v.installments : 1,
          notes: v.notes || null,
        };
    save.mutate(body, {
      onSuccess: () => {
        const changedCategory = editing && v.categoryId && v.categoryId !== editing.categoryId;
        if (!changedCategory) return onClose();
        setRuleOffer({
          pattern: suggestPattern(v.description),
          categoryId: v.categoryId,
          categoryName: categories.find((c) => c.id === v.categoryId)?.name ?? '',
        });
      },
    });
  };

  if (open && ruleOffer) return <RuleSuggestion offer={ruleOffer} onClose={onClose} />;

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Editar lançamento' : 'Novo lançamento'}>
      {!accounts.length ? (
        <p className="text-sm text-ink-soft">
          Cadastre primeiro uma conta ou cartão em <strong>Contas e cartões</strong>.
        </p>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-paper p-1">
            {(['EXPENSE', 'INCOME'] as const).map((t) => (
              <label
                key={t}
                className={cn(
                  'cursor-pointer rounded-md py-2 text-center text-sm font-semibold transition-colors',
                  type === t ? (t === 'EXPENSE' ? 'bg-expense text-paper' : 'bg-income text-paper') : 'text-ink-soft',
                )}
              >
                <input type="radio" value={t} {...register('type')} className="sr-only" />
                {t === 'EXPENSE' ? 'Despesa' : 'Receita'}
              </label>
            ))}
          </div>

          <Field label="Descrição" error={errors.description?.message}>
            <Input placeholder="Ex.: Mercado do mês" autoFocus {...register('description')} />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Valor (R$)" error={errors.amount?.message}>
              <Input className="num" inputMode="decimal" placeholder="0,00" {...register('amount')} />
            </Field>
            <Field label="Data" error={errors.date?.message}>
              <Input type="date" className="num" {...register('date')} />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Conta / cartão" error={errors.accountId?.message}>
              <Select disabled={!!editing} {...register('accountId')}>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Categoria" hint="Vazio = usar as regras automáticas">
              <Select {...register('categoryId')}>
                <option value="">Automática</option>
                {options.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          {isCard && !editing && type === 'EXPENSE' && (
            <Field
              label="Parcelas"
              hint={installments > 1 && amountCents ? `${installments}× de ${money(Math.floor(amountCents / installments))}` : 'À vista'}
            >
              <Select {...register('installments')}>
                {Array.from({ length: 24 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n === 1 ? 'À vista' : `${n}×`}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          <Field label="Observações">
            <Textarea rows={2} {...register('notes')} />
          </Field>

          <ErrorBox error={save.error} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending ? 'Salvando…' : 'Salvar'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
