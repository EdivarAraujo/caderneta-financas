export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public issues: { path: string; message: string }[] = [],
  ) {
    super(message);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const isForm = body instanceof FormData;
  const res = await fetch(`/api${path}`, {
    method,
    credentials: 'same-origin',
    headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  });
  if (res.status === 204) return undefined as T;
  // se o servidor devolver HTML (rota errada, proxy, página de login), não trate como dado
  if (!res.headers.get('content-type')?.includes('application/json')) {
    throw new ApiError(res.status >= 400 ? res.status : 502, 'A API não respondeu corretamente. Tente recarregar a página.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const issues = data.issues ?? [];
    const msg = issues.length ? `${data.error}: ${issues.map((i: { message: string }) => i.message).join('; ')}` : data.error;
    throw new ApiError(res.status, msg ?? 'Erro inesperado', issues);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  del: <T = void>(path: string) => request<T>('DELETE', path),
};

export function qs(params: Record<string, string | number | undefined | null>) {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') s.set(k, String(v));
  const str = s.toString();
  return str ? `?${str}` : '';
}
