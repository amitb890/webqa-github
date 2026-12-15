// POST /api/discovery/:id/stop -> the Stop button.
import { error, json } from '@/server/http';
import { SERVER } from '@/server/config';
import { getCrawl } from '@/server/discovery';

export async function POST(_req: Request, ctx: RouteContext<'/api/discovery/[id]/stop'>) {
  if (!SERVER.discoveryEnabled) return error('not found', 404);
  const crawl = getCrawl((await ctx.params).id);
  if (!crawl) return error('crawl not found (the server may have restarted)', 404);
  crawl.stop();
  return json({ status: crawl.status });
}
