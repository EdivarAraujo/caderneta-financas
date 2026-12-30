import { useState } from 'react';
import { Button, ErrorBox, Field, Input, Modal, Select } from '@/components/ui';
import { useSaveCategory } from '@/hooks/useCategories';
import { KIND_LABEL, type Category, type CategoryKind } from '@/types';

/** Criar (editing = {}) ou editar uma categoria. Monte com `key` para reiniciar o estado. */
export function CategoryModal({ editing, onClose }: { editing: Partial<Category>; onClose: () => void }) {
  const save = useSaveCategory(editing.id);
  const [name, setName] = useState(editing.name ?? '');
  const [kind, setKind] = useState<CategoryKind>(editing.kind ?? 'EXPENSE');
  const [color, setColor] = useState(editing.color ?? '#8a8172');

  return (
    <Modal open onClose={onClose} title={editing.id ? 'Editar categoria' : 'Nova categoria'}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({ name, kind, color }, { onSuccess: onClose });
        }}
        className="space-y-4"
      >
        <div className="grid grid-cols-[1fr_80px] gap-3">
          <Field label="Nome">
            <Input value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          </Field>
          <Field label="Cor">
            <Input type="color" className="h-[42px] p-1" value={color} onChange={(e) => setColor(e.target.value)} />
          </Field>
        </div>
        <Field label="Tipo" hint={kind === 'TRANSFER' ? 'Transferências (ex.: pagamento de fatura) não entram nos relatórios' : undefined}>
          <Select value={kind} onChange={(e) => setKind(e.target.value as CategoryKind)}>
            {Object.entries(KIND_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
        <ErrorBox error={save.error} />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={!name.trim() || save.isPending}>
            Salvar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
