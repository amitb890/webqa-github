// POST /api/preflight {url}: can this URL be tested? (404, server errors, not a web page, login, blocked...)
// The page's HTML stays on the server. Kept from the version 2 API (Code/Backend/api) for tools and testing.
import { checkTestable } from '@webqa/checks/preflight';
import { preflightRequest } from '@webqa/validation';
import { json, rateLimited, readBody } from '@/server/http';
import { fetchLimit } from '@/server/runner';

export async function POST(req: Request) {
  const limited = rateLimited(req, 'fetch');
  if (limited) return limited;
  const body = await readBody(req, preflightRequest);
  if ('response' in body) return body.response;
  const r = await fetchLimit(() => checkTestable(body.data.url));
  if (r.testable) {
    return json({
      testable: true, message: null, reason: null,
      warnings: r.warnings.map((w) => ({ code: w.code, message: w.message })),
      requestedUrl: r.page.requestedUrl, finalUrl: r.page.finalUrl, status: r.page.status, redirects: r.page.redirects.length,
    });
  }
  return json({
    testable: false, message: r.message, reason: r.reason, warnings: [],
    requestedUrl: r.requestedUrl, finalUrl: r.finalUrl ?? null, status: r.status ?? null, redirects: r.redirects.length,
  });
}
