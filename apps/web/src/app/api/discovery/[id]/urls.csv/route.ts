// GET /api/discovery/:id/urls.csv -> every URL row as CSV.
import { error } from '@/server/http';
import { SERVER } from '@/server/config';
import { csvOf, getCrawl } from '@/server/discovery';

export async function GET(_req: Request, ctx: RouteContext<'/api/discovery/[id]/urls.csv'>) {
  if (!SERVER.discoveryEnabled) return error('not found', 404);
  const crawl = getCrawl((await ctx.params).id);
  if (!crawl) return error('crawl not found (the server may have restarted)', 404);
  const { name, body } = csvOf(crawl);
  return new Response(body, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${name}"`, 'cache-control': 'no-store' } });
}
