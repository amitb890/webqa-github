// URL discovery: find every HTML page on a website. Spec: ./README.md. Agreed with Amit 2026-11-19.
//
//   const crawl = startDiscovery('example.com', { speed: 5 });
//   crawl.snapshot(0)      // status, counters, speed, sitemaps and the URL rows (from row 0)
//   crawl.stop()           // the Stop button: keeps what was found so far
//   await crawl.done
//
// Order: preflight on the root URL → robots.txt → every sitemap → breadth-first link crawl from the home page →
// pages only found in sitemaps (orphans) last. Every URL is fetched once; redirects are recorded and their
// target is queued like any other link.
import { checkTestable } from '@webqa/checks/preflight';
import { htmlKind, decodeHtml } from '@webqa/checks/detect';
import type { NetError } from '@webqa/checks/net';
import { cleanUrl, siteOf, inScope, hasSkippedExtension, maybeHtmlType } from './urls.ts';
import { parseRobots, isAllowed, NO_RULES, type Robots } from './robots.ts';
import { parseSitemap, maybeGunzip, COMMON_SITEMAPS, MAX_SITEMAP_BYTES } from './sitemaps.ts';
import { extractLinks } from './links.ts';
import { fetchOnce, makeAgents, sleep, FETCH_DEFAULTS, type FetchSettings, type Fetched, type Agents } from './fetch.ts';

export type Source = 'sitemap' | 'link' | 'both';
export type ResultKind = 'page' | 'redirect' | 'error' | 'blocked';

export type UrlRow = {
  n: number; // row number, in the order rows were added
  url: string;
  source: Source;
  result: ResultKind;
  status: number | null; // HTTP status; null when there was no answer or the URL was not fetched
  error: string | null; // e.g. 'timeout', 'blocked-robots', 'redirect-without-location'
  redirectTo: string | null;
  depth: number | null; // clicks from the home page; null = not reachable from the home page
  foundOn: string | null; // first page that linked to it, or the sitemap it came from
  canonical: string | null;
  timeMs: number | null;
  flags: string[]; // 'ssl-invalid', 'may-need-js'
};

export type SitemapInfo = {
  url: string;
  status: number | null;
  kind: 'index' | 'urlset' | 'text' | 'unknown' | null;
  urls: number; // URLs on the site taken from this file (index: child sitemaps listed)
  error: string | null;
  from: string; // 'robots.txt', 'guess' or the index file it was listed in
};

export type CrawlStatus = 'running' | 'stopped' | 'done' | 'failed';

export type DiscoveryOptions = { speed?: number; fetch?: Partial<FetchSettings> };

type Entry = {
  url: URL;
  key: string;
  inSitemap: boolean;
  linked: boolean;
  depth: number | null;
  foundOn: string | null;
  foundOnPage: boolean;
  state: 'waiting' | 'queued' | 'fetching' | 'done';
  retried: boolean;
  row: UrlRow | null;
};

export const MIN_SPEED = 1;
export const MAX_SPEED = 50;
const MAX_HOPS = 5; // robots.txt and sitemap redirects
const REDIRECT = new Set([301, 302, 303, 307, 308]);

let nextId = 1;

/** "Retry-After" in seconds or as a date; 30 s when missing; at most 5 minutes. */
function retryAfterMs(value: string | undefined): number {
  if (!value) return 30_000;
  const s = Number(value);
  const ms = Number.isFinite(s) ? s * 1000 : Date.parse(value) - Date.now();
  return Math.min(Math.max(ms || 30_000, 1_000), 300_000);
}

export class Crawl {
  readonly id: string;
  readonly root: string;
  site = '';
  home = '';
  status: CrawlStatus = 'running';
  message: string | null = null;
  notes: string[] = [];
  speed: number;
  readonly startedAt = Date.now();
  endedAt: number | null = null;
  phase: 'start' | 'robots' | 'sitemaps' | 'links' | 'sitemap-only' | 'finished' = 'start';
  readonly rows: UrlRow[] = [];
  readonly sitemaps: SitemapInfo[] = [];
  robotsNote = '';
  readonly counts = { fetched: 0, pages: 0, redirects: 0, errors: 0, blocked: 0, filesSkipped: 0, fromSitemaps: 0, fromLinks: 0 };
  readonly done: Promise<void>;

  private s: FetchSettings;
  private agents: Agents;
  private controller = new AbortController();
  private robots: Robots = NO_RULES;
  private crawlDelayMs = 0;
  private entries = new Map<string, Entry>();
  private queue: Entry[] = [];
  private qHead = 0;
  private orphans: Entry[] = [];
  private oHead = 0;
  private waiting = 0; // entries in 'waiting' (sitemap-only, not yet queued)
  private inFlight = 0;
  private pausedUntil = 0;
  private wakers: (() => void)[] = [];
  private finishedTimes: number[] = [];
  private ftHead = 0;
  private totalTimeMs = 0;
  private outOfScope = new Set<string>();

  constructor(root: string, o: DiscoveryOptions = {}) {
    this.id = `d${Date.now().toString(36)}${(nextId++).toString(36)}`;
    this.root = root;
    this.speed = Math.min(MAX_SPEED, Math.max(MIN_SPEED, Math.round(o.speed ?? 5)));
    this.s = { ...FETCH_DEFAULTS, ...o.fetch };
    this.agents = makeAgents(MAX_SPEED);
    this.done = this.run().catch((e) => {
      console.error(e);
      if (this.status === 'running') { this.status = 'failed'; this.message = 'The crawl stopped because of an internal error.'; }
    }).finally(() => {
      this.endedAt = Date.now();
      this.phase = 'finished';
      this.agents.http.destroy();
      this.agents.https.destroy();
    });
  }

  /** The Stop button. Requests in progress are cancelled; everything found so far is kept. */
  stop() {
    if (this.status !== 'running') return;
    this.status = 'stopped';
    this.controller.abort();
    this.wake();
  }

  private get stopping() { return this.status !== 'running'; }
  private get signal() { return this.controller.signal; }

  // ---------- the crawl ----------

  private async run() {
    // 1. Start: the preflight decides whether the home page can be fetched at all.
    const pre = await checkTestable(this.root, {
      allowPrivate: this.s.allowPrivate, timeoutMs: this.s.timeoutMs, connectTimeoutMs: this.s.connectTimeoutMs,
      userAgent: this.s.userAgent, retryDelayMs: this.s.retryDelayMs,
    });
    if (this.stopping) return;
    if (!pre.testable) { this.status = 'failed'; this.message = pre.message; return; }
    const page = pre.page;
    const home = cleanUrl(page.finalUrl)!;
    this.home = home.href;
    this.site = siteOf(home.hostname);
    if (page.redirects.length) this.notes.push(`${page.requestedUrl} redirects to ${home.href}. The crawl starts there.`);

    // 2. robots.txt
    this.phase = 'robots';
    await this.readRobots(home.origin);
    if (this.stopping) return;

    // 3. Sitemaps, all of them, before the link crawl.
    this.phase = 'sitemaps';
    await this.readSitemaps(home.origin);
    if (this.stopping) return;

    // 4. The home page (already fetched by the preflight, so it is not fetched again), then the link crawl.
    this.phase = 'links';
    const homeEntry = this.discover(home, { depth: 0, from: null });
    if (homeEntry && homeEntry.state === 'queued') {
      // Take it back out of the queue: we already have the page.
      this.qHead = this.queue.length;
      homeEntry.state = 'done';
      this.counts.fetched++;
      this.recordTime(page.timeMs);
      this.handleHtml(homeEntry, page.html, page.finalUrl, page.status, page.timeMs, page.certificateValid === false);
    }

    const workers = Array.from({ length: MAX_SPEED }, (_, i) => this.worker(i));
    await Promise.all(workers);
    if (this.status === 'running') this.status = 'done';
  }

  private async readRobots(origin: string) {
    const url = new URL('/robots.txt', origin);
    try {
      const { r } = await this.fetchFollow(url, this.s.maxBytes);
      const text = r.bodyRead ? r.body.toString('utf8') : '';
      if (r.status >= 200 && r.status < 300 && !/^\s*</.test(text)) {
        this.robots = parseRobots(text, 'webqa');
        this.robotsNote = `robots.txt read: ${this.robots.rules.length} rule(s), ${this.robots.sitemaps.length} sitemap(s).`;
        if (this.robots.crawlDelay) {
          this.crawlDelayMs = this.robots.crawlDelay * 1000;
          this.speed = 1;
          this.notes.push(`robots.txt asks for ${this.robots.crawlDelay} s between requests (Crawl-delay), so pages are fetched one at a time and the speed setting is not used.`);
        }
      } else if (r.status >= 200 && r.status < 300) {
        this.robotsNote = 'No robots.txt found (the address returns a web page). The crawl carries on with no rules.';
      } else if (r.status >= 400 && r.status < 500) {
        this.robotsNote = `No robots.txt found (status ${r.status}). The crawl carries on with no rules.`;
      } else {
        this.robotsNote = `robots.txt could not be read (status ${r.status}). The crawl carries on with no rules.`;
      }
    } catch (e) {
      if (this.stopping) return;
      this.robotsNote = `robots.txt could not be read (${(e as NetError).code ?? 'error'}). The crawl carries on with no rules.`;
    }
  }

  private async readSitemaps(origin: string) {
    const fromRobots = this.robots.sitemaps.map((s) => cleanUrl(s, origin)).filter((u): u is URL => !!u);
    const todo: { url: URL; from: string }[] = fromRobots.length
      ? fromRobots.map((url) => ({ url, from: 'robots.txt' }))
      : COMMON_SITEMAPS.map((p) => ({ url: new URL(p, origin), from: 'guess' }));
    const seen = new Set(todo.map((t) => t.url.href));

    const one = async (t: { url: URL; from: string }) => {
      const info: SitemapInfo = { url: t.url.href, status: null, kind: null, urls: 0, error: null, from: t.from };
      try {
        const { r } = await this.fetchFollow(t.url, MAX_SITEMAP_BYTES);
        info.status = r.status;
        if (r.status < 200 || r.status >= 300 || !r.bodyRead) {
          if (t.from !== 'guess') { info.error = `status ${r.status}`; this.sitemaps.push(info); }
          return;
        }
        const parsed = parseSitemap(maybeGunzip(r.body).toString('utf8'));
        info.kind = parsed.kind;
        if (parsed.kind === 'unknown') {
          if (t.from !== 'guess') { info.error = 'not a sitemap'; this.sitemaps.push(info); }
          return;
        }
        this.sitemaps.push(info);
        if (parsed.kind === 'index') {
          for (const loc of parsed.locs) {
            const u = cleanUrl(loc, t.url);
            if (u && !seen.has(u.href)) { seen.add(u.href); todo.push({ url: u, from: t.url.href }); info.urls++; }
          }
          return;
        }
        for (const loc of parsed.locs) {
          const u = cleanUrl(loc, t.url);
          if (!u) continue;
          if (!inScope(u, this.site)) { this.outOfScope.add(u.href); continue; }
          info.urls++;
          this.discover(u, { sitemap: t.url.href });
        }
      } catch (e) {
        if (this.stopping) return;
        if (t.from !== 'guess') { info.error = (e as NetError).code ?? 'error'; this.sitemaps.push(info); }
      }
    };

    // A few at a time; child sitemaps found in index files join the same list.
    let next = 0;
    const runner = async () => {
      while (!this.stopping && next < todo.length) await one(todo[next++]);
    };
    // Index files add work while runners are busy, so keep going until nothing new appears.
    while (!this.stopping && next < todo.length) {
      await Promise.all(Array.from({ length: Math.min(this.speed, todo.length - next) }, runner));
    }
  }

  /** GET with redirects followed (robots.txt and sitemaps only). */
  private async fetchFollow(start: URL, maxBytes: number): Promise<{ r: Fetched; url: URL }> {
    let url = start;
    for (let hop = 0; ; hop++) {
      const r = await fetchOnce(url, this.s, this.agents, this.signal, (st) => st >= 200 && st < 300, maxBytes);
      const loc = r.headers.location;
      if (REDIRECT.has(r.status) && loc && hop < MAX_HOPS) {
        const next = cleanUrl(loc, url);
        if (next) { url = next; continue; }
      }
      return { r, url };
    }
  }

  // ---------- the queue ----------

  /**
   * A URL was found: by a link on a page (`from` = that entry, `depth` = its depth + 1 or null), as a redirect
   * target (same depth), or in a sitemap. Adds it once; updates source, depth and "found on" when seen again.
   */
  private discover(u: URL, how: { sitemap: string } | { depth: number | null; from: Entry | null }): Entry | null {
    const key = u.href;
    const viaLink = !('sitemap' in how);
    let e = this.entries.get(key);
    if (!e) {
      if (hasSkippedExtension(u)) { this.counts.filesSkipped++; this.entries.set(key, this.blank(u, 'done')); return null; }
      e = this.blank(u, 'waiting');
      this.entries.set(key, e);
      if ('sitemap' in how) { e.inSitemap = true; e.foundOn = how.sitemap; this.counts.fromSitemaps++; }
      else { e.linked = true; e.depth = how.depth; e.foundOn = how.from?.key ?? null; e.foundOnPage = !!how.from; this.counts.fromLinks++; }
      if (!isAllowed(this.robots, u)) {
        e.state = 'done';
        this.addRow(e, { result: 'blocked', error: 'blocked-robots' });
        return e;
      }
      if (viaLink) this.enqueue(e);
      else { this.orphans.push(e); this.waiting++; }
      return e;
    }
    if ('sitemap' in how) {
      if (!e.inSitemap) { e.inSitemap = true; if (!e.foundOn) e.foundOn = how.sitemap; }
    } else {
      if (!e.linked) { e.linked = true; this.counts.fromLinks++; }
      if (how.depth !== null && (e.depth === null || how.depth < e.depth)) e.depth = how.depth;
      if (how.from && !e.foundOnPage) { e.foundOn = how.from.key; e.foundOnPage = true; }
      if (e.state === 'waiting') { this.waiting--; this.enqueue(e); }
    }
    if (e.row) { e.row.source = this.sourceOf(e); e.row.depth = e.depth; e.row.foundOn = e.foundOn; }
    return e;
  }

  private blank(url: URL, state: Entry['state']): Entry {
    return { url, key: url.href, inSitemap: false, linked: false, depth: null, foundOn: null, foundOnPage: false, state, retried: false, row: null };
  }

  private enqueue(e: Entry) {
    e.state = 'queued';
    this.queue.push(e);
    this.wake();
  }

  /** Next URL: link queue first (breadth first); sitemap-only pages once the link crawl has run out. */
  private take(): Entry | null {
    if (this.qHead < this.queue.length) {
      const e = this.queue[this.qHead++];
      if (this.qHead > 10_000 && this.qHead * 2 > this.queue.length) { this.queue = this.queue.slice(this.qHead); this.qHead = 0; }
      return e;
    }
    if (this.inFlight > 0) return null; // pages being fetched may still add links
    while (this.oHead < this.orphans.length) {
      const e = this.orphans[this.oHead++];
      if (e.state === 'waiting') { this.waiting--; e.state = 'queued'; this.phase = 'sitemap-only'; return e; }
    }
    return null;
  }

  private get finished() {
    return this.qHead >= this.queue.length && this.waiting === 0 && this.inFlight === 0;
  }

  private wake() {
    const w = this.wakers;
    this.wakers = [];
    for (const f of w) f();
  }

  private idle() {
    return new Promise<void>((resolve) => this.wakers.push(resolve));
  }

  private async worker(id: number) {
    while (!this.stopping) {
      if (this.finished) { this.wake(); return; }
      if (id >= this.speed) { await this.idle(); continue; }
      const e = this.take();
      if (!e) { await this.idle(); continue; }
      this.inFlight++;
      try {
        await this.fetchEntry(e);
      } finally {
        this.inFlight--;
        this.wake();
      }
      if (this.crawlDelayMs) await sleep(this.crawlDelayMs, this.signal);
    }
  }

  // ---------- one URL ----------

  private async fetchEntry(e: Entry) {
    const pause = this.pausedUntil - Date.now();
    if (pause > 0) await sleep(pause, this.signal);
    if (this.stopping) return;
    e.state = 'fetching';
    let r: Fetched;
    try {
      r = await fetchOnce(e.url, this.s, this.agents, this.signal, (st, h) => st < 200 || st >= 300 || maybeHtmlType(h['content-type']));
    } catch (err) {
      const code = (err as NetError).code ?? 'error';
      if (code === 'cancelled' || this.stopping) return;
      e.state = 'done';
      this.counts.fetched++;
      this.addRow(e, { result: 'error', error: code });
      return;
    }
    if (this.stopping) return;
    this.counts.fetched++;
    this.recordTime(r.timeMs);

    // Told to slow down: pause the whole crawl, lower the speed by one, try this URL once more later.
    if ((r.status === 429 || r.status === 503) && !e.retried) {
      e.retried = true;
      const wait = retryAfterMs(r.headers['retry-after']);
      this.pausedUntil = Math.max(this.pausedUntil, Date.now() + wait);
      if (!this.crawlDelayMs && this.speed > MIN_SPEED) this.speed--;
      this.notes.push(`The site answered ${r.status} (slow down) at ${new Date().toISOString().slice(11, 19)}: paused ${Math.round(wait / 1000)} s, speed lowered to ${this.speed}.`);
      this.enqueue(e);
      return;
    }
    e.state = 'done';
    const flags = r.certInvalid ? ['ssl-invalid'] : [];

    if (r.status >= 300 && r.status < 400) {
      const loc = r.headers.location;
      const target = loc ? cleanUrl(loc, e.url) : null;
      this.addRow(e, { result: 'redirect', status: r.status, redirectTo: target?.href ?? null, error: target ? null : 'redirect-without-location', timeMs: r.timeMs, flags });
      if (target) {
        if (inScope(target, this.site)) this.discover(target, { depth: e.depth, from: e });
        else this.outOfScope.add(target.href);
      }
      return;
    }
    if (r.status >= 200 && r.status < 300) {
      if (!r.bodyRead) { this.counts.filesSkipped++; return; }
      const ct = r.headers['content-type'] ?? '';
      if (!htmlKind(ct, r.body).html) { this.counts.filesSkipped++; return; }
      this.handleHtml(e, decodeHtml(r.body, ct), r.url, r.status, r.timeMs, r.certInvalid);
      return;
    }
    this.addRow(e, { result: 'error', status: r.status, timeMs: r.timeMs, flags });
  }

  private handleHtml(e: Entry, html: string, pageUrl: string, status: number, timeMs: number, certInvalid: boolean) {
    const found = extractLinks(html);
    let base: URL;
    try { base = new URL(found.base ?? pageUrl, pageUrl); } catch { base = new URL(pageUrl); }
    const canonical = found.canonical ? cleanUrl(found.canonical, base)?.href ?? null : null;
    const childDepth = e.depth === null ? null : e.depth + 1;
    let onSite = 0;
    for (const href of found.links) {
      const u = cleanUrl(href, base);
      if (!u) continue;
      if (!inScope(u, this.site)) { this.outOfScope.add(u.href); continue; }
      if (u.href === e.key) continue;
      onSite++;
      this.discover(u, { depth: childDepth, from: e });
    }
    const flags = certInvalid ? ['ssl-invalid'] : [];
    if (onSite === 0 && found.appShell) {
      flags.push('may-need-js');
      if (e.key === this.home) this.notes.push('The home page looks like it is drawn by JavaScript and has no links in its HTML. The crawl will probably find little until JavaScript rendering is added.');
    }
    this.addRow(e, { result: 'page', status, canonical, timeMs, flags });
  }

  private sourceOf(e: Entry): Source {
    return e.inSitemap && e.linked ? 'both' : e.inSitemap ? 'sitemap' : 'link';
  }

  private addRow(e: Entry, r: Partial<UrlRow> & { result: ResultKind }) {
    const row: UrlRow = {
      n: this.rows.length, url: e.key, source: this.sourceOf(e), result: r.result, status: r.status ?? null,
      error: r.error ?? null, redirectTo: r.redirectTo ?? null, depth: e.depth, foundOn: e.foundOn,
      canonical: r.canonical ?? null, timeMs: r.timeMs ?? null, flags: r.flags ?? [],
    };
    e.row = row;
    this.rows.push(row);
    if (r.result === 'page') this.counts.pages++;
    else if (r.result === 'redirect') this.counts.redirects++;
    else if (r.result === 'blocked') this.counts.blocked++;
    else this.counts.errors++;
  }

  private recordTime(ms: number) {
    this.totalTimeMs += ms;
    this.finishedTimes.push(Date.now());
  }

  // ---------- for the API and the page ----------

  /** Everything the page shows; `rows` from row number `since` onwards (the page asks every second). */
  snapshot(since = 0) {
    const now = this.endedAt ?? Date.now();
    const elapsedMs = now - this.startedAt;
    while (this.ftHead < this.finishedTimes.length && this.finishedTimes[this.ftHead] < now - 10_000) this.ftHead++;
    if (this.ftHead > 50_000) { this.finishedTimes = this.finishedTimes.slice(this.ftHead); this.ftHead = 0; }
    const last10 = this.finishedTimes.length - this.ftHead;
    const window = Math.min(10_000, Math.max(elapsedMs, 1));
    return {
      id: this.id, root: this.root, site: this.site, home: this.home, status: this.status, phase: this.phase,
      message: this.message, robots: this.robotsNote, notes: this.notes, speed: this.speed,
      startedAt: new Date(this.startedAt).toISOString(), endedAt: this.endedAt ? new Date(this.endedAt).toISOString() : null,
      elapsedMs,
      counts: {
        ...this.counts,
        found: this.rows.length,
        queued: this.queue.length - this.qHead + this.waiting,
        inProgress: this.inFlight,
        outOfScope: this.outOfScope.size,
      },
      rate: {
        perSecond10s: this.endedAt ? 0 : Math.round((last10 / (window / 1000)) * 10) / 10,
        perSecondOverall: Math.round((this.counts.fetched / Math.max(elapsedMs / 1000, 0.001)) * 10) / 10,
        avgResponseMs: this.counts.fetched ? Math.round(this.totalTimeMs / this.counts.fetched) : null,
      },
      sitemaps: this.sitemaps,
      rowsTotal: this.rows.length,
      rows: this.rows.slice(Math.max(0, since)),
    };
  }
}

export function startDiscovery(root: string, o: DiscoveryOptions = {}) {
  return new Crawl(root, o);
}

/** All rows as CSV (Excel-friendly: UTF-8 with BOM). */
export function rowsToCsv(rows: UrlRow[]): string {
  const cell = (v: unknown) => {
    const s = v === null || v === undefined ? '' : Array.isArray(v) ? v.join(' ') : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = ['URL', 'Source', 'Result', 'Status', 'Error', 'Redirects to', 'Depth', 'Found on', 'Canonical', 'Time (ms)', 'Flags'];
  const lines = rows.map((r) => [r.url, r.source, r.result, r.status, r.error, r.redirectTo, r.depth, r.foundOn, r.canonical, r.timeMs, r.flags].map(cell).join(','));
  return '﻿' + [head.join(','), ...lines].join('\r\n') + '\r\n';
}
