import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Junta classes Tailwind resolvendo conflitos (ex.: "p-5" + "p-0" → "p-0"). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
