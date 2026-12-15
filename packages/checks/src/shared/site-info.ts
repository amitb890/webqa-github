// Site name and icon of a page, for the Google-style preview on the analysis page.
// Moved here from the version 2 API server (Code/Backend/api/server.ts).
import { readableHtml, decodeEntities, cleanText } from './html.ts';

export type SiteInfo = { siteName: string; favicon: string };

/** Value of a <meta> tag by name or property, e.g. "og:site_name". */
export function metaContent(html: string, key: string): string {
  const re = new RegExp(`<meta\\b[^>]*\\b(?:name|property)\\s*=\\s*["']?${key.replace(/[.:]/g, '\\$&')}["']?[^>]*>`, 'i');
  const tag = readableHtml(html).match(re)?.[0] ?? '';
  const content = tag.match(/\bcontent\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i);
  return content ? cleanText(decodeEntities(content[2] ?? content[3] ?? content[4] ?? '')) : '';
}

/** og:site_name / application-name, else the domain; the page's icon, else /favicon.ico. */
export function siteInfo(html: string, pageUrl: string): SiteInfo {
  const url = new URL(pageUrl);
  const siteName = metaContent(html, 'og:site_name') || metaContent(html, 'application-name') || url.hostname.replace(/^www\./, '');
  const link = [...readableHtml(html).matchAll(/<link\b[^>]*>/gi)].map((m) => m[0])
    .find((t) => /\brel\s*=\s*["']?[^"'>]*\bicon\b/i.test(t) && /\bhref\s*=/i.test(t));
  const href = link?.match(/\bhref\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i);
  let favicon = `${url.origin}/favicon.ico`;
  try { if (href) favicon = new URL(decodeEntities(href[2] ?? href[3] ?? href[4] ?? ''), url).href; } catch { /* keep the default */ }
  if (!/^https?:/.test(favicon)) favicon = `${url.origin}/favicon.ico`;
  return { siteName, favicon };
}
