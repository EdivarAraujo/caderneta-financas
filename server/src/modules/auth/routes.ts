import bcrypt from 'bcryptjs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../../env';
import { HttpError } from '../../lib/errors';
import { prisma } from '../../lib/prisma';
import { AUTH_COOKIE, requireAuth, setAuthCookie, signToken } from '../../middleware/auth';
import { createDefaults } from './defaults';

export const authRoutes = Router();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.NODE_ENV === 'test' ? 1000 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas tentativas. Tente de novo em alguns minutos.' },
});

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome').max(80),
  email: z.string().trim().toLowerCase().email('E-mail inválido'),
  password: z.string().min(8, 'A senha precisa ter pelo menos 8 caracteres').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('E-mail inválido'),
  password: z.string().min(1, 'Informe a senha'),
});

const publicUser = (u: { id: string; name: string; email: string }) => ({ id: u.id, name: u.name, email: u.email });

authRoutes.post('/register', limiter, async (req, res) => {
  const data = registerSchema.parse(req.body);
  const exists = await prisma.user.findUnique({ where: { email: data.email } });
  if (exists) throw new HttpError(409, 'Já existe uma conta com este e-mail');

  const passwordHash = await bcrypt.hash(data.password, 12);
  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({ data: { name: data.name, email: data.email, passwordHash } });
    await createDefaults(tx, created.id);
    return created;
  });

  setAuthCookie(res, signToken(user.id));
  res.status(201).json(publicUser(user));
});

authRoutes.post('/login', limiter, async (req, res) => {
  const data = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: data.email } });
  const ok = user && (await bcrypt.compare(data.password, user.passwordHash));
  if (!user || !ok) throw new HttpError(401, 'E-mail ou senha incorretos');

  setAuthCookie(res, signToken(user.id));
  res.json(publicUser(user));
});

authRoutes.post('/logout', (_req, res) => {
  res.clearCookie(AUTH_COOKIE, { path: '/' });
  res.status(204).end();
});

authRoutes.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) throw new HttpError(401, 'Usuário não encontrado');
  res.json(publicUser(user));
});
