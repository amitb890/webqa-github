// Finding the links in a page's HTML for URL discovery. Spec: ./README.md, step 4.
// Reads <a href>, <area href>, <link rel="canonical | alternate (hreflang) | next | prev">, <meta http-equiv="refresh">
// and <base href>. Links inside HTML comments, <script>, <style> and <template> are ignored.
import { decodeEntities } from '@webqa/checks/html';

export type PageLinks = {
  base: string | null; // <base href>, if any
  links: string[]; // raw hrefs, in page order (not yet resolved or cleaned)
  canonical: string | null;
  appShell: boolean; // scripts + an empty app container (<div id="root"></div> etc.)
};

const ATTR = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;

function attrs(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of text.matchAll(ATTR)) {
    const name = m[1].toLowerCase();
    if (!(name in out)) out[name] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  }
  return out;
}

const SKIP_HREF = /^\s*(?:#|mailto:|tel:|javascript:|data:|sms:|callto:|skype:|whatsapp:|ftp:|file:)/i;

export function extractLinks(html: string): PageLinks {
  const hasScript = /<script[\s>]/i.test(html);
  const visible = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|template)\b[\s\S]*?<\/\1\s*>/gi, ' ');

  let base: string | null = null;
  let canonical: string | null = null;
  const links: string[] = [];
  const add = (href: string | undefined) => {
    if (!href) return;
    const h = href.trim();
    if (h && !SKIP_HREF.test(h)) links.push(h);
  };

  for (const m of visible.matchAll(/<(a|area|link|base|meta)\b([^>]*)>/gi)) {
    const tag = m[1].toLowerCase();
    const a = attrs(m[2]);
    if (tag === 'a' || tag === 'area') add(a.href);
    else if (tag === 'base') { if (base === null && a.href) base = a.href.trim(); }
    else if (tag === 'link') {
      const rel = (a.rel ?? '').toLowerCase().split(/\s+/);
      if (rel.includes('canonical')) { if (canonical === null && a.href) canonical = a.href.trim(); add(a.href); }
      else if ((rel.includes('alternate') && a.hreflang) || rel.includes('next') || rel.includes('prev')) add(a.href);
    } else if (tag === 'meta' && (a['http-equiv'] ?? '').toLowerCase() === 'refresh') {
      const target = /url\s*=\s*['"]?([^'"]+)/i.exec(a.content ?? '')?.[1];
      add(target);
    }
  }

  const appShell = hasScript && /<div\b[^>]*\bid\s*=\s*["']?(root|app|__next|__nuxt)["']?[^>]*>\s*<\/div>/i.test(html);
  return { base, links, canonical, appShell };
}
