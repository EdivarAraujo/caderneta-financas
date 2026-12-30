import { prisma } from './prisma';
import { HttpError } from './errors';

/** Garante que conta/categoria pertencem ao usuário antes de usá-las. */
export async function ownedAccount(userId: string, accountId: string) {
  const account = await prisma.account.findFirst({ where: { id: accountId, userId } });
  if (!account) throw new HttpError(404, 'Conta não encontrada');
  return account;
}

export async function ownedCategory(userId: string, categoryId: string | null | undefined) {
  if (!categoryId) return null;
  const category = await prisma.category.findFirst({ where: { id: categoryId, userId } });
  if (!category) throw new HttpError(404, 'Categoria não encontrada');
  return category;
}

export function cardInfo(account: { type: string; closingDay: number | null; dueDay: number | null }) {
  return account.type === 'CREDIT_CARD' && account.closingDay && account.dueDay
    ? { closingDay: account.closingDay, dueDay: account.dueDay }
    : null;
}
