// Requests per visitor per minute (fixed one-minute windows, in this process's memory).
// TODO scale: with more than one app process, keep the counts in Redis so the limit is shared.
import 'server-only';

type Window = { start: number; count: number };
const g = globalThis as unknown as { __webqaRate?: Map<string, Window> };
const windows = (g.__webqaRate ??= new Map());

/** Counts one request for `key`. Returns the seconds to wait when over the limit, else 0. */
export function hit(key: string, perMinute: number, now = Date.now()): number {
  const w = windows.get(key);
  if (!w || now - w.start >= 60_000) {
    windows.set(key, { start: now, count: 1 });
    if (windows.size > 50_000) for (const [k, v] of windows) if (now - v.start >= 60_000) windows.delete(k);
    return 0;
  }
  w.count++;
  return w.count > perMinute ? Math.ceil((w.start + 60_000 - now) / 1000) : 0;
}
