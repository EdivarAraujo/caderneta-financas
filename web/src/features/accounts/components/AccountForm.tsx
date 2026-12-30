import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button, ErrorBox, Field, Input, Modal, Select } from '@/components/ui';
import { useSaveAccount } from '@/hooks/useAccounts';
import { cn } from '@/lib/cn';
import { ACCOUNT_TYPE_LABEL, type Account } from '@/types';
import { INSTITUTIONS } from '../constants';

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
    if (v.type !== 'CREDIT_CARD') return;
    if (!v.closingDay) ctx.addIssue({ code: 'custom', path: ['closingDay'], message: 'Obrigatório para cartão' });
    if (!v.dueDay) ctx.addIssue({ code: 'custom', path: ['dueDay'], message: 'Obrigatório para cartão' });
  });
type Values = z.infer<typeof schema>;

const toValues = (a: Account | null): Values =>
  a
    ? {
        name: a.name,
        type: a.type,
        institution: a.institution ?? '',
        color: a.color,
        closingDay: a.closingDay ? String(a.closingDay) : '',
        dueDay: a.dueDay ? String(a.dueDay) : '',
      }
    : { name: '', type: 'CREDIT_CARD', institution: 'Nubank', color: INSTITUTIONS.Nubank, closingDay: '', dueDay: '' };

export function AccountForm({ open, onClose, editing }: { open: boolean; onClose: () => void; editing: Account | null }) {
  const save = useSaveAccount(editing?.id);
  const { register, handleSubmit, reset, watch, setValue, formState } = useForm<Values>({ resolver: zodResolver(schema) });
  const { errors } = formState;

  useEffect(() => {
    if (open) {
      reset(toValues(editing));
      save.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing, reset]);

  const type = watch('type');
  const institution = watch('institution');

  const onSubmit = (v: Values) =>
    save.mutate(
      { ...v, institution: v.institution || null, closingDay: v.closingDay ? Number(v.closingDay) : null, dueDay: v.dueDay ? Number(v.dueDay) : null },
      { onSuccess: onClose },
    );

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Editar conta' : 'Nova conta ou cartão'}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Field label="Banco">
          <div className="flex flex-wrap gap-2">
            {Object.entries(INSTITUTIONS).map(([name, color]) => (
              <button
                type="button"
                key={name}
                onClick={() => {
                  setValue('institution', name === 'Outro' ? '' : name);
                  setValue('color', color);
                }}
                className={cn(
                  'flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm',
                  (institution || 'Outro') === name ? 'border-ink bg-ink text-paper' : 'border-line hover:border-ink',
                )}
              >
                <span className="size-2.5 rounded-full" style={{ background: color }} /> {name}
              </button>
            ))}
          </div>
        </Field>

        <Field label="Tipo">
          <Select {...register('type')}>
            {Object.entries(ACCOUNT_TYPE_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>

        <div className="grid grid-cols-[1fr_80px] gap-3">
          <Field label="Nome" error={errors.name?.message}>
            <Input placeholder="Ex.: Cartão Nubank" {...register('name')} />
          </Field>
          <Field label="Cor">
            <Input type="color" className="h-[42px] p-1" {...register('color')} />
          </Field>
        </div>

        {type === 'CREDIT_CARD' && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Dia do fechamento" error={errors.closingDay?.message} hint="Compras a partir deste dia vão para a próxima fatura">
              <Input className="num" inputMode="numeric" {...register('closingDay')} />
            </Field>
            <Field label="Dia do vencimento" error={errors.dueDay?.message}>
              <Input className="num" inputMode="numeric" {...register('dueDay')} />
            </Field>
          </div>
        )}

        <ErrorBox error={save.error} />
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={save.isPending}>
            Salvar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
