// GET /api/discovery/:id?since=N -> status, counters, speed, sitemaps, URL rows from row N on.
import { error, json } from '@/server/http';
import { SERVER } from '@/server/config';
import { getCrawl } from '@/server/discovery';

export async function GET(req: Request, ctx: RouteContext<'/api/discovery/[id]'>) {
  if (!SERVER.discoveryEnabled) return error('not found', 404);
  const crawl = getCrawl((await ctx.params).id);
  if (!crawl) return error('crawl not found (the server may have restarted)', 404);
  const since = Math.max(0, Number(new URL(req.url).searchParams.get('since')) || 0);
  return json(crawl.snapshot(since));
}
