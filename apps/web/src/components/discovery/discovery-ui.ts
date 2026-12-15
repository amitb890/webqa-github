// @ts-nocheck -- a direct port of the Astro site's url-discovery.js, kept as DOM code for this local testing page.
// TODO: rewrite as React state when URL discovery becomes a public tool.
// The /url-discovery page: starts a crawl, asks for progress every second, shows the live figures and the URL table
// (the shared tools results table: search, sorting, pages, Download CSV / XLSX), and Stop.
// API (same origin): POST /api/discovery, GET /api/discovery/:id?since=N, POST /api/discovery/:id/stop, GET …/urls.csv
const API = '';

/** Wires up the page; returns a function that stops polling when the page is left. */
export function mountDiscovery() {
  const PER_PAGE = 100;
  const POLL_MS = 1000;

  const $ = (sel) => document.querySelector(sel);
  const form = $('[data-ud-form]');
  const scanBtn = $('[data-ud-scan]');
  const stopBtn = $('[data-ud-stop]');
  const errorEl = $('[data-ud-error]');
  const live = $('[data-ud-live]');

  let crawlId = null;
  let rows = [];
  let timer = null;
  let finished = false;

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const num = (n) => (n ?? 0).toLocaleString('en');
  const secs = (ms) => {
    const s = Math.floor(ms / 1000);
    return s < 60 ? `${s} s` : s < 3600 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`;
  };
  const PHASE = {
    start: 'Checking the start address…',
    robots: 'Reading robots.txt…',
    sitemaps: 'Reading sitemaps…',
    links: 'Following links…',
    'sitemap-only': 'Fetching pages found only in sitemaps…',
    finished: '',
  };
  const STATUS = { running: 'Running', done: 'Done', stopped: 'Stopped', failed: 'Failed' };

  function showError(text) {
    errorEl.textContent = text;
    errorEl.hidden = !text;
  }

  async function api(path, options) {
    // Only requests with a body send a JSON content type; the GET every second stays a "simple" request (no CORS check).
    const r = await fetch(API + path, options?.body ? { ...options, headers: { 'content-type': 'application/json' } } : options);
    const body = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(body.error || `The API answered ${r.status}.`);
    return body;
  }

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    showError('');
    const url = form.url.value.trim();
    if (!url) return showError('Enter the root URL of a website, e.g. example.com');
    const speed = Math.min(50, Math.max(1, Math.round(Number(form.speed.value) || 5)));
    form.speed.value = speed;
    scanBtn.disabled = true;
    try {
      const { id } = await api('/api/discovery', { method: 'POST', body: JSON.stringify({ url, speed }) });
      crawlId = id;
      rows = [];
      finished = false;
      resetTable(url);
      live.hidden = false;
      startProgress(url);
      stopBtn.hidden = false;
      stopBtn.disabled = false;
      scanBtn.hidden = true;
      poll();
    } catch (e) {
      showError(e instanceof TypeError ? 'Cannot reach the server. Is the dev server running?' : e.message);
    } finally {
      scanBtn.disabled = false;
    }
  });

  stopBtn.addEventListener('click', async () => {
    if (!crawlId) return;
    stopBtn.disabled = true;
    try { await api(`/api/discovery/${crawlId}/stop`, { method: 'POST' }); } catch (e) { showError(e.message); }
  });

  async function poll() {
    clearTimeout(timer);
    const id = crawlId;
    try {
      let snap = await api(`/api/discovery/${id}?since=${rows.length}`);
      if (id !== crawlId) return;
      rows.push(...snap.rows);
      if (snap.status !== 'running') {
        // Once it ends, read every row again: source, depth and "found on" can change after a row first appears.
        snap = await api(`/api/discovery/${id}?since=0`);
        rows = snap.rows;
        finished = true;
      }
      update(snap);
      if (!finished) timer = setTimeout(poll, POLL_MS);
      else { stopBtn.hidden = true; scanBtn.hidden = false; }
    } catch (e) {
      showError(e instanceof TypeError ? 'Lost the connection to the API. Retrying…' : e.message);
      timer = setTimeout(poll, POLL_MS * 3);
    }
  }

  // ---------- progress bar (same look as the /analysis-report loader, without the picture) ----------
  // Nobody knows how many pages a site has until the crawl ends, so the percentage is an estimate:
  // start, robots.txt and sitemaps take the first 10%; the crawl fills the rest by "URLs checked" out of
  // "checked + still waiting". New links make the total grow, so the bar can pause, but it never goes back.
  const prog = (name) => document.querySelector(`[data-ud-progress-${name}]`);
  const progressBox = document.querySelector('[data-ud-progress]');
  let shownPct = 0;
  const RUNNING_TITLE = 'Crawling the website<span class="ud-dots" aria-hidden="true"><span>.</span><span>.</span><span>.</span></span>';

  function startProgress(url) {
    shownPct = 0;
    progressBox.hidden = false;
    progressBox.className = 'card loader ud-loader mt-5';
    prog('title').innerHTML = RUNNING_TITLE;
    pickPicture();
    prog('url').textContent = url;
    prog('step').textContent = 'Starting…';
    prog('found').textContent = '';
    setPct(0);
  }

  // The loader pictures of /analysis-report (public/loader/loader-1 … 15.webp, version 1's loader GIFs): a random one
  // each crawl, never the same twice in a row (same rule and storage key as src/scripts/loader.js).
  const PICTURES = 15;
  const LAST_PICTURE_KEY = 'webqa-loader-picture';
  function pickPicture() {
    const img = prog('img');
    let last = 0;
    try { last = Number(localStorage.getItem(LAST_PICTURE_KEY)); } catch { /* private mode */ }
    let n;
    do { n = 1 + Math.floor(Math.random() * PICTURES); } while (n === last);
    try { localStorage.setItem(LAST_PICTURE_KEY, String(n)); } catch { /* private mode */ }
    img.classList.remove('is-ready');
    img.onload = () => img.classList.add('is-ready');
    img.src = `/loader/loader-${n}.webp`;
  }

  function setPct(p) {
    shownPct = Math.max(0, Math.min(100, Math.round(p)));
    prog('fill').style.width = `${shownPct}%`;
    prog('bar').setAttribute('aria-valuenow', String(shownPct));
    prog('pct').textContent = `${shownPct}%`;
  }

  const plural = (n, one, many = one + 's') => `${num(n)} ${n === 1 ? one : many}`;

  function progress(s) {
    const c = s.counts;
    const total = c.fetched + c.queued + c.inProgress;
    const sitemapUrls = s.sitemaps.filter((m) => m.kind !== 'index').reduce((sum, m) => sum + m.urls, 0);
    prog('url').textContent = s.home || s.root;

    if (s.status === 'running') {
      let p = 2;
      let step = 'Checking the start address…';
      if (s.phase === 'robots') { p = 4; step = 'Reading robots.txt…'; }
      else if (s.phase === 'sitemaps') { p = 6 + Math.min(4, s.sitemaps.length); step = `Reading XML sitemaps: ${plural(s.sitemaps.length, 'sitemap')} read so far…`; }
      else if (s.phase === 'links' || s.phase === 'sitemap-only') {
        p = 10 + (total ? (89 * c.fetched) / total : 0);
        step = s.phase === 'links'
          ? `Following the links on each page: ${num(c.fetched)} of ${num(total)} URLs checked…`
          : `Checking pages found only in sitemaps: ${num(c.fetched)} of ${num(total)} URLs checked…`;
      }
      setPct(Math.max(shownPct, Math.min(99, p)));
      prog('step').textContent = step;
    } else {
      progressBox.classList.add(`is-${s.status}`);
      if (s.status === 'done') setPct(100);
      prog('title').textContent = s.status === 'done' ? 'Crawling Completed.'
        : s.status === 'stopped' ? 'Crawling Stopped.'
        : 'Crawling Failed.';
      // A finished or stopped crawl hides the panel once 100% (or the stop) has been seen; a failed one stays to explain why.
      if (s.status !== 'failed') {
        const id = crawlId;
        setTimeout(() => { if (id === crawlId) progressBox.hidden = true; }, 1500);
      }
      prog('step').textContent = s.status === 'failed' ? s.message || 'The crawl failed.'
        : `${s.status === 'done' ? 'Finished' : 'Stopped'} after ${secs(s.elapsedMs)}: ${num(c.fetched)} URLs checked.`;
    }

    if (s.status === 'failed') { prog('found').textContent = ''; return; }
    const parts = [
      plural(c.pages, 'HTML page'),
      plural(c.redirects, 'redirect'),
      plural(c.errors, 'error'),
      c.blocked ? `${num(c.blocked)} blocked by robots.txt` : '',
      s.sitemaps.length ? `${plural(s.sitemaps.length, 'sitemap')} with ${plural(sitemapUrls, 'URL')}` : s.phase !== 'start' && s.phase !== 'robots' && s.phase !== 'sitemaps' ? 'no sitemap' : '',
      c.filesSkipped ? `${plural(c.filesSkipped, 'file')} skipped` : '',
    ].filter(Boolean);
    prog('found').textContent = `${s.status === 'running' ? 'Found so far' : 'Found'}: ${parts.join(' · ')}`;
  }

  function update(s) {
    progress(s);
    const badge = $('[data-ud-badge]');
    badge.textContent = STATUS[s.status] || s.status;
    badge.className = `ud-badge is-${s.status}`;
    $('[data-ud-phase]').textContent = s.status === 'running' ? PHASE[s.phase] || '' : s.site ? `${s.site}` : '';
    const msg = $('[data-ud-message]');
    msg.textContent = s.message || '';
    msg.hidden = !s.message;

    const c = s.counts;
    const set = (k, v) => { const el = document.querySelector(`[data-ud-stat="${k}"]`); if (el) el.textContent = v; };
    set('elapsed', secs(s.elapsedMs));
    set('rate', s.status === 'running' ? s.rate.perSecond10s : '-');
    set('overall', s.rate.perSecondOverall);
    set('avg', s.rate.avgResponseMs === null ? '-' : `${num(s.rate.avgResponseMs)} ms`);
    for (const k of ['fetched', 'queued', 'pages', 'redirects', 'errors', 'blocked', 'fromSitemaps', 'fromLinks', 'filesSkipped', 'outOfScope']) set(k, num(c[k]));
    set('speed', s.speed);

    $('[data-ud-robots]').textContent = s.robots || '';
    $('[data-ud-notes]').innerHTML = s.notes.map((n) => `<li>${esc(n)}</li>`).join('');

    $('[data-ud-sitemap-count]').textContent = num(s.sitemaps.length);
    $('[data-ud-sitemaps]').innerHTML = s.sitemaps.length
      ? s.sitemaps.map((m) => `<tr><td class="is-url"><a href="${esc(m.url)}" target="_blank" rel="noopener nofollow">${esc(m.url)}</a></td><td>${esc(m.kind === 'index' ? 'Index' : m.kind === 'urlset' ? 'URLs' : m.kind === 'text' ? 'Text' : '-')}</td><td>${esc(m.from === 'guess' ? 'Common name' : m.from === 'robots.txt' ? 'robots.txt' : 'Index file')}</td><td class="is-num">${num(m.urls)}</td><td>${esc(m.error || '')}</td></tr>`).join('')
      : `<tr class="ud-empty"><td colspan="5">${s.phase === 'start' || s.phase === 'robots' || s.phase === 'sitemaps' ? 'Looking for sitemaps…' : 'No sitemap found.'}</td></tr>`;

    renderTable();
  }

  // ---------- the URL table: the shared tools results table (public/tools-table/js/tools-page-table.js) ----------
  const tableBox = document.querySelector('[data-ud-table]');
  let table = null;
  let fileName = 'urls';

  function resetTable(url) {
    table = null;
    tableBox.replaceChildren();
    const host = url.replace(/^[a-z]+:\/\//i, '').split(/[/?#]/)[0].replace(/^www\./i, '') || 'site';
    fileName = `urls-${host.replace(/[^a-z0-9.-]/gi, '_')}-${new Date().toISOString().slice(0, 10)}`;
  }

  const SOURCE = { link: 'Links', sitemap: 'Sitemap', both: 'Both' };
  const FLAG = { 'ssl-invalid': 'Invalid certificate', 'may-need-js': 'May need JavaScript' };

  /** Status as text: used for search, sorting and the CSV / XLSX files. */
  function statusText(r) {
    const flags = r.flags.map((f) => FLAG[f] || f).join(', ');
    let text;
    if (r.result === 'blocked') text = 'Blocked by robots.txt';
    else if (r.result === 'redirect') text = `${r.status} → ${r.redirectTo || r.error}`;
    else text = String(r.status ?? r.error);
    return flags ? `${text} (${flags})` : text;
  }

  function statusHtml(r) {
    const flags = r.flags.map((f) => ` <span class="ud-tag is-flag">${esc(FLAG[f] || f)}</span>`).join('');
    if (r.result === 'blocked') return '<span class="ud-tag is-blocked">Blocked by robots.txt</span>';
    if (r.result === 'page') return `<span class="ud-tag is-ok">${r.status}</span>${flags}`;
    if (r.result === 'redirect') return `<span class="ud-tag is-redirect">${r.status}</span>${flags}<span class="ud-sub">→ ${esc(r.redirectTo || r.error)}</span>`;
    return `<span class="ud-tag is-error">${esc(r.status ?? r.error)}</span>${flags}`;
  }

  const link = (url) => `<a href="${esc(url)}" target="_blank" rel="noopener nofollow">${esc(url)}</a>`;

  const COLUMNS = [
    { key: 'n', label: '#', numeric: true, sortable: true, compact: true },
    { key: 'url', label: 'URL', grow: true, sortable: true, cellClass: 'ud-cell-url',
      render: (r) => link(r.url) + (r.raw.canonical && r.raw.canonical !== r.url ? `<span class="ud-sub">Canonical: ${esc(r.raw.canonical)}</span>` : '') },
    { key: 'source', label: 'Source', sortable: true, noWrap: true, render: (r) => `<span class="ud-tag is-${r.raw.source}">${r.source}</span>` },
    { key: 'result', label: 'Status', sortable: true, noWrap: true, render: (r) => statusHtml(r.raw) },
    { key: 'depth', label: 'Depth', numeric: true, sortable: true, compact: true },
    { key: 'foundOn', label: 'Found on', sortable: true, startShare: 0.25, minStartWidth: 280, cellClass: 'ud-cell-found', render: (r) => (r.foundOn ? link(r.foundOn) : '-') },
    { key: 'timeMs', label: 'Time (ms)', numeric: true, sortable: true, noWrap: true },
  ];

  const toRow = (r) => ({
    raw: r,
    n: r.n + 1,
    url: r.url,
    source: SOURCE[r.source],
    result: statusText(r),
    depth: r.depth ?? '',
    foundOn: r.foundOn ?? '',
    timeMs: r.timeMs ?? '',
  });

  /** Creates the table on the first rows, then refreshes it every second without leaving the page you are on. */
  function renderTable() {
    if (!window.ToolsTable || !crawlId) return;
    const data = rows.map(toRow);
    if (!table) {
      table = window.ToolsTable.create(tableBox, { columns: COLUMNS, data, fileName, pageSizes: [25, 50, 100, 250] });
    } else {
      table.setData(data, { keepView: true });
    }
  }

  return () => { clearTimeout(timer); crawlId = null; };
}
