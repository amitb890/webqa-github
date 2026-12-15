# URL discovery: find every HTML page on a website

**Status: built 2026-11-19** (spec approved by Amit the same day). Local testing only.

```bash
cd Code/webqa-v2/packages/discovery
npm test                                        # automated tests (local test sites, no real websites)
node src/cli.ts example.com --speed 10 --csv out.csv # crawl a real site from the terminal, live speed; Ctrl+C = Stop
```
The page: run the API (`cd Code/Backend/api && npm start`) and the website (`npm run dev`), open
`http://localhost:4321/url-discovery`.
Approach and decisions: wiki page `Code/Frontend/wiki/url-discovery.html`.

`discover(rootUrl, options)` crawls one website and lists every HTML page on it. It reads the XML
sitemaps and follows the links in each page's source code, both in one crawl. The site audit will use
it to get the full URL list first. For now it runs **locally only**, on a plain website page,
`/url-discovery`: enter a root URL, press Scan, and watch every URL of that website being found. It is
for testing discovery before the site audit is built, and is not released to the public yet.

## Agreed with Amit (2026-11-19)
- Sitemaps and links together in one queue; every URL records where it was found (sitemap, link, both).
- HTML pages only. No CSS, JavaScript, images, PDFs or other files.
- Subdomains are **not** part of the site. `www.` and no `www.` count as the same site.
- robots.txt `Disallow` rules are **respected**.
- **No limits** on URLs, depth or time in this version, to measure crawl speed. A **Stop** button ends the
  crawl and keeps everything found so far.
- **A plain website page, `/url-discovery`, tested locally only.** Not under `/tools/` and not public
  yet. A separate public tool page comes once discovery is finished. No guards for now (changed
  2026-11-19).
- If robots.txt is missing or cannot be read, the crawl **carries on** without rules (changed 2026-11-19).
- Query strings kept, minus tracking parameters. Plain HTML only (no
  JavaScript rendering). Our own crawler on the preflight network code, not Crawlee. The site audit
  reuses discovery's download later ("fetch once"), built with the audit.

## Files
| File | What it does |
|---|---|
| `Code/Backend/discovery/discover.ts` | `discover()`: the crawl, the queue, progress, Stop |
| `discovery/urls.ts` | Clean-up of addresses, "same site?" check, file-extension skip list |
| `discovery/robots.ts` | Reads robots.txt: `Sitemap:` lines, `Allow` / `Disallow`, `Crawl-delay` |
| `discovery/sitemaps.ts` | Reads XML sitemaps and sitemap index files (also `.xml.gz` and plain-text sitemaps) |
| `discovery/links.ts` | Finds the links in a page's HTML |
| `discovery/fetch.ts` | One page request for the crawl, on top of `checks/preflight/net.ts`: retries, back-off |
| `discovery/cli.ts` | Try it on a real site: `node src/cli.ts example.com --speed 10 --csv out.csv` (prints live speed) |
| `discovery/discover.test.ts` | Automated tests against a local test site (`npm test`) |
| `Code/Backend/api/server.ts` | New endpoints, see [API](#api) |
| `Code/Frontend/website/src/pages/url-discovery.astro` + `src/scripts/url-discovery.js` | The page (local testing) |

TypeScript run directly by Node, **no dependencies**, like `checks/`. Gzip comes from Node's own `zlib`.
HTML and XML are read with the same pattern-based approach as `checks/shared/html.ts`.

## Steps
### 1. Start
- The root URL goes through preflight (`checkTestable`): address clean-up, private-address refusal,
  redirects, certificate, blocked pages. If the home page cannot be tested, the crawl ends at once with
  preflight's message (status `failed`).
- **The site** is the final host after redirects, without a leading `www.`. In scope: that host and
  `www.` + that host, on http or https. Everything else, subdomains included, is out of scope.

### 2. robots.txt
- Fetched from `https://{host}/robots.txt`. We follow the group for `WebQA` if there is one, otherwise `*`.
- `Disallow` / `Allow`: longest matching rule wins; `*` and `$` wildcards are supported (as Google does).
- `Crawl-delay: N` → one request at a time with N seconds between requests; the speed setting is ignored
  and the page says why.
- **No robots.txt, or it cannot be read** (4xx, 5xx, timeout, not a text file) → the crawl **carries on**
  with no rules: everything is allowed, the common sitemap names are tried, and the link crawl runs as
  normal. Many sites have no robots.txt at all. The page notes "No robots.txt found" or "robots.txt could
  not be read (status N)".
- URLs blocked by robots.txt are **not fetched**, but they are listed with status `Blocked by robots.txt`,
  so the audit can show them.

### 3. Sitemaps
- Sources: every `Sitemap:` line in robots.txt. If there are none: `/sitemap.xml`, `/sitemap_index.xml`,
  `/sitemap-index.xml`, `/sitemap1.xml` (as version 1).
- A sitemap index → its child sitemaps are read too, at any depth. A sitemap already read is skipped, so
  loops end.
- `.xml.gz` is decompressed. A `.txt` sitemap is one URL per line.
- Only `<url><loc>` counts. `<image:loc>`, `<video:loc>` and other extensions are ignored.
- Size cap per sitemap file: 50 MB after decompression (the sitemap standard's own maximum).
- A sitemap file may be on another host (some sites keep it on a CDN), but only URLs **on the site** are
  taken from it.
- Sitemaps are read **before** the link crawl starts, so every URL knows from the start whether it is in
  a sitemap.

### 4. Link crawl
**Order.** Breadth first from the home page: first all pages one click away, then two clicks, and so on.
That makes **depth** the real number of clicks from the home page. Pages that are only in a sitemap are
fetched **after** the link crawl has run out. Those are the orphan pages. Their depth stays empty, and
links found only through them get no depth either.

**Links read from each HTML page:**
- `<a href>` and `<area href>`
- `<link rel="canonical">`, `<link rel="alternate" hreflang>`, `<link rel="next">` and `<link rel="prev">`
- the target of `<meta http-equiv="refresh">`

Links are not read from HTML comments, `<script>` or `<template>`.
- Relative links are resolved against `<base href>` when the page has one, otherwise against the page's
  own final address.
- Skipped: `mailto:`, `tel:`, `javascript:`, `data:`, `#…` on its own, out-of-scope hosts.
- `rel="nofollow"` links **are followed**: we want every page, not only the ones Google follows.
- Links are only read from pages that answered 2xx. Error pages are not used to find more links.

### 5. HTML pages only
- **Before fetching:** a URL whose path ends in a file extension on the skip list is not fetched and not
  listed. It is counted under "files skipped". List: `.css .js .mjs .map .json .xml .rss .atom .txt .csv
  .pdf .doc .docx .xls .xlsx .ppt .pptx .zip .gz .rar .7z .tar .jpg .jpeg .png .gif .webp .avif .svg .ico
  .bmp .tif .tiff .mp3 .wav .ogg .mp4 .webm .mov .avi .woff .woff2 .ttf .otf .eot .exe .dmg .apk`.
- **After fetching:** the page counts only if `Content-Type` is `text/html` or `application/xhtml+xml`
  (no type → the start of the body is checked for HTML, as preflight does). Anything else: the download
  is stopped as soon as the headers arrive, and the URL is counted under "files skipped".

### 6. One address per page
Applied to every URL before it is queued or compared:
- lower-case scheme and host; default port removed (`:80`, `:443`); `#fragment` removed;
- tracking parameters removed: `utm_*`, `gclid`, `fbclid`, `msclkid`, `dclid`, `mc_cid`, `mc_eid`, `_ga`,
  `_gl`, `yclid`; session ids removed: `PHPSESSID`, `jsessionid`, `sid`;
- an empty `?` is removed.

Kept as they are: the path's upper or lower case, a trailing slash, the order of other query parameters.
`/page` and `/page/` are different URLs; if one redirects to the other, the list shows that.
http and https are crawled as separate URLs, so `http://` pages show up as redirects.

### 7. Fetching
- Each page uses `checks/preflight/net.ts`: `GET`, the WebQA user agent, private-address check on every
  connection, 10 s to connect, 30 s in total, 10 MB cap.
- **Additions to `net.ts`** (preflight itself does not use them, its 75 tests still pass):
  - a **keep-alive connection shared within one crawl**. Opening a new connection and TLS handshake for
    every page is the slowest part of a crawl, and all requests in a crawl go to the same site.
  - an option to **stop after the headers** when the response is not HTML.
  - a **cancel signal** for Stop (`cancelled`), and no extra listeners on a reused connection.
- **Redirects are not followed inline.** A 3xx is recorded with its target, and the target is queued
  like any other link (if it is on the site). Every URL is fetched once.
- **Retries:** one retry after 2 s for timeouts, dropped connections and 502 / 503 / 504, as in preflight.
- **Being told to slow down:** on 429 or 503 the crawl pauses for `Retry-After` (or 30 s if not given)
  and lowers the speed by one. The page shows the pause.
- **Invalid certificate:** the page is fetched without checking the certificate and listed with a note.
- **Speed setting:** how many pages are fetched at the same time. Default 5, from 1 to 50.

### 8. Stop and end
- **Stop:** requests in progress are cancelled, the queue is dropped, status `stopped`. Everything found
  so far stays and can be exported.
- **Done:** the queue is empty, status `done`.
- **Failed:** the home page could not be tested.

### 9. "May need JavaScript"
A 2xx HTML page with **no links on the site** but with scripts and an empty app container
(`<div id="root">`, `id="app"`, `id="__next"`, `id="__nuxt"`) is flagged "may need JavaScript". If the
home page is flagged, the page warns that the crawl will probably find little until JavaScript rendering
(Playwright) is added.

## What is recorded
**Per URL**
| Field | Meaning |
|---|---|
| `url` | The cleaned-up address |
| `source` | `sitemap`, `link` or `both` |
| `status` | HTTP status, or `blocked-robots`, `timeout`, `error` (with the reason) |
| `redirectTo` | Target, for 3xx |
| `depth` | Clicks from the home page; empty if not reachable from the home page |
| `foundOn` | The first page that linked to it, or the sitemap it came from |
| `canonical` | The page's canonical URL, if it has one |
| `timeMs` | How long the request took |
| `flags` | `ssl-invalid`, `may-need-js` |

The HTML itself is not kept, so memory stays small (a few hundred bytes per URL).

**Per crawl:** id, root URL, site, status (`running`, `stopped`, `done`, `failed`), start and end time,
sitemaps read (with URL counts), and counters: queued, fetched, pages, redirects, errors, blocked by
robots.txt, files skipped, out of scope. Speed figures: pages per second (last 10 s and overall), average
response time, time elapsed.

## API
Added to `Code/Backend/api/server.ts`. Same rules as the existing endpoints: `127.0.0.1` only, website
origin only.

| Endpoint | What it does |
|---|---|
| `POST /api/discovery` `{ "url": "…", "speed": 5 }` | Starts a crawl. Returns `{ id }`, or preflight's message if the home page cannot be tested. |
| `GET /api/discovery/:id?since=N` | Status, counters, speed, sitemaps, and the URL rows from row N onwards. The page asks every second and only gets new rows. |
| `POST /api/discovery/:id/stop` | Stop. |
| `GET /api/discovery/:id/urls.csv` | All URL rows as CSV. |

Crawls are kept **in memory** while the API runs and are lost when it restarts (no database yet, as in
`Context/2026-11-14-test-data-storage-plan.md`). Several crawls can run at once. Each has its own queue
and speed.

## The page: `/url-discovery` (local testing)
- Root URL field, speed setting (1–50, default 5), **Scan**; **Stop** while running.
- Live panel: status, time elapsed, pages per second, average response time, queued / fetched; sitemaps
  found and URLs from sitemaps; URLs from links; files skipped; blocked by robots.txt.
- Results table: URL, source, status, depth, found on, time. Filter by source and by status group
  (2xx / 3xx / 4xx / 5xx / blocked). 100 rows per page so the browser stays fast on large crawls.
- **Download CSV**.
- A plain website page on the site's base layout (`layouts/Base.astro`), with the normal header and
  footer. Not in any menu, `noindex`, not in the website's sitemap.
- Runs with the website's `npm run dev` and the API's `npm start`, both on this computer.

## Before a public release (not now)
Amit agreed these are valid but not wanted yet; nothing here is built in this version. A public page
would let anyone start a crawl from our server against any website, which could flood someone else's
site, get our server's IP address blocked, or fill the server's memory. To decide at release:
- fixed speed for visitors (the 1–50 setting only for us);
- one running crawl per visitor, and a maximum number of crawls at once on the server;
- stopping a crawl nobody is watching, and deleting finished crawls after a while;
- the API served from the live domain with rate limits per visitor (see `Code/Backend/api/README.md`,
  TODO production);
- a separate public tool page under `/tools/`.

The private-address protection from preflight is built in from the start: the crawler can never be
pointed at our own server's network.

## Automated tests (local test site, no real websites)
- robots.txt with a sitemap index → child sitemaps (one gzipped, one plain text) → all URLs found, source
  `sitemap`.
- No sitemap: the common file names are tried; the link crawl alone finds every page.
- A page only in the sitemap → depth empty (orphan). A page only linked → source `link`.
- Depth is the shortest click path from the home page.
- `Disallow` / `Allow` with wildcards; blocked URLs listed, not fetched. robots.txt 404, 500 or timeout →
  crawl carries on with everything allowed. `Crawl-delay` → one request at a time.
- Skip list: CSS, JS, images and PDFs are never requested. An extensionless URL returning a PDF → stopped
  after headers, not listed.
- Address clean-up: fragments, tracking parameters, default ports, upper-case hosts; `/a` and `/a/` kept
  apart.
- Subdomain links and other sites are not followed; `www.` is treated as the same site.
- Redirects recorded with target; redirect loops do not hang the crawl.
- `<base href>`, `<area>`, canonical, hreflang, next/prev, meta refresh; links in comments and scripts
  ignored.
- 429 with `Retry-After` pauses the crawl. Timeouts retried once.
- Endless pagination (`/list?page=1…∞`) keeps going until **Stop**; Stop keeps the results.
- A home page on a private address, or one that cannot be tested, fails with preflight's message.

## Not in this version
Subdomains; JavaScript rendering; limits (decided after speed tests); saving crawls (needs the database);
scheduled re-crawls; listing files (PDFs etc.) as their own results; checking links to other websites.

## Points to check (Amit)
1. `nofollow` links are followed. OK?
2. Files (PDFs, images…) on the site are counted, not listed. Later, the audit may want broken file
   links listed.

Answered 2026-11-19: robots.txt failing → crawl carries on; the page is a plain website page,
`/url-discovery`, tested locally, with no guards and not public yet.
