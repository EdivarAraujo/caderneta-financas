import 'dotenv/config';
import { z } from 'zod';

const DEV_DATABASE_URL = 'postgresql://financas:financas@localhost:5434/financas?schema=public';

// No Netlify (ou qualquer Lambda) é sempre produção, mesmo que NODE_ENV não venha definido.
const onNetlify = !!(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME);
if (onNetlify) process.env.NODE_ENV = 'production';
const isProd = process.env.NODE_ENV === 'production';

// Netlify Database expõe a conexão em NETLIFY_DB_URL
if (!process.env.DATABASE_URL && process.env.NETLIFY_DB_URL) process.env.DATABASE_URL = process.env.NETLIFY_DB_URL;

// Em desenvolvimento há padrões para rodar sem .env; em produção tudo é obrigatório.
if (!isProd) {
  process.env.DATABASE_URL ??= DEV_DATABASE_URL;
  process.env.JWT_SECRET ??= 'dev-secret-somente-para-desenvolvimento-local';
}

const schema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL (ou NETLIFY_DB_URL) não definida'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET precisa ter pelo menos 16 caracteres'),
  PORT: z.coerce.number().default(3333),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
});

export const env = schema.parse(process.env);
