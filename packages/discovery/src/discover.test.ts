// Automated tests for URL discovery. Run from Code/Backend/discovery:  npm test
// Every site is a small local server (127.0.0.1), so no real website is contacted.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import zlib from 'node:zlib';
import type { AddressInfo } from 'node:net';
import { startDiscovery, rowsToCsv, type UrlRow } from './discover.ts';
import { cleanUrl, inScope, siteOf, hasSkippedExtension } from './urls.ts';
import { parseRobots, isAllowed } from './robots.ts';
import { parseSitemap } from './sitemaps.ts';
import { extractLinks } from './links.ts';

const page = (title: string, body = '') =>
  `<!doctype html><html><head><title>${title}</title><meta charset="utf-8"></head><body><h1>${title}</h1><p>${'Real content on this page. '.repeat(20)}</p>${body}</body></html>`;
const a = (...hrefs: string[]) => hrefs.map((h) => `<a href="${h}">link</a>`).join(' ');

type Route = (req: http.IncomingMessage, res: http.ServerResponse) => void;
const html = (body: string, status = 200): Route => (_q, r) => { r.writeHead(status, { 'content-type': 'text/html; charset=utf-8' }); r.end(body); };
const text = (body: string | Buffer, type = 'text/plain', status = 200): Route => (_q, r) => { r.writeHead(status, { 'content-type': type }); r.end(body); };
const redirect = (to: string, status = 301): Route => (_q, r) => { r.writeHead(status, { location: to }); r.end(); };

const servers: http.Server[] = [];
after(() => { for (const s of servers) { s.closeAllConnections(); s.close(); } });

/** Starts a local site. `routes` is keyed by path + query. Returns the base address and the request log. */
async function site(routes: Record<string, Route>) {
  const log: string[] = [];
  const server = http.createServer((req, res) => {
    log.push(req.url ?? '');
    const route = routes[req.url ?? ''] ?? routes[(req.url ?? '').split('?')[0] + '?*'];
    if (route) return route(req, res);
    res.writeHead(404, { 'content-type': 'text/html' });
    res.end(page('Not found'));
  });
  servers.push(server);
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  return { base: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, log };
}

const FAST = { allowPrivate: true, retryDelayMs: 10, timeoutMs: 3000, connectTimeoutMs: 2000 };
const byUrl = (rows: UrlRow[], base: string) => Object.fromEntries(rows.map((r) => [r.url.replace(base, ''), r]));

// ---------- the full crawl ----------

test('sitemaps + links: every page found once, with source, depth, status and found-on', async () => {
  let busyHits = 0;
  const pagesSitemap = `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
    <url><loc>BASE/about</loc><image:image><image:loc>BASE/img/photo.jpg</image:loc></image:image></url>
    <url><loc><![CDATA[BASE/orphan]]></loc></url>
    <url><loc>BASE/guide.pdf</loc></url>
    <url><loc>https://other.example/elsewhere</loc></url>
  </urlset>`;
  const s = await site({});
  const B = s.base;
  const routesFor: Record<string, Route> = {
    '/robots.txt': text(`User-agent: *\nDisallow: /private/\nAllow: /private/ok\nDisallow: /*.php$\n\nUser-agent: OtherBot\nDisallow: /\n\nSitemap: ${B}/sitemap_index.xml\n`),
    '/sitemap_index.xml': text(`<?xml version="1.0"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${B}/sitemap-pages.xml.gz</loc></sitemap><sitemap><loc>${B}/sitemap-extra.txt</loc></sitemap><sitemap><loc>${B}/sitemap_index.xml</loc></sitemap></sitemapindex>`, 'application/xml'),
    '/sitemap-pages.xml.gz': text(zlib.gzipSync(pagesSitemap.replaceAll('BASE', B)), 'application/gzip'),
    '/sitemap-extra.txt': text(`${B}/new\n${B}/team\n`),
    '/': html(page('Home', a('/about', '/about#team', '/products?utm_source=mail&id=7', '/style.css', '/file', '/old', '/private/secret', '/private/ok', '/info.php', 'https://other.example/x', 'mailto:hi@example.com', '/busy') +
      '<!-- <a href="/commented">x</a> --><script>document.write("<a href=\'/inscript\'>x</a>")</script><link rel="canonical" href="/">')),
    '/about': html(page('About', a('/team', '/a', '/a/', '/missing'))),
    '/products?id=7': html(page('Products', '<base href="/shop/">' + a('item'))),
    '/shop/item': html(page('Item')),
    '/old': redirect('/new'),
    '/new': html(page('New')),
    '/team': html(page('Team', '<meta http-equiv="refresh" content="5; url=/refreshed">')),
    '/refreshed': html(page('Refreshed')),
    '/a': html(page('A')),
    '/a/': html(page('A slash')),
    '/private/ok': html(page('Allowed private')),
    '/orphan': html(page('Orphan', a('/orphan-child'))),
    '/orphan-child': html(page('Orphan child')),
    '/file': text('%PDF-1.4 binary', 'application/pdf'),
    '/busy': (_q, r) => { busyHits++; if (busyHits === 1) { r.writeHead(429, { 'retry-after': '1' }); r.end(); } else html(page('Busy'))(_q, r); },
  };
  // Swap in the real routes (the base address was needed to write them).
  const server = servers.at(-1)!;
  server.removeAllListeners('request');
  server.on('request', (req, res) => {
    s.log.push(req.url ?? '');
    const route = routesFor[req.url ?? ''];
    if (route) return route(req, res);
    res.writeHead(404, { 'content-type': 'text/html' });
    res.end(page('Not found'));
  });

  const crawl = startDiscovery(B, { speed: 4, fetch: FAST });
  await crawl.done;
  const snap = crawl.snapshot(0);
  assert.equal(snap.status, 'done', snap.message ?? '');
  const rows = byUrl(snap.rows, B);

  assert.deepEqual(Object.keys(rows).sort(), [
    '/', '/a', '/a/', '/about', '/busy', '/missing', '/new', '/old', '/orphan', '/orphan-child', '/private/ok',
    '/private/secret', '/info.php', '/products?id=7', '/refreshed', '/shop/item', '/team',
  ].sort());

  // Sources
  assert.equal(rows['/about'].source, 'both');
  assert.equal(rows['/orphan'].source, 'sitemap');
  assert.equal(rows['/shop/item'].source, 'link');
  assert.equal(rows['/new'].source, 'both');
  // Depth = clicks from the home page; a redirect target has the depth of the redirect; orphans have none.
  assert.equal(rows['/'].depth, 0);
  assert.equal(rows['/about'].depth, 1);
  assert.equal(rows['/team'].depth, 2);
  assert.equal(rows['/refreshed'].depth, 3);
  assert.equal(rows['/new'].depth, 1);
  assert.equal(rows['/orphan'].depth, null);
  assert.equal(rows['/orphan-child'].depth, null);
  // Found on
  assert.equal(rows['/team'].foundOn, B + '/about');
  assert.equal(rows['/orphan'].foundOn, B + '/sitemap-pages.xml.gz');
  assert.equal(rows['/new'].foundOn, B + '/old');
  // Results
  assert.equal(rows['/'].result, 'page');
  assert.equal(rows['/'].canonical, B + '/');
  assert.equal(rows['/old'].result, 'redirect');
  assert.equal(rows['/old'].redirectTo, B + '/new');
  assert.equal(rows['/missing'].status, 404);
  assert.equal(rows['/missing'].result, 'error');
  assert.equal(rows['/private/secret'].result, 'blocked');
  assert.equal(rows['/info.php'].result, 'blocked');
  assert.equal(rows['/busy'].status, 200);
  assert.ok(snap.notes.some((n) => /slow down/.test(n)));

  // Never requested: blocked by robots.txt, files by extension, links in comments and scripts, other sites.
  for (const p of ['/private/secret', '/info.php', '/style.css', '/guide.pdf', '/img/photo.jpg', '/commented', '/inscript']) {
    assert.ok(!s.log.includes(p), `${p} should not be requested`);
  }
  // Fetched once each (the home page comes from the preflight; /busy twice because of the 429).
  const counts = s.log.reduce<Record<string, number>>((m, u) => ((m[u] = (m[u] ?? 0) + 1), m), {});
  for (const [u, n] of Object.entries(counts)) if (u !== '/busy') assert.equal(n, 1, `${u} requested ${n} times`);
  // Files: style.css + guide.pdf skipped by extension; /file is a PDF found after the headers.
  assert.equal(snap.counts.filesSkipped, 3);
  assert.ok(snap.counts.outOfScope >= 2);
  assert.equal(snap.sitemaps.length, 3);
  assert.equal(snap.sitemaps.find((m) => m.url.endsWith('.gz'))!.urls, 3); // about, orphan, guide.pdf (other.example is not on the site)
  assert.match(snap.robots, /robots.txt read/);
  // CSV
  const csv = rowsToCsv(snap.rows);
  assert.ok(csv.startsWith('﻿URL,Source,Result'));
  assert.equal(csv.trim().split('\r\n').length, snap.rows.length + 1);
});

test('no robots.txt and no sitemap: the link crawl alone finds every page', async () => {
  const s = await site({
    '/': html(page('Home', a('/one'))),
    '/one': html(page('One', a('/two'))),
    '/two': html(page('Two', a('/'))),
  });
  const crawl = startDiscovery(s.base, { fetch: FAST });
  await crawl.done;
  const snap = crawl.snapshot(0);
  assert.equal(snap.status, 'done');
  assert.deepEqual(snap.rows.map((r) => r.url.replace(s.base, '')).sort(), ['/', '/one', '/two']);
  assert.match(snap.robots, /No robots.txt found \(status 404\)/);
  assert.equal(snap.sitemaps.length, 0);
  for (const p of ['/sitemap.xml', '/sitemap_index.xml', '/sitemap-index.xml', '/sitemap1.xml']) assert.ok(s.log.includes(p));
});

test('robots.txt answering 500: the crawl carries on with no rules', async () => {
  const s = await site({
    '/robots.txt': text('oops', 'text/plain', 500),
    '/': html(page('Home', a('/private/page'))),
    '/private/page': html(page('Private page')),
  });
  const crawl = startDiscovery(s.base, { fetch: FAST });
  await crawl.done;
  const snap = crawl.snapshot(0);
  assert.equal(snap.status, 'done');
  assert.match(snap.robots, /could not be read \(status 500\)\. The crawl carries on/);
  assert.equal(snap.rows.length, 2);
});

test('Crawl-delay: one request at a time', async () => {
  const s = await site({
    '/robots.txt': text('User-agent: *\nCrawl-delay: 0.05\n'),
    '/': html(page('Home', a('/x', '/y'))),
    '/x': html(page('X')),
    '/y': html(page('Y')),
  });
  const crawl = startDiscovery(s.base, { speed: 20, fetch: FAST });
  await crawl.done;
  const snap = crawl.snapshot(0);
  assert.equal(snap.speed, 1);
  assert.ok(snap.notes.some((n) => /Crawl-delay/.test(n)));
  assert.equal(snap.rows.length, 3);
});

test('Stop ends an endless crawl and keeps what was found', async () => {
  const s = await site({
    '/': html(page('Home', a('/list?page=1'))),
    '/list?*': (q, r) => {
      const n = Number(new URL(q.url!, 'http://x').searchParams.get('page'));
      html(page(`Page ${n}`, a(`/list?page=${n + 1}`)))(q, r);
    },
  });
  const crawl = startDiscovery(s.base, { fetch: FAST });
  while (crawl.rows.length < 30) await new Promise((r) => setTimeout(r, 20));
  crawl.stop();
  await crawl.done;
  const snap = crawl.snapshot(0);
  assert.equal(snap.status, 'stopped');
  assert.ok(snap.rows.length >= 30);
  assert.ok(snap.endedAt);
  await new Promise((r) => setTimeout(r, 30)); // a request already on the wire may still reach the server
  const after = s.log.length;
  await new Promise((r) => setTimeout(r, 150));
  assert.equal(s.log.length, after, 'no requests after Stop');
});

test('a home page drawn by JavaScript is flagged', async () => {
  const s = await site({ '/': html('<!doctype html><html><head><title>App</title><script src="/app.js"></script></head><body><div id="root"></div></body></html>') });
  const crawl = startDiscovery(s.base, { fetch: FAST });
  await crawl.done;
  const snap = crawl.snapshot(0);
  assert.deepEqual(snap.rows[0].flags, ['may-need-js']);
  assert.ok(snap.notes.some((n) => /JavaScript/.test(n)));
});

test('a start address on a private network is refused', async () => {
  const s = await site({ '/': html(page('Home')) });
  const crawl = startDiscovery(s.base, { fetch: { retryDelayMs: 10 } });
  await crawl.done;
  const snap = crawl.snapshot(0);
  assert.equal(snap.status, 'failed');
  assert.match(snap.message ?? '', /private or internal network/);
  assert.equal(s.log.length, 0);
});

test('the snapshot returns only rows from "since" onwards', async () => {
  const s = await site({ '/': html(page('Home', a('/one', '/two'))), '/one': html(page('One')), '/two': html(page('Two')) });
  const crawl = startDiscovery(s.base, { fetch: FAST });
  await crawl.done;
  const snap = crawl.snapshot(2);
  assert.equal(snap.rowsTotal, 3);
  assert.equal(snap.rows.length, 1);
  assert.equal(snap.rows[0].n, 2);
});

// ---------- the parts ----------

test('address clean-up', () => {
  const c = (h: string, b?: string) => cleanUrl(h, b)?.href ?? null;
  assert.equal(c('HTTPS://Example.COM:443/Path/?utm_source=x&b=2&gclid=1#top'), 'https://example.com/Path/?b=2');
  assert.equal(c('http://example.com:80/a?'), 'http://example.com/a');
  assert.equal(c('/x;jsessionid=ABC?PHPSESSID=1', 'https://example.com/'), 'https://example.com/x');
  assert.equal(c('page?q=a%20b&z=1', 'https://example.com/dir/'), 'https://example.com/dir/page?q=a%20b&z=1');
  assert.equal(c('/a/'), null);
  assert.equal(c('ftp://example.com/'), null);
  assert.equal(c('https://user:pw@example.com/'), null);
  assert.notEqual(c('https://example.com/a'), c('https://example.com/a/'));
});

test('same site: www counts, subdomains and other sites do not', () => {
  const site = siteOf('www.Example.com');
  assert.equal(site, 'example.com');
  assert.ok(inScope(new URL('https://example.com/x'), site));
  assert.ok(inScope(new URL('http://www.example.com/x'), site));
  assert.ok(!inScope(new URL('https://blog.example.com/x'), site));
  assert.ok(!inScope(new URL('https://example.co/x'), site));
  assert.ok(!inScope(new URL('https://notexample.com/x'), site));
});

test('file extensions', () => {
  for (const p of ['/a.css', '/b.JPG', '/c.pdf', '/d.woff2', '/x/y.xml']) assert.ok(hasSkippedExtension(new URL('https://e.com' + p)), p);
  for (const p of ['/', '/about', '/page.html', '/index.php', '/v1.2/', '/a.aspx', '/blog/post-1.0']) assert.ok(!hasSkippedExtension(new URL('https://e.com' + p)), p);
});

test('robots.txt rules', () => {
  const r = parseRobots('User-agent: Googlebot\nDisallow: /\n\nUser-agent: *\nDisallow: /admin\nAllow: /admin/public\nDisallow: /*?sort=\nDisallow: /*.php$\nDisallow:\nSitemap: https://e.com/s.xml\nCrawl-delay: 2');
  const ok = (p: string) => isAllowed(r, new URL('https://e.com' + p));
  assert.ok(ok('/'));
  assert.ok(!ok('/admin'));
  assert.ok(!ok('/admin/users'));
  assert.ok(ok('/admin/public/page'));
  assert.ok(!ok('/shop?sort=price'));
  assert.ok(!ok('/x.php'));
  assert.ok(ok('/x.php?id=1'));
  assert.ok(ok('/robots.txt'));
  assert.deepEqual(r.sitemaps, ['https://e.com/s.xml']);
  assert.equal(r.crawlDelay, 2);
  const own = parseRobots('User-agent: *\nDisallow: /\n\nUser-agent: WebQA\nAllow: /\n');
  assert.ok(isAllowed(own, new URL('https://e.com/page')), 'our own group wins over *');
});

test('sitemap reading', () => {
  const idx = parseSitemap('<sitemapindex><sitemap><loc>https://e.com/a.xml</loc></sitemap><!-- <sitemap><loc>https://e.com/old.xml</loc></sitemap> --></sitemapindex>');
  assert.deepEqual(idx, { kind: 'index', locs: ['https://e.com/a.xml'] });
  const set = parseSitemap('<urlset><url><loc> https://e.com/?a=1&amp;b=2 </loc><image:image><image:loc>https://e.com/i.jpg</image:loc></image:image></url><url><loc><![CDATA[https://e.com/c]]></loc></url></urlset>');
  assert.deepEqual(set, { kind: 'urlset', locs: ['https://e.com/?a=1&b=2', 'https://e.com/c'] });
  assert.deepEqual(parseSitemap('https://e.com/1\nhttps://e.com/2\n'), { kind: 'text', locs: ['https://e.com/1', 'https://e.com/2'] });
  assert.equal(parseSitemap('<html><body>Not found</body></html>').kind, 'unknown');
});

test('links in a page', () => {
  const l = extractLinks(`<html><head><base href="/b/"><link rel="canonical" href="/c"><link rel="stylesheet" href="/s.css">
    <link rel="alternate" hreflang="de" href="/de/"><link rel="alternate" type="application/rss+xml" href="/feed">
    <link rel="next" href="?page=2"><meta http-equiv="Refresh" content="0;URL='/moved'"></head>
    <body><a href="/x?a=1&amp;b=2">x</a><a href='#top'>top</a><a href="mailto:a@b.c">m</a><a href="javascript:void(0)">j</a>
    <a name="anchor">no href</a><area href="/map"><A HREF=/upper>u</A><!-- <a href="/hidden"> --><template><a href="/tpl"></a></template>
    <script>var s = '<a href="/js">';</script></body></html>`);
  assert.equal(l.base, '/b/');
  assert.equal(l.canonical, '/c');
  assert.deepEqual(l.links, ['/c', '/de/', '?page=2', '/moved', '/x?a=1&b=2', '/map', '/upper']);
  assert.equal(l.appShell, false);
});
