export interface RuleLike {
  pattern: string;
  categoryId: string;
  priority: number;
}

export function normalizeText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Ordena por prioridade (maior primeiro) e depois pelo padrão mais específico (mais longo). */
export function sortRules<T extends RuleLike>(rules: T[]): T[] {
  return [...rules].sort((a, b) => b.priority - a.priority || b.pattern.length - a.pattern.length);
}

export function categorize(description: string, rules: RuleLike[]): string | null {
  const text = normalizeText(description);
  for (const rule of sortRules(rules)) {
    const p = normalizeText(rule.pattern);
    if (p && text.includes(p)) return rule.categoryId;
  }
  return null;
}
