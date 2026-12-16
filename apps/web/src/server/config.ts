// Server settings from environment variables, with safe defaults. See .env.example.
import 'server-only';

const int = (name: string, fallback: number, min = 1) => {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n >= min ? Math.floor(n) : fallback;
};

export const SERVER = {
  /** Test runs one app process works on at the same time. */
  runnerConcurrency: int('WEBQA_RUNNER_CONCURRENCY', 8),
  /** Pages fetched at the same time by one process (preflights, tool runs and test runs together). */
  fetchConcurrency: int('WEBQA_FETCH_CONCURRENCY', 32),
  /** URLs of one tool-page request checked at the same time. */
  toolConcurrency: int('WEBQA_TOOL_CONCURRENCY', 5),
  /** Requests per visitor (IP) per minute on the endpoints that fetch other websites. */
  rateLimitPerMinute: int('WEBQA_RATE_LIMIT_PER_MINUTE', 30),
  /** Files (PDF, Excel, CSV) built at the same time by one process. The PDF takes a second or two of processor time. */
  exportConcurrency: int('WEBQA_EXPORT_CONCURRENCY', 2),
  /** Downloads per visitor (IP) per minute. */
  exportRateLimitPerMinute: int('WEBQA_EXPORT_RATE_LIMIT_PER_MINUTE', 20),
  /** Queued tests younger than this are picked up automatically (e.g. after a restart); older ones run when their report is opened. */
  autoResumeMs: int('WEBQA_AUTO_RESUME_MINUTES', 10) * 60_000,
  /** URL discovery is for local testing only (agreed 2026-11-19). */
  discoveryEnabled: process.env.NODE_ENV !== 'production' || process.env.WEBQA_ENABLE_DISCOVERY === '1',
  /** The admin section shows sample data and has no real login: off in production unless this is set. See proxy.ts. */
  adminEnabled: adminEnabled(),
};

/** proxy.ts has its own copy of this rule (it cannot import server-only modules); keep the two the same. */
export function adminEnabled() {
  return process.env.NODE_ENV !== 'production' || process.env.WEBQA_ENABLE_ADMIN === '1';
}
