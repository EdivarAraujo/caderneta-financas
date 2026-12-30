import { useState } from 'react';
import { Button, ErrorBox, Field, Input, Modal } from '@/components/ui';
import { useApplyRules, useCreateRule } from '@/hooks/useCategories';

export type RuleOffer = { pattern: string; categoryId: string; categoryName: string };

/** Sugere um texto para a regra a partir da descrição (primeira palavra significativa). */
export function suggestPattern(description: string) {
  const words = description
    .replace(/[*#\d\-/]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 2);
  return (words[0] ?? description).toUpperCase();
}

/** Depois de recategorizar um lançamento, oferece criar uma regra automática. */
export function RuleSuggestion({ offer, onClose }: { offer: RuleOffer; onClose: () => void }) {
  const [pattern, setPattern] = useState(offer.pattern);
  const create = useCreateRule();
  const apply = useApplyRules();

  const confirm = () =>
    create.mutate(
      { pattern, categoryId: offer.categoryId },
      { onSuccess: () => apply.mutate(undefined, { onSettled: onClose }) },
    );

  return (
    <Modal open onClose={onClose} title="Criar uma regra?">
      <p className="text-sm text-ink-soft">
        Da próxima vez, lançamentos cuja descrição contém o texto abaixo vão para <strong className="text-ink">{offer.categoryName}</strong>{' '}
        automaticamente.
      </p>
      <div className="mt-4">
        <Field label="Se a descrição contém">
          <Input className="num" value={pattern} onChange={(e) => setPattern(e.target.value)} />
        </Field>
      </div>
      <ErrorBox error={create.error} />
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Agora não
        </Button>
        <Button onClick={confirm} disabled={pattern.trim().length < 2 || create.isPending || apply.isPending}>
          Criar regra
        </Button>
      </div>
    </Modal>
  );
}
