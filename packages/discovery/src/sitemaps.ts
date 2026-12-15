// Reading XML sitemaps for URL discovery. Spec: ./README.md, step 3.
// Handles sitemap index files, gzipped sitemaps (.xml.gz) and plain-text sitemaps (one URL per line).
// Only <url><loc> counts; <image:loc>, <video:loc> and other extensions are ignored.
import zlib from 'node:zlib';
import { decodeEntities } from '@webqa/checks/html';

export const MAX_SITEMAP_BYTES = 50 * 1024 * 1024; // the sitemap standard's own maximum (uncompressed)

export type ParsedSitemap = { kind: 'index' | 'urlset' | 'text' | 'unknown'; locs: string[] };

/** Gunzips when the file starts with the gzip signature (servers often send .xml.gz without Content-Encoding). */
export function maybeGunzip(body: Buffer): Buffer {
  if (body.length > 2 && body[0] === 0x1f && body[1] === 0x8b) return zlib.gunzipSync(body, { maxOutputLength: MAX_SITEMAP_BYTES });
  return body;
}

const clean = (s: string) => decodeEntities(s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).trim();

export function parseSitemap(text: string): ParsedSitemap {
  const xml = text.replace(/<!--[\s\S]*?-->/g, '');
  if (/<sitemapindex[\s>]/i.test(xml)) {
    const locs = [...xml.matchAll(/<sitemap(?:\s[^>]*)?>([\s\S]*?)<\/sitemap>/gi)]
      .map((m) => /<loc>([\s\S]*?)<\/loc>/i.exec(m[1])?.[1])
      .filter((s): s is string => !!s)
      .map(clean)
      .filter(Boolean);
    return { kind: 'index', locs };
  }
  if (/<urlset[\s>]/i.test(xml)) {
    const locs = [...xml.matchAll(/<url(?:\s[^>]*)?>([\s\S]*?)<\/url>/gi)]
      .map((m) => /<loc>([\s\S]*?)<\/loc>/i.exec(m[1])?.[1])
      .filter((s): s is string => !!s)
      .map(clean)
      .filter(Boolean);
    return { kind: 'urlset', locs };
  }
  const trimmed = text.trimStart();
  if (!trimmed.startsWith('<')) {
    const locs = text.split(/\r\n|\r|\n/).map((l) => l.trim()).filter((l) => /^https?:\/\//i.test(l));
    if (locs.length) return { kind: 'text', locs };
  }
  return { kind: 'unknown', locs: [] };
}

/** Sitemap file names tried when robots.txt lists none (as version 1 did). */
export const COMMON_SITEMAPS = ['/sitemap.xml', '/sitemap_index.xml', '/sitemap-index.xml', '/sitemap1.xml'];
