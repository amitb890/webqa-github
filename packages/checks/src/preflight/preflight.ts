// checkTestable(url): runs before any test and decides whether a URL can be tested.
// Spec: ./README.md. Agreed with Amit 2026-11-14.
//
//   const r = await checkTestable('example.com/page');
//   if (r.testable) runTests(r.page)            // r.page = the fetched page, shared by all 39 tests
//   else show(r.message)                        // e.g. "This URL returned a 404 (Not Found) and cannot be tested."
import net from 'node:net';
import { normaliseUrl } from './address.ts';
import { requestOnce, NetError, describeCertCode, type RawResponse, type RequestOptions } from './net.ts';
import { htmlKind, decodeHtml, isEmptyPage, detectChallenge, isSoft404, isLoginRedirect, metaRefreshTarget } from './detect.ts';
import { statusMessage, reasonMessage, warningMessage, redirectNote, type ReasonCode, type WarningCode } from './messages.ts';

/** One redirect. `via: 'meta-refresh'` when the page itself redirected with <meta http-equiv="refresh"> (status is then the page's 200). */
export type Hop = { url: string; status: number; location?: string; via?: 'meta-refresh' };

export type Warning = { code: WarningCode; message: string; detail?: string };

/** The fetched page, handed to the tests so nobody fetches it twice. */
export type FetchedPage = {
  requestedUrl: string; // what the visitor typed, tidied (https:// added if missing)
  finalUrl: string; // after redirects
  status: number;
  statusText: string;
  headers: Record<string, string>;
  contentType: string;
  html: string; // decoded text of the page
  bytes: number;
  redirects: Hop[]; // every redirect hop, in order (empty when there was none)
  ip: string;
  certificateValid: boolean | null; // null for http:// pages
  timeMs: number;
};

export type PreflightResult =
  | { testable: true; message: null; warnings: Warning[]; page: FetchedPage }
  | {
      testable: false;
      reason: ReasonCode;
      message: string; // shown to the visitor
      detail?: string; // technical detail for logs and the admin, not for the visitor
      requestedUrl: string;
      finalUrl?: string;
      status?: number;
      redirects: Hop[];
      timeMs: number;
    };

export type PreflightOptions = Partial<Omit<RequestOptions, 'insecure' | 'readBody'>> & {
  maxRedirects?: number;
  retryDelayMs?: number; // wait before the one retry (timeouts, 502, 503, 504)
};

export const DEFAULTS = {
  timeoutMs: 30_000,
  connectTimeoutMs: 10_000,
  maxBytes: 10 * 1024 * 1024,
  userAgent: 'Mozilla/5.0 (compatible; WebQA/2.0; +https://webqa.co)',
  allowPrivate: false,
  maxRedirects: 10,
  retryDelayMs: 2_000,
};

const RETRY_STATUS = new Set([502, 503, 504]);
const REDIRECT_STATUS = new Set([301, 302, 303, 307, 308]);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const isIpHost = (host: string) => net.isIP(host.replace(/^\[|\]$/g, '')) !== 0;
/** True when a meta refresh points back at the page itself (an auto-reloading page, not a redirect). */
function sameAfterResolve(target: string, current: URL): boolean {
  try { const t = new URL(target, current); t.hash = ''; return t.href === current.href; } catch { return false; }
}

export async function checkTestable(input: string, options: PreflightOptions = {}): Promise<PreflightResult> {
  const o = { ...DEFAULTS, ...options };
  const started = Date.now();
  const redirects: Hop[] = [];

  const norm = normaliseUrl(input, o.allowPrivate);
  if ('problem' in norm) {
    const shown = norm.problem === 'unsupported-scheme' || norm.problem === 'invalid-host' || norm.problem === 'port-not-allowed';
    return fail(norm.problem, reasonMessage(norm.problem, shown ? norm.detail : ''), norm.detail);
  }
  let startUrl = norm.url;
  let fellBackToHttp = false;
  let metaRefreshTo = '';

  let current = startUrl;
  let certificateValid: boolean | null = startUrl.protocol === 'https:' ? true : null;
  let certProblem = ''; // plain-language certificate problem, for the warning
  let certProblemHost = ''; // host whose certificate failed: later requests to it skip the check
  const seen = new Set<string>([current.href]);
  let res: RawResponse;

  // Follow redirects one hop at a time, checking every target.
  for (;;) {
    let got = await fetchWithRetry(current);
    if ('error' in got && !redirects.length && current.href === startUrl.href) {
      // Fallbacks for the address as typed (never for redirect targets):
      const reason = got.error.testable ? '' : got.error.reason;
      // "example.com" typed without a scheme and the site has no working https -> its http:// page, as browsers do.
      if (!norm.typedScheme && current.protocol === 'https:' && (reason === 'connection-refused' || reason === 'tls-error' || reason === 'connection-reset')) {
        const http = new URL(current.href);
        http.protocol = 'http:';
        const again = await fetchWithRetry(http);
        if (!('error' in again)) { got = again; current = http; startUrl = http; fellBackToHttp = true; seen.add(http.href); certificateValid = null; }
      }
      // "example.com" whose bare domain does not exist while www.example.com does.
      else if (reason === 'dns-not-found' && !/^www\./i.test(current.hostname) && !isIpHost(current.hostname)) {
        const www = new URL(current.href);
        www.hostname = 'www.' + www.hostname;
        const again = await fetchWithRetry(www);
        if (!('error' in again)) { got = again; current = www; startUrl = www; seen.add(www.href); }
      }
    }
    if ('error' in got) return got.error;
    const r = got.res;
    let location: string | undefined;
    let via: Hop['via'];
    if (REDIRECT_STATUS.has(r.status) || (r.status === 300 && r.headers.location)) {
      location = r.headers.location;
    } else {
      // A page that only sends the visitor on with <meta http-equiv="refresh" content="0; url=..."> (5 s or less)
      // is a redirect too: browsers and search engines follow it, so the page it leads to is the one tested.
      const target = r.status >= 200 && r.status < 300 ? metaRefreshTarget(r.headers['content-type'] ?? '', r.body) : null;
      if (target && sameAfterResolve(target, current)) { res = r; break; }
      if (!target) { res = r; break; }
      location = target;
      via = 'meta-refresh';
    }
    redirects.push(via ? { url: current.href, status: r.status, location, via } : { url: current.href, status: r.status, location });
    if (!location) return fail('redirect-without-location', reasonMessage('redirect-without-location'), `${r.status} without Location`, current.href, r.status);
    let next: URL;
    try {
      next = new URL(location, current);
    } catch {
      return fail('redirect-not-allowed', reasonMessage('redirect-not-allowed'), `bad Location: ${location}`, current.href, r.status);
    }
    const checked = normaliseUrl(next.href, o.allowPrivate);
    if ('problem' in checked) return fail('redirect-not-allowed', reasonMessage('redirect-not-allowed'), `${checked.problem}: ${next.href}`, next.href, r.status);
    next = checked.url;
    if (seen.has(next.href)) return fail('redirect-loop', reasonMessage('redirect-loop'), `back to ${next.href}`, next.href, r.status);
    if (redirects.length > o.maxRedirects) return fail('too-many-redirects', reasonMessage('too-many-redirects'), `${redirects.length} hops`, next.href, r.status);
    seen.add(next.href);
    if (next.protocol === 'https:' && certificateValid === null) certificateValid = true;
    if (via) metaRefreshTo = next.href;
    current = next;
  }

  // We have the final response.
  const finalUrl = new URL(res.url);
  const note = redirects.length ? redirectNote(finalUrl.href) : '';
  const contentType = res.headers['content-type'] ?? '';
  const html = decodeHtml(res.body, contentType);

  // A security-check page can come with 200, 403 or 503, so look for it before judging the status.
  const challenge = detectChallenge(res.status, res.headers, html);
  if (challenge) return fail('blocked', note + reasonMessage('blocked', challenge), `${challenge}, status ${res.status}`, res.url, res.status);

  if (res.status >= 400 || res.status < 200 || res.status >= 600 || (res.status >= 300 && res.status < 400)) {
    return fail('http-status', note + statusMessage(res.status, res.headers['retry-after']), `${res.status} ${res.statusText}`, res.url, res.status);
  }
  if (res.status === 204 || res.status === 205) return fail('no-content', note + reasonMessage('no-content'), `${res.status}`, res.url, res.status);

  const kind = htmlKind(contentType, res.body);
  if (!kind.html) return fail('not-html', note + reasonMessage('not-html', kind.kind), contentType || 'no content type', res.url, res.status);
  if (isEmptyPage(html)) return fail('empty-page', note + reasonMessage('empty-page'), `${res.body.length} bytes`, res.url, res.status);
  if (isLoginRedirect(startUrl, finalUrl, html)) return fail('login-required', note + reasonMessage('login-required'), `redirected to ${finalUrl.href}`, res.url, res.status);

  const warnings: Warning[] = [];
  // (cast: TypeScript cannot see that requestWithCert sets certificateValid to false)
  if ((certificateValid as boolean | null) === false) warnings.push({ code: 'ssl-invalid', message: warningMessage('ssl-invalid', certProblem), detail: certProblem });
  if (isSoft404(html)) warnings.push({ code: 'soft-404', message: warningMessage('soft-404') });
  if (fellBackToHttp) warnings.push({ code: 'http-fallback', message: warningMessage('http-fallback') });
  if (metaRefreshTo) warnings.push({ code: 'meta-refresh', message: warningMessage('meta-refresh', metaRefreshTo) });
  // Secure address sending the visitor to an insecure one (on any hop).
  if (finalUrl.protocol === 'http:' && (startUrl.protocol === 'https:' || redirects.some((h) => h.url.startsWith('https:')))) {
    warnings.push({ code: 'insecure-redirect', message: warningMessage('insecure-redirect') });
  }

  return {
    testable: true,
    message: null,
    warnings,
    page: {
      requestedUrl: startUrl.href,
      finalUrl: res.url,
      status: res.status,
      statusText: res.statusText,
      headers: res.headers,
      contentType,
      html,
      bytes: res.body.length,
      redirects,
      ip: res.ip,
      certificateValid,
      timeMs: Date.now() - started,
    },
  };

  // ---- helpers (closures over this run's state) ----

  function fail(reason: ReasonCode, message: string, detail?: string, finalUrl?: string, status?: number): PreflightResult {
    return { testable: false, reason, message, detail, requestedUrl: startUrlHref(), finalUrl, status, redirects, timeMs: Date.now() - started };
  }
  function startUrlHref() {
    const n = normaliseUrl(input, o.allowPrivate);
    return 'url' in n ? n.url.href : (input ?? '').trim();
  }

  /** One request with: retry without certificate check on a bad certificate, and one retry on temporary failures. */
  async function fetchWithRetry(url: URL): Promise<{ res: RawResponse } | { error: PreflightResult }> {
    // Attempt 1; on a temporary problem wait and make attempt 2, whose answer is final.
    for (let attempt = 1; ; attempt++) {
      try {
        const res = await requestWithCert(url);
        if (attempt === 1 && RETRY_STATUS.has(res.status)) { await sleep(o.retryDelayMs); continue; }
        return { res };
      } catch (e) {
        const err = e instanceof NetError ? e : new NetError('connection-reset', String(e));
        if (attempt === 1 && (err.code === 'timeout' || err.code === 'connection-reset' || err.code === 'dns-failed')) { await sleep(o.retryDelayMs); continue; }
        const note = redirects.length ? redirectNote(url.href) : '';
        const code = err.code === 'cert-invalid' ? 'tls-error' : err.code; // cert problems are retried in requestWithCert
        return { error: fail(code, note + reasonMessage(code), err.detail, url.href) };
      }
    }
  }

  async function requestWithCert(url: URL): Promise<RawResponse> {
    // The body of redirects is read too (it is small and capped), so every page is fetched only once.
    const base = { timeoutMs: o.timeoutMs, connectTimeoutMs: o.connectTimeoutMs, maxBytes: o.maxBytes, userAgent: o.userAgent, allowPrivate: o.allowPrivate, readBody: true };
    const insecure = url.protocol === 'https:' && certificateValid === false && certProblemHost === url.host;
    try {
      return await requestOnce(url, { ...base, insecure });
    } catch (e) {
      if (e instanceof NetError && e.code === 'cert-invalid' && url.protocol === 'https:') {
        // Agreed with Amit: test the page anyway, warn, and the SSL test reports the problem.
        certificateValid = false;
        certProblem = describeCertCode(e.detail);
        certProblemHost = url.host;
        return await requestOnce(url, { ...base, insecure: true });
      }
      throw e;
    }
  }
}

