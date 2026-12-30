import cookieParser from 'cookie-parser';
import express, { Router } from 'express';
import helmet from 'helmet';
import { HttpError } from './lib/errors';
import { requireAuth } from './middleware/auth';
import { errorHandler } from './middleware/error';
import { accountRoutes } from './modules/accounts/routes';
import { authRoutes } from './modules/auth/routes';
import { budgetRoutes } from './modules/budgets/routes';
import { categoryRoutes } from './modules/categories/routes';
import { importRoutes } from './modules/imports/routes';
import { invoiceRoutes } from './modules/invoices/routes';
import { reportRoutes } from './modules/reports/routes';
import { ruleRoutes } from './modules/rules/routes';
import { transactionRoutes } from './modules/transactions/routes';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // atrás do proxy do Netlify: IP real para o rate limit e cookies seguros
  app.use(helmet());
  app.use(express.json({ limit: '2mb' }));
  app.use(cookieParser());

  const api = Router();
  api.get('/health', (_req, res) => res.json({ ok: true }));
  api.use('/auth', authRoutes);

  // tudo abaixo exige login e é filtrado pelo usuário logado
  api.use(requireAuth);
  api.use('/accounts', accountRoutes);
  api.use('/categories', categoryRoutes);
  api.use('/rules', ruleRoutes);
  api.use('/transactions', transactionRoutes);
  api.use('/imports', importRoutes);
  api.use('/budgets', budgetRoutes);
  api.use('/invoices', invoiceRoutes);
  api.use('/reports', reportRoutes);
  api.use((_req, _res, next) => next(new HttpError(404, 'Rota não encontrada')));

  app.use('/api', api);
  app.use(errorHandler);
  return app;
}
