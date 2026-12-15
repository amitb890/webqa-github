// Address rules for URL discovery: one address per page, "is it on the same site?", and the file
// extensions we never fetch. Spec: ./README.md, steps 5 and 6.

/** Extensions that are clearly not web pages. Such URLs are not fetched and not listed ("files skipped"). */
export const SKIP_EXTENSIONS = new Set(
  ('css js mjs map json xml rss atom txt csv pdf doc docx xls xlsx ppt pptx zip gz rar 7z tar jpg jpeg png gif ' +
    'webp avif svg ico bmp tif tiff mp3 wav ogg mp4 webm mov avi woff woff2 ttf otf eot exe dmg apk').split(' '),
);

/** Query parameters removed from every address: tracking and session ids. */
const DROP_PARAM = /^(utm_.+|gclid|fbclid|msclkid|dclid|mc_cid|mc_eid|_ga|_gl|yclid|phpsessid|jsessionid|sid)$/i;

/**
 * Resolves `href` against `base` and cleans it up: http(s) only, no user:password, no #fragment, no tracking or
 * session parameters, no empty "?". The URL class already lower-cases the scheme and host and drops default
 * ports. Path case, trailing slashes and the order of other parameters are kept as they are.
 */
export function cleanUrl(href: string, base?: string | URL): URL | null {
  let u: URL;
  try {
    u = new URL(href.trim(), base);
  } catch {
    return null;
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
  if (u.username || u.password || !u.hostname) return null;
  u.hash = '';
  if (/;jsessionid=/i.test(u.pathname)) u.pathname = u.pathname.replace(/;jsessionid=[^/;?]*/gi, '');
  // Filter the raw query text instead of rebuilding it with URLSearchParams, which would re-encode it.
  const kept = u.search.replace(/^\?/, '').split('&').filter((part) => {
    if (!part) return false;
    const key = part.split('=')[0];
    let name = key;
    try { name = decodeURIComponent(key.replace(/\+/g, ' ')); } catch { /* keep the raw name */ }
    return !DROP_PARAM.test(name);
  });
  u.search = kept.length ? '?' + kept.join('&') : '';
  return u;
}

/** The site a host belongs to: the host without a leading "www.". */
export const siteOf = (host: string) => host.toLowerCase().replace(/^www\./, '');

/** Same site: the site's host or www. + it. Subdomains and other sites are out of scope (agreed with Amit). */
export const inScope = (u: URL, site: string) => u.hostname === site || u.hostname === 'www.' + site;

/** True when the last path segment ends in an extension on the skip list. */
export function hasSkippedExtension(u: URL): boolean {
  const last = u.pathname.slice(u.pathname.lastIndexOf('/') + 1);
  const ext = /\.([a-z0-9]{1,5})$/i.exec(last)?.[1];
  return !!ext && SKIP_EXTENSIONS.has(ext.toLowerCase());
}

/** Content types that are web pages. A missing or generic type is checked again on the body (htmlKind). */
export function maybeHtmlType(contentType: string | undefined): boolean {
  const type = (contentType ?? '').split(';')[0].trim().toLowerCase();
  return !type || type === 'text/html' || type === 'application/xhtml+xml' || type === 'application/octet-stream' || type === 'text/plain';
}
