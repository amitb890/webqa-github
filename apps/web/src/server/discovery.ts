// URL discovery crawls (packages/discovery), kept in memory while the server runs. Local testing only: the page and
// the API answer 404 unless SERVER.discoveryEnabled. TODO: store crawls in the database and run them on workers
// before discovery becomes a public tool.
import 'server-only';
import { rowsToCsv, startDiscovery } from '@webqa/discovery';

type Crawl = ReturnType<typeof startDiscovery>;
const KEEP = 20; // crawls kept; the oldest finished ones are dropped first
const g = globalThis as unknown as { __webqaCrawls?: Map<string, Crawl> };
const crawls = (g.__webqaCrawls ??= new Map());

export function start(url: string, speed: number): Crawl {
  const crawl = startDiscovery(url, { speed });
  crawls.set(crawl.id, crawl);
  for (const [id, c] of crawls) {
    if (crawls.size <= KEEP) break;
    if (c.status !== 'running') crawls.delete(id);
  }
  console.log(`${new Date().toISOString()} discovery ${crawl.id} START speed ${crawl.speed} ${url.slice(0, 200)}`);
  crawl.done.then(() => {
    const s = crawl.snapshot(crawl.rows.length);
    console.log(`${new Date().toISOString()} discovery ${crawl.id} ${s.status.toUpperCase()} ${s.counts.found} URLs, ${s.counts.fetched} requests in ${Math.round(s.elapsedMs / 1000)} s`);
  });
  return crawl;
}

export const getCrawl = (id: string) => crawls.get(id);

export function csvOf(crawl: Crawl) {
  const name = `urls-${(crawl.site || 'site').replace(/[^a-z0-9.-]/gi, '_')}-${new Date(crawl.startedAt).toISOString().slice(0, 10)}.csv`;
  return { name, body: rowsToCsv(crawl.rows) };
}
