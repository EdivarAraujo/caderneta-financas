import { Select } from '@/components/ui';
import { useCategories } from '@/hooks/useCategories';
import type { Category } from '@/types';

type CategorySelectProps = {
  value: string;
  onChange: (id: string) => void;
  /** texto da opção vazia */
  emptyLabel: string;
  /** opções extras antes das categorias (ex.: "Sem categoria") */
  extraOptions?: { value: string; label: string }[];
  filter?: (c: Category) => boolean;
  className?: string;
  'aria-label'?: string;
};

export function CategorySelect({ value, onChange, emptyLabel, extraOptions = [], filter, className, ...rest }: CategorySelectProps) {
  const { data: categories = [] } = useCategories();
  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)} className={className} aria-label={rest['aria-label'] ?? 'Categoria'}>
      <option value="">{emptyLabel}</option>
      {extraOptions.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
      {(filter ? categories.filter(filter) : categories).map((c) => (
        <option key={c.id} value={c.id}>
          {c.name}
        </option>
      ))}
    </Select>
  );
}
