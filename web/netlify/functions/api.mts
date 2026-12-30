/**
 * A API Express inteira rodando como Netlify Function (formato v2: Request → Response).
 * O formato v2 é necessário porque o Netlify Database injeta NETLIFY_DB_URL em `Netlify.env`.
 * A requisição é convertida para um evento estilo Lambda e passada ao Express via serverless-http.
 */
import type { Config, Context } from '@netlify/functions';
import serverless from 'serverless-http';

declare const Netlify: { env: { get(key: string): string | undefined } } | undefined;

type LambdaResult = {
  statusCode: number;
  headers?: Record<string, string | number | boolean>;
  multiValueHeaders?: Record<string, (string | number | boolean)[]>;
  body?: string;
  isBase64Encoded?: boolean;
};

type Handler = (event: unknown, context: unknown) => Promise<LambdaResult>;
let handler: Handler | null = null;

async function getHandler() {
  if (handler) return handler;
  // as variáveis precisam existir ANTES de carregar o app (env.ts valida na importação)
  const env = typeof Netlify !== 'undefined' ? Netlify.env : undefined;
  for (const key of ['NETLIFY_DB_URL', 'JWT_SECRET']) {
    const value = env?.get(key);
    if (value && !process.env[key]) process.env[key] = value;
  }
  const { createApp } = await import('../../../server/src/app');
  handler = serverless(createApp(), { binary: true }) as unknown as Handler;
  return handler;
}

/** Nomes (nunca valores) das variáveis de banco visíveis, para diagnóstico. */
function dbEnvNames(): string[] {
  const names = new Set(Object.keys(process.env).filter((k) => /DB|DATABASE/i.test(k)));
  const env = typeof Netlify !== 'undefined' ? (Netlify.env as { toObject?: () => Record<string, string> }) : undefined;
  for (const k of Object.keys(env?.toObject?.() ?? {})) if (/DB|DATABASE/i.test(k)) names.add(k);
  return [...names];
}

export default async (req: Request, context: Context) => {
  let h: Handler;
  try {
    h = await getHandler();
  } catch (err) {
    handler = null;
    console.error('Falha ao iniciar a API:', err);
    return Response.json(
      { error: 'A API não conseguiu iniciar (configuração do banco ou do JWT_SECRET).', variaveisDeBancoVisiveis: dbEnvNames() },
      { status: 500 },
    );
  }
  const url = new URL(req.url);
  const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : Buffer.from(await req.arrayBuffer());

  const multiQuery: Record<string, string[]> = {};
  url.searchParams.forEach((v, k) => (multiQuery[k] ??= []).push(v));
  const headers: Record<string, string> = {};
  req.headers.forEach((v, k) => (headers[k] = v));

  const event = {
    httpMethod: req.method,
    path: url.pathname,
    headers,
    multiValueHeaders: Object.fromEntries(Object.entries(headers).map(([k, v]) => [k, [v]])),
    queryStringParameters: Object.fromEntries(url.searchParams),
    multiValueQueryStringParameters: multiQuery,
    body: body?.length ? body.toString('base64') : null,
    isBase64Encoded: !!body?.length,
    requestContext: { identity: { sourceIp: context.ip } },
  };

  const result = await h(event, {});

  const out = new Headers();
  for (const [k, v] of Object.entries(result.headers ?? {})) out.set(k, String(v));
  for (const [k, values] of Object.entries(result.multiValueHeaders ?? {})) {
    out.delete(k);
    for (const v of values) out.append(k, String(v));
  }
  const payload = result.body ? (result.isBase64Encoded ? Buffer.from(result.body, 'base64') : result.body) : null;
  return new Response(result.statusCode === 204 ? null : payload, { status: result.statusCode, headers: out });
};

export const config: Config = { path: '/api/*' };
