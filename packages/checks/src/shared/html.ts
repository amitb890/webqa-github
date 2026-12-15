// Small, dependency-free helpers for reading a page's HTML. Shared by the tests.
// They are deliberately simple (regular expressions, not a full HTML parser) and only used for
// well-defined elements such as <title> and <h1>.

const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  ndash: '–', mdash: '—', hellip: '…', lsquo: '‘', rsquo: '’', sbquo: '‚', ldquo: '“', rdquo: '”', bdquo: '„',
  laquo: '«', raquo: '»', lsaquo: '‹', rsaquo: '›', middot: '·', bull: '•', vert: '|', verbar: '|', colon: ':',
  copy: '©', reg: '®', trade: '™', deg: '°', euro: '€', pound: '£', yen: '¥', cent: '¢', sect: '§', para: '¶',
  times: '×', divide: '÷', plusmn: '±', frac12: '½', frac14: '¼', frac34: '¾', shy: '­', zwj: '‍', zwnj: '‌',
  aacute: 'á', Aacute: 'Á', agrave: 'à', Agrave: 'À', acirc: 'â', Acirc: 'Â', auml: 'ä', Auml: 'Ä', atilde: 'ã', aring: 'å', aelig: 'æ',
  ccedil: 'ç', Ccedil: 'Ç', eacute: 'é', Eacute: 'É', egrave: 'è', Egrave: 'È', ecirc: 'ê', euml: 'ë',
  iacute: 'í', igrave: 'ì', icirc: 'î', iuml: 'ï', ntilde: 'ñ', Ntilde: 'Ñ',
  oacute: 'ó', Oacute: 'Ó', ograve: 'ò', ocirc: 'ô', ouml: 'ö', Ouml: 'Ö', otilde: 'õ', oslash: 'ø', szlig: 'ß',
  uacute: 'ú', Uacute: 'Ú', ugrave: 'ù', ucirc: 'û', uuml: 'ü', Uuml: 'Ü', yacute: 'ý', yuml: 'ÿ',
};

/** "&amp;" -> "&", "&#8211;" -> "–", "&#x2014;" -> "—". Unknown entities are left as they are. */
export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (all, code: string) => {
    if (code[0] === '#') {
      const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : all;
    }
    return NAMED[code] ?? NAMED[code.toLowerCase()] ?? all;
  });
}

/** Line breaks, tabs, non-breaking and other spaces -> one normal space; ends trimmed. */
export const cleanText = (text: string) => text.replace(/[\s  -​  　]+/g, ' ').trim();

/** Visible text of an HTML fragment: tags removed, entities decoded, spaces cleaned. */
export const fragmentText = (html: string) => cleanText(decodeEntities(html.replace(/<[^>]*>/g, ' ')));

/**
 * The page without the parts where tag names can appear but are not real elements:
 * comments, <script>, <style>, <noscript>, <template>, <textarea>, and <svg> (an SVG's own <title> is a picture label).
 */
export function readableHtml(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|template|textarea)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<svg\b[^>]*>[\s\S]*?<\/svg\s*>/gi, ' ');
}

/** Inner HTML of every <tag>…</tag> in order. */
export function allElements(html: string, tag: string): string[] {
  const re = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}\\s*>`, 'gi');
  return [...html.matchAll(re)].map((m) => m[1]);
}

/** Characters as a person sees them: "é", an emoji or a Japanese character each count as 1. */
const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
export const visibleLength = (text: string) => [...segmenter.segment(text)].length;

/**
 * Every <meta> tag whose name (or property) is `key`, in order, with its content decoded and cleaned.
 * `content` is null when the tag has no content attribute. Comments, scripts, templates and SVG are ignored.
 */
export function metaTags(html: string, key: string, attr: 'name' | 'property' = 'name'): { content: string | null }[] {
  const out: { content: string | null }[] = [];
  const nameRe = new RegExp(`\\b${attr}\\s*=\\s*(?:"\\s*${escapeRe(key)}\\s*"|'\\s*${escapeRe(key)}\\s*'|${escapeRe(key)}(?=[\\s/>]))`, 'i');
  for (const m of readableHtml(html).matchAll(/<meta\b[^>]*>/gi)) {
    const tag = m[0];
    if (!nameRe.test(tag)) continue;
    const c = tag.match(/\bcontent\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i);
    out.push({ content: c ? cleanText(decodeEntities(c[2] ?? c[3] ?? c[4] ?? '')) : null });
  }
  return out;
}
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The first paragraph of the page with at least `min` characters of text: a starting point for a description. */
export function firstParagraph(html: string, min = 60): string | null {
  const body = readableHtml(html).replace(/<(header|nav|footer|aside|form)\b[\s\S]*?<\/\1\s*>/gi, ' ');
  for (const p of allElements(body, 'p')) {
    const text = fragmentText(p);
    if (visibleLength(text) >= min) return text;
  }
  return null;
}
