import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, Card, Empty, ErrorBox, Field, Loading, Modal, Money, PageHeader } from '../components/ui';
import { api } from '../lib/api';
import { useAccounts, useInvalidateMoney } from '../lib/queries';
import { ACCOUNT_TYPE_LABEL, type Account } from '../lib/types';

const INSTITUTIONS: Record<string, string> = { Nubank: '#820AD1', Digio: '#1D4F91', PagBank: '#1F8A5B', Outro: '#2B4C6F' };

const day = z.string().refine((v) => v === '' || (Number(v) >= 1 && Number(v) <= 31), 'Dia entre 1 e 31');
const schema = z
  .object({
    name: z.string().trim().min(1, 'Informe o nome'),
    type: z.enum(['CHECKING', 'WALLET', 'CREDIT_CARD']),
    institution: z.string(),
    color: z.string(),
    closingDay: day,
    dueDay: day,
  })
  .superRefine((v, ctx) => {
    if (v.type === 'CREDIT_CARD') {
      if (!v.closingDay) ctx.addIssue({ code: 'custom', path: ['closingDay'], message: 'Obrigatório para cartão' });
      if (!v.dueDay) ctx.addIssue({ code: 'custom', path: ['dueDay'], message: 'Obrigatório para cartão' });
    }
  });
type Values = z.infer<typeof schema>;

function AccountForm({ open, onClose, editing }: { open: boolean; onClose: () => void; editing: Account | null }) {
  const invalidate = useInvalidateMoney();
  const { register, handleSubmit, reset, watch, setValue, formState } = useForm<Values>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (!open) return;
    reset(
      editing
        ? {
            name: editing.name,
            type: editing.type,
            institution: editing.institution ?? '',
            color: editing.color,
            closingDay: editing.closingDay ? String(editing.closingDay) : '',
            dueDay: editing.dueDay ? String(editing.dueDay) : '',
          }
        : { name: '', type: 'CREDIT_CARD', institution: 'Nubank', color: INSTITUTIONS.Nubank, closingDay: '', dueDay: '' },
    );
  }, [open, editing, reset]);

  const save = useMutation({
    mutationFn: (v: Values) => {
      const body = {
        ...v,
        institution: v.institution || null,
        closingDay: v.closingDay ? Number(v.closingDay) : null,
        dueDay: v.dueDay ? Number(v.dueDay) : null,
      };
      return editing ? api.put(`/accounts/${editing.id}`, body) : api.post('/accounts', body);
    },
    onSuccess: async () => {
      await invalidate();
      onClose();
    },
  });

  const type = watch('type');
  const institution = watch('institution');

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Editar conta' : 'Nova conta ou cartão'}>
      <form onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-4">
        <Field label="Banco">
          <div className="flex flex-wrap gap-2">
            {Object.entries(INSTITUTIONS).map(([name, color]) => (
              <button
                type="button"
                key={name}
                onClick={() => { setValue('institution', name === 'Outro' ? '' : name); setValue('color', color); }}
                className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm ${
                  (institution || 'Outro') === name ? 'border-ink bg-ink text-paper' : 'border-line hover:border-ink'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} /> {name}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Tipo">
          <select className="field" {...register('type')}>
            {Object.entries(ACCOUNT_TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-[1fr_80px] gap-3">
          <Field label="Nome" error={formState.errors.name?.message}>
            <input className="field" placeholder="Ex.: Cartão Nubank" {...register('name')} />
          </Field>
          <Field label="Cor">
            <input type="color" className="field h-[42px] !p-1" {...register('color')} />
          </Field>
        </div>
        {type === 'CREDIT_CARD' && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Dia do fechamento" error={formState.errors.closingDay?.message} hint="Compras a partir deste dia vão para a próxima fatura">
              <input className="field num" inputMode="numeric" {...register('closingDay')} />
            </Field>
            <Field label="Dia do vencimento" error={formState.errors.dueDay?.message}>
              <input className="field num" inputMode="numeric" {...register('dueDay')} />
            </Field>
          </div>
        )}
        <ErrorBox error={save.error} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" disabled={save.isPending}>Salvar</Button>
        </div>
      </form>
    </Modal>
  );
}

export function AccountsPage() {
  const { data: accounts = [], isLoading } = useAccounts();
  const invalidate = useInvalidateMoney();
  const [form, setForm] = useState<{ open: boolean; editing: Account | null }>({ open: false, editing: null });
  const [deleting, setDeleting] = useState<Account | null>(null);
  const del = useMutation({
    mutationFn: (id: string) => api.del(`/accounts/${id}`),
    onSuccess: async () => { await invalidate(); setDeleting(null); },
  });

  return (
    <>
      <PageHeader kicker="Onde está o dinheiro" title="Contas e cartões">
        <Button onClick={() => setForm({ open: true, editing: null })}>+ Nova conta</Button>
      </PageHeader>

      {isLoading ? <Loading /> : !accounts.length ? (
        <Empty title="Nenhuma conta ainda">Cadastre seus cartões Nubank, Digio e a conta PagBank para começar.</Empty>
      ) : (
        <div className="stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {accounts.map((a) => (
            <Card key={a.id} className="relative overflow-hidden">
              <div aria-hidden className="absolute inset-x-0 top-0 h-1.5" style={{ background: a.color }} />
              <p className="text-xs font-semibold uppercase tracking-widest text-ink-faint">{a.institution ?? ACCOUNT_TYPE_LABEL[a.type]}</p>
              <p className="mt-1 font-display text-2xl font-semibold">{a.name}</p>
              <p className="text-sm text-ink-soft">{ACCOUNT_TYPE_LABEL[a.type]}</p>
              <div className="mt-5 flex items-end justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-widest text-ink-faint">{a.type === 'CREDIT_CARD' ? 'Movimentado' : 'Saldo lançado'}</p>
                  <Money cents={a.balanceCents} signed className="text-xl" />
                </div>
                {a.type === 'CREDIT_CARD' && (
                  <p className="num text-right text-xs text-ink-soft">fecha dia {a.closingDay}<br />vence dia {a.dueDay}</p>
                )}
              </div>
              <div className="mt-4 flex gap-1 border-t border-line pt-3">
                <Button variant="ghost" className="!px-2 !py-1" onClick={() => setForm({ open: true, editing: a })}>Editar</Button>
                <Button variant="danger" className="!px-2 !py-1" onClick={() => setDeleting(a)}>Excluir</Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <AccountForm open={form.open} editing={form.editing} onClose={() => setForm({ open: false, editing: null })} />

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Excluir conta">
        <p className="text-sm">
          Excluir <strong>{deleting?.name}</strong> apaga também <strong>todos os lançamentos</strong> e faturas dela. Isso não pode ser desfeito.
        </p>
        <ErrorBox error={del.error} />
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleting(null)}>Cancelar</Button>
          <Button className="!bg-expense" onClick={() => deleting && del.mutate(deleting.id)} disabled={del.isPending}>Excluir conta</Button>
        </div>
      </Modal>
    </>
  );
}
