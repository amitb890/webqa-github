// One request for URL discovery, on top of the preflight's careful network code (checks/preflight/net.ts):
// private-address refusal on every connection, timeouts, size cap. Adds: keep-alive connections shared within
// one crawl, one retry, an invalid certificate fetched anyway (flagged). Redirects are NOT followed here.
// Spec: ./README.md, step 7.
import http from 'node:http';
import https from 'node:https';
import { requestOnce, NetError, type RawResponse } from '@webqa/checks/net';
import { DEFAULTS } from '@webqa/checks/preflight';

export type FetchSettings = {
  timeoutMs: number;
  connectTimeoutMs: number;
  maxBytes: number;
  userAgent: string;
  allowPrivate: boolean; // only for the automated tests (local server)
  retryDelayMs: number;
};

export const FETCH_DEFAULTS: FetchSettings = {
  timeoutMs: DEFAULTS.timeoutMs,
  connectTimeoutMs: DEFAULTS.connectTimeoutMs,
  maxBytes: DEFAULTS.maxBytes,
  userAgent: DEFAULTS.userAgent,
  allowPrivate: false,
  retryDelayMs: DEFAULTS.retryDelayMs,
};

export type Fetched = RawResponse & { timeMs: number; certInvalid: boolean; bodyRead: boolean };

const RETRY_CODES = new Set(['timeout', 'connection-reset', 'dns-failed']);
const RETRY_STATUS = new Set([502, 504]);

export const sleep = (ms: number, signal?: AbortSignal) => new Promise<void>((resolve) => {
  if (signal?.aborted || ms <= 0) return resolve();
  const t = setTimeout(done, ms);
  function done() { clearTimeout(t); signal?.removeEventListener('abort', done); resolve(); }
  signal?.addEventListener('abort', done, { once: true });
});

/** Keep-alive connections for one crawl. Call destroy() when the crawl ends. */
export function makeAgents(maxSockets: number) {
  const opts = { keepAlive: true, maxSockets, maxFreeSockets: maxSockets, scheduling: 'lifo' as const };
  return { http: new http.Agent(opts), https: new https.Agent(opts) };
}

export type Agents = ReturnType<typeof makeAgents>;

/**
 * GET one URL. `wantBody(status, headers)` decides whether to download the body (false = stop after the headers).
 * Throws NetError (e.g. 'cancelled' after Stop) when there is no answer, even after the one retry.
 */
export async function fetchOnce(
  url: URL,
  s: FetchSettings,
  agents: Agents,
  signal: AbortSignal,
  wantBody: (status: number, headers: Record<string, string>) => boolean,
  maxBytes = s.maxBytes,
): Promise<Fetched> {
  let insecure = false;
  let certInvalid = false;
  let bodyRead = true;
  for (let attempt = 0; ; attempt++) {
    const started = Date.now();
    try {
      const r = await requestOnce(url, {
        timeoutMs: s.timeoutMs, connectTimeoutMs: s.connectTimeoutMs, maxBytes, userAgent: s.userAgent,
        allowPrivate: s.allowPrivate, insecure, readBody: true, agents, signal,
        bodyIf: (status, headers) => (bodyRead = wantBody(status, headers)),
      });
      if (RETRY_STATUS.has(r.status) && attempt === 0) { await sleep(s.retryDelayMs, signal); continue; }
      return { ...r, timeMs: Date.now() - started, certInvalid, bodyRead };
    } catch (e) {
      const err = e as NetError;
      if (err.code === 'cert-invalid' && !insecure) { insecure = true; certInvalid = true; attempt--; continue; }
      if (RETRY_CODES.has(err.code) && attempt === 0 && !signal.aborted) { await sleep(s.retryDelayMs, signal); continue; }
      throw err;
    }
  }
}
