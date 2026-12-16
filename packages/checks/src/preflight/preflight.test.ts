// Automated tests for the preflight. Run from Code/Backend/checks:  npm test
// Every case is served by a small local server (127.0.0.1), so no real website is contacted,
// except the one DNS lookup of a ".invalid" domain, which can never exist.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import https from 'node:https';
import zlib from 'node:zlib';
import fs from 'node:fs';
import type { AddressInfo } from 'node:net';
import { checkTestable, type PreflightOptions } from './preflight.ts';
import { normaliseUrl, isPrivateIp } from './address.ts';

const html = (title: string, body = '<p>Hello</p>') => `<!doctype html><html><head><title>${title}</title><meta charset="utf-8"></head><body><h1>${title}</h1>${body}</body></html>`;
const LONG_TEXT = '<p>' + 'Lots of real content on this page. '.repeat(80) + '</p>';

let hits502 = 0;
type Handler = (req: http.IncomingMessage, res: http.ServerResponse) => void;
const routes: Record<string, Handler> = {
  '/ok': (_q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html('Fine page')); },
  '/redirect': (_q, r) => { r.writeHead(301, { location: '/ok' }); r.end(); },
  '/redirect-to-404': (_q, r) => { r.writeHead(302, { location: '/404' }); r.end(); },
  '/loop-a': (_q, r) => { r.writeHead(302, { location: '/loop-b' }); r.end(); },
  '/loop-b': (_q, r) => { r.writeHead(302, { location: '/loop-a' }); r.end(); },
  '/no-location': (_q, r) => { r.writeHead(302); r.end(); },
  '/redirect-ftp': (_q, r) => { r.writeHead(302, { location: 'ftp://example.com/file' }); r.end(); },
  '/404': (_q, r) => { r.writeHead(404, { 'content-type': 'text/html' }); r.end(html('Not here')); },
  '/410': (_q, r) => { r.writeHead(410); r.end(); },
  '/500': (_q, r) => { r.writeHead(500, { 'content-type': 'text/html' }); r.end('oops'); },
  '/503': (_q, r) => { r.writeHead(503, { 'retry-after': '120' }); r.end(); },
  '/502': (_q, r) => { hits502++; r.writeHead(502); r.end(); },
  '/429': (_q, r) => { r.writeHead(429); r.end(); },
  '/401': (_q, r) => { r.writeHead(401, { 'www-authenticate': 'Basic' }); r.end(); },
  '/403': (_q, r) => { r.writeHead(403, { 'content-type': 'text/html' }); r.end(html('Forbidden')); },
  '/999': (_q, r) => { r.writeHead(999); r.end(); },
  '/204': (_q, r) => { r.writeHead(204); r.end(); },
  '/pdf': (_q, r) => { r.writeHead(200, { 'content-type': 'application/pdf' }); r.end('%PDF-1.4 ...'); },
  '/json': (_q, r) => { r.writeHead(200, { 'content-type': 'application/json' }); r.end('{"a":1}'); },
  '/no-type-html': (_q, r) => { r.writeHead(200); r.end(html('No content type')); },
  '/empty': (_q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(''); },
  '/blank-body': (_q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end('<html><head></head><body>  </body></html>'); },
  '/spa': (_q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end('<!doctype html><html><head><script src="/app.js"></script></head><body><div id="root"></div></body></html>'); },
  '/cloudflare': (_q, r) => {
    r.writeHead(403, { 'content-type': 'text/html', server: 'cloudflare', 'cf-ray': 'abc', 'cf-mitigated': 'challenge' });
    r.end('<html><head><title>Just a moment...</title></head><body><script src="/cdn-cgi/challenge-platform/h/b/orchestrate"></script></body></html>');
  },
  '/mentions-cloudflare': (_q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(html('We use Cloudflare', '<p>Just a moment... we explain Cloudflare challenges here.</p>')); },
  '/soft404': (_q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(html('Page not found')); },
  '/members': (_q, r) => { r.writeHead(302, { location: '/login?next=/members' }); r.end(); },
  '/login': (_q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(html('Sign in', '<form><input name="u"><input type="password" name="p"></form>')); },
  '/start-shop': (_q, r) => { r.writeHead(301, { location: '/shop' }); r.end(); },
  '/shop': (_q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(html('Shop', '<header><form><input type="password"></form></header>' + LONG_TEXT)); },
  '/gzip': (_q, r) => { r.writeHead(200, { 'content-type': 'text/html', 'content-encoding': 'gzip' }); r.end(zlib.gzipSync(html('Compressed page'))); },
  '/big': (_q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(html('Big', 'x'.repeat(5000))); },
  '/latin1': (_q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=iso-8859-1' }); r.end(Buffer.from(html('Café'), 'latin1')); },
  '/hang': () => { /* never answers */ },
  // Meta refresh redirects
  '/meta-refresh': (_q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end('<html><head><meta http-equiv="refresh" content="0; url=/ok"></head><body></body></html>'); },
  '/meta-refresh-quoted': (_q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(`<html><head><META HTTP-EQUIV='Refresh' CONTENT="3;URL='/ok'"></head><body>Moving…</body></html>`); },
  '/meta-refresh-slow': (_q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(html('Countdown', '<meta http-equiv="refresh" content="30; url=/ok">')); },
  '/meta-refresh-noscript': (_q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(html('App', '<noscript><meta http-equiv="refresh" content="0; url=/no-js"></noscript>')); },
  '/meta-refresh-self': (_q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(html('Live scores', '<meta http-equiv="refresh" content="5">')); },
  '/meta-loop-a': (_q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end('<meta http-equiv="refresh" content="0;url=/meta-loop-b">'); },
  '/meta-loop-b': (_q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end('<meta http-equiv="refresh" content="0;url=/meta-loop-a">'); },
  '/meta-to-404': (_q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end('<meta http-equiv="refresh" content="0;url=/404">'); },
  '/meta-to-private': (_q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end('<meta http-equiv="refresh" content="0;url=http://169.254.169.254/">'); },
  // https page redirecting to an http one (served by the secure server, pointing at the plain one)
  '/to-http': (_q, r) => { r.writeHead(301, { location: `${base}/ok` }); r.end(); },
};
for (let i = 1; i <= 12; i++) routes[`/chain/${i}`] = (_q, r) => { r.writeHead(302, { location: i === 1 ? '/ok' : `/chain/${i - 1}` }); r.end(); };

const handler: Handler = (req, res) => {
  const path = (req.url ?? '/').split('?')[0];
  (routes[path] ?? ((_q, r) => { r.writeHead(404); r.end(); }))(req, res);
};

let server: http.Server;
let secure: https.Server;
let base = '';
let secureBase = '';
let closedPort = 0;
const opts: PreflightOptions = { allowPrivate: true, retryDelayMs: 10, timeoutMs: 2000, connectTimeoutMs: 1000 };

const listen = (s: http.Server | https.Server) => new Promise<number>((ok) => s.listen(0, '127.0.0.1', () => ok((s.address() as AddressInfo).port)));

before(async () => {
  server = http.createServer(handler);
  base = `http://127.0.0.1:${await listen(server)}`;
  const dir = new URL('./fixtures/', import.meta.url);
  secure = https.createServer({ key: fs.readFileSync(new URL('self-signed.key', dir)), cert: fs.readFileSync(new URL('self-signed.crt', dir)) }, handler);
  secureBase = `https://127.0.0.1:${await listen(secure)}`;
  const tmp = http.createServer();
  closedPort = await listen(tmp);
  await new Promise((ok) => tmp.close(ok));
});
after(() => { server.closeAllConnections(); server.close(); secure.closeAllConnections(); secure.close(); });

const run = (path: string, extra: PreflightOptions = {}) => checkTestable(base + path, { ...opts, ...extra });
function notTestable(r: Awaited<ReturnType<typeof checkTestable>>) {
  assert.equal(r.testable, false, r.testable ? `expected not testable, got testable` : '');
  if (r.testable) throw new Error('unreachable');
  return r;
}
function testable(r: Awaited<ReturnType<typeof checkTestable>>) {
  if (!r.testable) assert.fail(`expected testable, got: ${r.reason} – ${r.message}`);
  return r;
}

// ---- address checks (no network) ----
test('addresses: https:// is added, fragments dropped', () => {
  const n = normaliseUrl('example.com/page#top');
  assert.ok('url' in n && n.url.href === 'https://example.com/page');
  const p = normaliseUrl('example.com:8080/x');
  assert.ok('url' in p && p.url.href === 'https://example.com:8080/x');
});
test('addresses: invalid, unsupported and private ones are refused', async () => {
  for (const [input, reason] of [
    ['', 'invalid-url'], ['not a url', 'invalid-url'], ['myserver', 'invalid-url'], ['intranet', 'private-address'], ['http://user:pw@example.com', 'invalid-url'],
    ['ftp://example.com/file', 'unsupported-scheme'], ['javascript:alert(1)', 'unsupported-scheme'],
    ['http://localhost:3000', 'private-address'], ['http://127.0.0.1/', 'private-address'], ['10.0.0.5', 'private-address'],
    ['http://169.254.169.254/latest/meta-data', 'private-address'], ['http://[::1]/', 'private-address'], ['http://printer.local', 'private-address'],
  ] as const) {
    const r = notTestable(await checkTestable(input));
    assert.equal(r.reason, reason, `${input} -> ${r.reason}`);
  }
  assert.ok('problem' in normaliseUrl('x'.repeat(2050) + '.com'));
});
test('addresses: private IP ranges', () => {
  for (const ip of ['10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.1.1', '127.0.0.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', 'fd00::1', 'fe80::1', '::ffff:10.0.0.1'])
    assert.equal(isPrivateIp(ip), true, ip);
  for (const ip of ['8.8.8.8', '1.1.1.1', '172.32.0.1', '2606:4700::1111', '::ffff:8.8.8.8'])
    assert.equal(isPrivateIp(ip), false, ip);
});

// ---- testable pages ----
test('200 HTML page is testable and the page is handed over', async () => {
  const r = testable(await run('/ok'));
  assert.equal(r.page.status, 200);
  assert.match(r.page.html, /Fine page/);
  assert.deepEqual(r.warnings, []);
  assert.equal(r.page.certificateValid, null);
});
test('redirects are followed and recorded', async () => {
  const r = testable(await run('/redirect'));
  assert.equal(r.page.finalUrl, base + '/ok');
  assert.equal(r.page.redirects.length, 1);
  assert.equal(r.page.redirects[0].status, 301);
});
test('gzip pages, pages without a content type, and latin-1 pages are read', async () => {
  assert.match(testable(await run('/gzip')).page.html, /Compressed page/);
  testable(await run('/no-type-html'));
  assert.match(testable(await run('/latin1')).page.html, /Café/);
});
test('a JavaScript-only page (empty body, scripts) is still testable', async () => { testable(await run('/spa')); });
test('a page that only mentions Cloudflare is not treated as blocked', async () => { testable(await run('/mentions-cloudflare')); });
test('a long page with a login box in its header is testable', async () => { testable(await run('/start-shop')); });
test('the login page itself, when typed directly, is testable', async () => { testable(await run('/login')); });

// ---- warnings ----
test('invalid SSL certificate: tested anyway, with a warning', async () => {
  const r = testable(await checkTestable(secureBase + '/ok', opts));
  assert.equal(r.page.certificateValid, false);
  assert.equal(r.warnings[0]?.code, 'ssl-invalid');
  assert.match(r.warnings[0].message, /self-signed/);
});
test('soft 404: tested, with a warning', async () => {
  const r = testable(await run('/soft404'));
  assert.equal(r.warnings[0]?.code, 'soft-404');
});

// ---- not testable: status codes ----
for (const [path, code, words] of [
  ['/404', 404, /404 \(Not Found\) and cannot be tested/],
  ['/410', 410, /410 \(Gone\)/],
  ['/500', 500, /500 \(Internal Server Error\)/],
  ['/429', 429, /try again later/],
  ['/401', 401, /needs a login/],
  ['/403', 403, /refused access/],
  ['/999', 999, /returned a 999 and cannot be tested/],
] as const) {
  test(`status ${code} is not testable`, async () => {
    const r = notTestable(await run(path));
    assert.equal(r.reason, 'http-status');
    assert.equal(r.status, code);
    assert.match(r.message, words);
  });
}
test('503 mentions the Retry-After wait', async () => {
  const r = notTestable(await run('/503'));
  assert.match(r.message, /Service Unavailable.*try again in 2 minutes/);
});
test('502 is retried once before giving up', async () => {
  hits502 = 0;
  notTestable(await run('/502'));
  assert.equal(hits502, 2);
});
test('204 No Content is not testable', async () => { assert.equal(notTestable(await run('/204')).reason, 'no-content'); });
test('a redirect to a 404 names the final address', async () => {
  const r = notTestable(await run('/redirect-to-404'));
  assert.match(r.message, /^This URL redirects to .*\/404\. This URL returned a 404/);
  assert.equal(r.redirects.length, 1);
});

// ---- not testable: redirects ----
test('redirect loop', async () => { assert.equal(notTestable(await run('/loop-a')).reason, 'redirect-loop'); });
test('more than 10 redirects', async () => { assert.equal(notTestable(await run('/chain/12')).reason, 'too-many-redirects'); });
test('10 redirects are still followed', async () => { testable(await run('/chain/10')); });
test('redirect without Location', async () => { assert.equal(notTestable(await run('/no-location')).reason, 'redirect-without-location'); });
test('redirect to a non-web address', async () => { assert.equal(notTestable(await run('/redirect-ftp')).reason, 'redirect-not-allowed'); });
test('redirect to a login page', async () => {
  const r = notTestable(await run('/members'));
  assert.equal(r.reason, 'login-required');
  assert.match(r.message, /needs a login/);
});

// ---- not testable: content ----
test('PDF and JSON are not web pages', async () => {
  assert.match(notTestable(await run('/pdf')).message, /is a PDF file, not a web page/);
  assert.match(notTestable(await run('/json')).message, /is a JSON file/);
});
test('empty pages', async () => {
  assert.equal(notTestable(await run('/empty')).reason, 'empty-page');
  assert.equal(notTestable(await run('/blank-body')).reason, 'empty-page');
});
test('Cloudflare challenge page is reported as blocked', async () => {
  const r = notTestable(await run('/cloudflare'));
  assert.equal(r.reason, 'blocked');
  assert.match(r.message, /Cloudflare/);
});
test('pages over the size limit', async () => { assert.equal(notTestable(await run('/big', { maxBytes: 1000 })).reason, 'too-large'); });

// ---- not testable: network ----
test('a server that never answers times out (after one retry)', async () => {
  const t = Date.now();
  const r = notTestable(await run('/hang', { timeoutMs: 200 }));
  assert.equal(r.reason, 'timeout');
  assert.ok(Date.now() - t >= 400, 'two attempts were made');
});
test('connection refused', async () => {
  assert.equal(notTestable(await checkTestable(`http://127.0.0.1:${closedPort}/`, opts)).reason, 'connection-refused');
});
test('a domain that does not exist', async () => {
  const r = notTestable(await checkTestable('https://no-such-site.webqa-test.invalid/', { retryDelayMs: 10 }));
  assert.ok(r.reason === 'dns-not-found' || r.reason === 'dns-failed', r.reason);
});

// ---- what the visitor types: tidying and refusing (no network) ----
test('addresses: typos in the scheme are repaired', () => {
  for (const input of ['https//example.com/x', 'https:/example.com/x', 'https:///example.com/x', 'https;//example.com/x', 'htps://example.com/x', 'HTTPS://example.com/x', 'https://https://example.com/x']) {
    const n = normaliseUrl(input);
    assert.ok('url' in n && n.url.href === 'https://example.com/x', `${input} -> ${'url' in n ? n.url.href : n.problem}`);
  }
  for (const input of ['http//example.com/x', 'htp://example.com/x', 'http:/example.com/x']) {
    const n = normaliseUrl(input);
    assert.ok('url' in n && n.url.href === 'http://example.com/x', `${input} -> ${'url' in n ? n.url.href : n.problem}`);
  }
});
test('addresses: copy-paste leftovers are removed', () => {
  for (const input of ['"example.com"', "'example.com'", '<https://example.com>', '(example.com)', '\u201Cexample.com\u201D', '"example.com",', 'example.com;', '\u200Bexample.com\uFEFF', '  example.com  ', '\texample.com\n', 'exam\u00ADple.com']) {
    const n = normaliseUrl(input);
    assert.ok('url' in n && n.url.href === 'https://example.com/', `${JSON.stringify(input)} -> ${'url' in n ? n.url.href : n.problem}`);
  }
});
test('addresses: whether a scheme was typed is known (for the http fallback)', () => {
  const a = normaliseUrl('example.com'); const b = normaliseUrl('https://example.com'); const c = normaliseUrl('http://example.com');
  assert.ok('url' in a && a.typedScheme === false);
  assert.ok('url' in b && b.typedScheme === true);
  assert.ok('url' in c && c.typedScheme === true && c.url.protocol === 'http:');
});
test('addresses: several URLs, emails, bad domains and mail/SSH ports are refused with their own reason', () => {
  for (const [input, reason] of [
    ['example.com example.org', 'multiple-urls'], ['https://a.com\nhttps://b.com', 'multiple-urls'], ['www.a.com, www.b.com', 'multiple-urls'],
    ['info@example.com', 'email-address'], ['first.last@sub.example.co.uk', 'email-address'],
    ['exa_mple..com', 'invalid-host'], ['-example.com', 'invalid-host'], ['example-.com', 'invalid-host'], ['example.c0m', 'invalid-host'],
    ['example.c', 'invalid-host'], [`${'a'.repeat(64)}.com`, 'invalid-host'], [`${'abcdefghij.'.repeat(24)}com`, 'invalid-host'], ['exa$mple.com', 'invalid-host'],
    ['example.com:25', 'port-not-allowed'], ['http://example.com:22/', 'port-not-allowed'], ['https://example.com:6667', 'port-not-allowed'],
    ['mailto:info@example.com', 'unsupported-scheme'], ['file:///etc/passwd', 'unsupported-scheme'], ['data:text/html,hi', 'unsupported-scheme'],
  ] as const) {
    const n = normaliseUrl(input);
    assert.ok('problem' in n && n.problem === reason, `${JSON.stringify(input)} -> ${'problem' in n ? n.problem : n.url.href}`);
  }
});
test('addresses: real-world addresses that must stay accepted', () => {
  for (const [input, href] of [
    ['münchen.de', 'https://xn--mnchen-3ya.de/'], ['my_sub.example.com', 'https://my_sub.example.com/'], ['example.com.', 'https://example.com./'],
    ['example.co.uk/a b', 'https://example.co.uk/a%20b'], ['shop.example.com/page?x=1&y=2', 'https://shop.example.com/page?x=1&y=2'],
    ['example.com:8443/x', 'https://example.com:8443/x'], ['example.photography', 'https://example.photography/'], ['xn--80ak6aa92e.com', 'https://xn--80ak6aa92e.com/'],
    ['8.8.8.8', 'https://8.8.8.8/'], ['www.example.com', 'https://www.example.com/'],
  ] as const) {
    const n = normaliseUrl(input);
    assert.ok('url' in n && n.url.href === href, `${input} -> ${'url' in n ? n.url.href : n.problem}`);
  }
});
test('the visitor sees a message for each new reason', async () => {
  assert.match(notTestable(await checkTestable('a.com b.com', opts)).message, /one URL at a time/);
  assert.match(notTestable(await checkTestable('info@example.com', opts)).message, /email address/);
  assert.match(notTestable(await checkTestable('example.c0m', opts)).message, /example\.c0m.*not a valid domain/);
  assert.match(notTestable(await checkTestable('example.com:25', opts)).message, /Port 25/);
});

// ---- redirects: the page tested is the one the URL ends up on ----
test('after an HTTP redirect the final page is tested and both addresses are kept', async () => {
  const r = testable(await run('/redirect'));
  assert.equal(r.page.requestedUrl, `${base}/redirect`);
  assert.equal(r.page.finalUrl, `${base}/ok`);
  assert.match(r.page.html, /Fine page/);
});
test('meta refresh redirects are followed (0 to 5 seconds), with a warning', async () => {
  for (const path of ['/meta-refresh', '/meta-refresh-quoted']) {
    const r = testable(await run(path));
    assert.equal(r.page.finalUrl, `${base}/ok`, path);
    assert.equal(r.page.redirects.length, 1);
    assert.equal(r.page.redirects[0].via, 'meta-refresh');
    assert.ok(r.warnings.some((w) => w.code === 'meta-refresh'), path);
  }
});
test('meta refresh that is not a redirect: slow countdown, noscript fallback, self reload', async () => {
  for (const path of ['/meta-refresh-slow', '/meta-refresh-noscript', '/meta-refresh-self']) {
    const r = testable(await run(path));
    assert.equal(r.page.finalUrl, `${base}${path}`, path);
    assert.equal(r.page.redirects.length, 0, path);
  }
});
test('meta refresh redirects get the same safety checks as HTTP ones', async () => {
  assert.equal(notTestable(await run('/meta-loop-a')).reason, 'redirect-loop');
  const r = notTestable(await run('/meta-to-404'));
  assert.equal(r.reason, 'http-status');
  assert.match(r.message, /redirects to .*\/404.*404/);
  assert.equal(notTestable(await checkTestable(`${base}/meta-to-private`, { ...opts, allowPrivate: false })).reason, 'private-address');
});
test('https -> http redirect is tested with an insecure-redirect warning', async () => {
  const r = testable(await checkTestable(`${secureBase}/to-http`, opts));
  assert.equal(r.page.finalUrl, `${base}/ok`);
  assert.ok(r.warnings.some((w) => w.code === 'insecure-redirect'));
});
test('no scheme typed and no https: the http:// page is tested, with a warning', async () => {
  const host = base.replace('http://', ''); // 127.0.0.1:port, a plain http server: https fails there
  const r = testable(await checkTestable(`${host}/ok`, opts));
  assert.equal(r.page.requestedUrl, `${base}/ok`);
  assert.equal(r.page.finalUrl, `${base}/ok`);
  assert.equal(r.page.certificateValid, null);
  assert.ok(r.warnings.some((w) => w.code === 'http-fallback'));
});
test('https:// typed explicitly: no fallback to http', async () => {
  const host = base.replace('http://', '');
  assert.equal(notTestable(await checkTestable(`https://${host}/ok`, opts)).reason, 'tls-error');
});
