// Checks on a page that came back with a success status: is it a web page, is it empty, is it a
// security-check (bot challenge) page, is it a "soft 404", is it a login page we were redirected to.

/** text/html or XHTML. When the header is missing, look at the start of the body. */
export function htmlKind(contentType: string, body: Buffer): { html: true } | { html: false; kind: string } {
  const type = contentType.split(';')[0].trim().toLowerCase();
  if (type === 'text/html' || type === 'application/xhtml+xml') return { html: true };
  if (!type || type === 'application/octet-stream' || type === 'text/plain') {
    const start = body.subarray(0, 1024).toString('latin1').trimStart().toLowerCase();
    if (start.startsWith('<!doctype html') || start.startsWith('<html') || /<(head|body|title)[\s>]/.test(start)) return { html: true };
    if (start.startsWith('%pdf')) return { html: false, kind: 'PDF file' };
  }
  return { html: false, kind: fileKind(type) };
}

function fileKind(type: string): string {
  if (type === 'application/pdf') return 'PDF file';
  if (type.startsWith('image/')) return 'image';
  if (type.startsWith('video/')) return 'video';
  if (type.startsWith('audio/')) return 'audio file';
  if (type.includes('json')) return 'JSON file';
  if (type.includes('xml')) return 'XML file';
  if (type === 'text/plain') return 'plain text file';
  if (type === 'text/css') return 'CSS file';
  if (type.includes('javascript')) return 'JavaScript file';
  if (type.includes('zip') || type.includes('compressed') || type.includes('tar')) return 'compressed file';
  if (type.includes('font')) return 'font file';
  if (type.includes('msword') || type.includes('officedocument') || type.includes('opendocument')) return 'document file';
  return 'file';
}

/** Decodes the page using the charset from the header, else from <meta charset>, else UTF-8. */
export function decodeHtml(body: Buffer, contentType: string): string {
  let charset = /charset=["']?([\w.:-]+)/i.exec(contentType)?.[1];
  if (!charset) {
    const head = body.subarray(0, 4096).toString('latin1');
    charset = /<meta[^>]+charset=["']?([\w.:-]+)/i.exec(head)?.[1];
  }
  try {
    return new TextDecoder(charset || 'utf-8').decode(body);
  } catch {
    return new TextDecoder('utf-8').decode(body);
  }
}

/** Visible text of a page, roughly: scripts, styles and tags removed. */
export function visibleText(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Empty page: nothing in <body> and no title. A page whose content is drawn entirely by JavaScript
 * ("<div id=root></div>" + scripts) is NOT empty: the tests can still read its head and links.
 */
export function isEmptyPage(html: string): boolean {
  if (html.trim().length === 0) return true;
  const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1].trim();
  const hasScripts = /<script\b/i.test(html);
  const hasMeta = /<meta\b/i.test(html);
  return !title && !hasScripts && !hasMeta && visibleText(html).length === 0;
}

/**
 * Security-check pages from firewall and bot-protection services. Returns the service name, or null.
 * Matched by their own headers and page markers, so normal pages that merely mention a service are not caught.
 */
export function detectChallenge(status: number, headers: Record<string, string>, html: string): string | null {
  const h = (k: string) => headers[k] ?? '';
  const server = h('server').toLowerCase();
  const start = html.slice(0, 20000);

  // Cloudflare: "Just a moment...", managed challenge, "Attention Required!", turnstile interstitial.
  if (h('cf-mitigated').toLowerCase() === 'challenge') return 'Cloudflare';
  if ((server.includes('cloudflare') || h('cf-ray')) &&
      (/\/cdn-cgi\/challenge-platform\//.test(start) || /window\._cf_chl_opt/.test(start) ||
       /<title>\s*(Just a moment\.\.\.|Attention Required! \| Cloudflare)\s*<\/title>/i.test(start))) return 'Cloudflare';
  // Imperva / Incapsula
  if (/_Incapsula_Resource|incident_id=.*Incapsula/i.test(start) || (h('x-iinfo') && /Request unsuccessful\. Incapsula/i.test(start))) return 'Imperva';
  // Sucuri
  if (/Sucuri WebSite Firewall - (Access Denied|CloudProxy)/i.test(start) || (h('x-sucuri-block') !== '')) return 'Sucuri';
  // Akamai: plain "Access Denied" page with a reference number, served by AkamaiGHost
  if (server.includes('akamaighost') && status >= 400 && /<title>\s*Access Denied\s*<\/title>/i.test(start)) return 'Akamai';
  // DataDome
  if (h('x-datadome') || /captcha-delivery\.com|geo\.captcha-delivery/i.test(start)) {
    if (status >= 400 || /captcha-delivery\.com/i.test(start)) return 'DataDome';
  }
  // PerimeterX / HUMAN
  if (/px-captcha|_pxCaptcha|\/_px\d?\/captcha/i.test(start)) return 'PerimeterX';
  // AWS WAF challenge / captcha
  if (/^(challenge|captcha)$/i.test(h('x-amzn-waf-action'))) return 'AWS WAF';
  // Vercel bot protection
  if (h('x-vercel-mitigated').toLowerCase() === 'challenge') return 'Vercel';
  return null;
}

/** "Soft 404": the server says 200 but the page says it was not found. Looks at the title and the first heading. */
export function isSoft404(html: string): boolean {
  const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? '';
  const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1] ?? '';
  const text = `${title} | ${h1}`.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  return /\b404\b|page (was )?not found|not be found|page (does not|doesn't|doesn’t) exist|no longer (exists|available)|seite nicht gefunden|página no encontrada|page introuvable|pagina non trovata|pagina niet gevonden/i.test(text);
}

/**
 * Login page we were sent to by a redirect. True when the final address looks like a login address,
 * or the page is a short page with a password box, and the address the visitor typed was not itself a login page.
 */
export function isLoginRedirect(startUrl: URL, finalUrl: URL, html: string): boolean {
  if (startUrl.href === finalUrl.href) return false;
  const loginPath = /(^|\/)(log-?in|sign-?in|signin|auth(enticate)?|sso|account\/login|wp-login\.php|users?\/sign_in|session(s)?\/new)(\/|\.|\?|$)/i;
  if (loginPath.test(startUrl.pathname)) return false; // the visitor asked for the login page itself
  const looksLikeLogin = loginPath.test(finalUrl.pathname) || /[?&](redirect_to|return_?to|returnUrl|next|continue)=/i.test(finalUrl.search);
  // A password box alone is not enough (many sites have a small login form in the header), so the page
  // must also be short: a login screen, not a full page with a login box on the side.
  const hasPassword = /<input\b[^>]*type=["']?password/i.test(html);
  const shortPage = visibleText(html).length < 1500;
  return looksLikeLogin || (hasPassword && shortPage && finalUrl.pathname !== startUrl.pathname);
}

/**
 * The address a page sends the visitor to with <meta http-equiv="refresh" content="N; url=...">, when it does
 * so within 5 seconds (a longer wait is a page with a countdown, which is tested as it is). Meta tags inside
 * <noscript> are ignored: those are fallbacks for visitors without JavaScript, not redirects.
 */
export function metaRefreshTarget(contentType: string, body: Buffer): string | null {
  if (!htmlKind(contentType, body).html) return null;
  const html = decodeHtml(body.subarray(0, 64 * 1024), contentType).replace(/<noscript[\s\S]*?<\/noscript>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    if (!/http-equiv\s*=\s*["']?\s*refresh\b/i.test(tag)) continue;
    const content = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const value = (content?.[1] ?? content?.[2] ?? content?.[3] ?? '').trim();
    const m = value.match(/^(\d+(?:\.\d+)?)?\s*[;,]?\s*(?:url\s*=\s*)?(.*)$/i);
    if (!m) continue;
    const delay = m[1] === undefined ? 0 : Number(m[1]);
    const target = m[2].trim().replace(/^(["'])(.*)\1$/, '$2').trim();
    if (target && delay <= 5) return target.replace(/&amp;/g, '&');
  }
  return null;
}
