// Calls to this app's own API (app/api/...), from the browser.
'use client';

export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string };

/** JSON request with a time limit. Network failures and time-outs come back as status 0. */
export async function api<T>(path: string, init: { method?: 'GET' | 'POST'; body?: unknown; timeoutMs?: number } = {}): Promise<ApiResult<T>> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), init.timeoutMs ?? 75_000);
  try {
    const res = await fetch(path, {
      method: init.method ?? (init.body === undefined ? 'GET' : 'POST'),
      headers: init.body === undefined ? undefined : { 'content-type': 'application/json' },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: ctrl.signal,
      cache: 'no-store',
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, status: res.status, error: typeof json?.error === 'string' ? json.error : res.statusText };
    return { ok: true, data: json as T };
  } catch {
    return { ok: false, status: 0, error: 'offline' };
  } finally {
    clearTimeout(timer);
  }
}
