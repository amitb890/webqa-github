// Helpers for the API route handlers: JSON answers, reading bodies safely, the visitor's address, rate limits.
import 'server-only';
import { z, firstError } from '@webqa/validation';
import { hit } from './rate-limit';
import { SERVER } from './config';

export const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  Response.json(data, { status, headers: { 'cache-control': 'no-store', ...headers } });

export const error = (message: string, status: number, headers: HeadersInit = {}) => json({ error: message }, status, headers);

/**
 * The visitor's IP. The app only listens on 127.0.0.1, behind our reverse proxy, which appends the address it saw
 * to X-Forwarded-For. So the LAST entry is the real one; earlier entries come from the visitor and can be faked.
 */
export function clientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')?.split(',').map((s) => s.trim()).filter(Boolean);
  return forwarded?.at(-1) || req.headers.get('x-real-ip') || 'local';
}

/** Answers 429 when the visitor sent too many requests to `bucket` this minute. */
export function rateLimited(req: Request, bucket: string, perMinute = SERVER.rateLimitPerMinute): Response | null {
  const wait = hit(`${bucket}:${clientIp(req)}`, perMinute);
  return wait ? error('Too many requests. Please wait a moment and try again.', 429, { 'retry-after': String(wait) }) : null;
}

const MAX_BODY = 256 * 1024;

/** Reads and checks a JSON body against a schema. Returns the data or a 400 answer. */
export async function readBody<S extends z.ZodType>(req: Request, schema: S): Promise<{ data: z.infer<S> } | { response: Response }> {
  const length = Number(req.headers.get('content-length') || 0);
  if (length > MAX_BODY) return { response: error('Request too large.', 413) };
  let body: unknown;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY) return { response: error('Request too large.', 413) };
    body = text ? JSON.parse(text) : {};
  } catch {
    return { response: error('Invalid JSON.', 400) };
  }
  const parsed = schema.safeParse(body);
  return parsed.success ? { data: parsed.data } : { response: error(firstError(parsed.error), 400) };
}
