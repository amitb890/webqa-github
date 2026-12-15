// Support articles (https://webqa.co/support). One JSON file per article in src/content/support/, categories in
// src/content/support-categories.json. Edit those files to change the help centre.
// TODO backend: once the admin CMS saves to the database, read from there instead (same shape).
//
// Addresses:  /support                  help centre home
//             /support/<category-slug>  one category
//             /support/<article-slug>   one article
//             /support/search?q=...     search results (searched on the server)
import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import categoryList from '@/content/support-categories.json';

export type SupportArticle = {
  slug: string;
  category: string; // category slug
  title: string;
  excerpt: string;
  tags: string[];
  sample?: boolean; // true = placeholder text: page shows a notice and is hidden from search engines
  status: 'published' | 'draft';
  updated: string;
  html: string;
  faqs: { q: string; a: string }[];
};
export type SupportCategory = { slug: string; name: string; description: string; icon: string };

const DIR = path.join(process.cwd(), 'src/content/support');
export const supportCategories: SupportCategory[] = categoryList;
/** Every article, drafts included (the admin list), in file-name order. */
export const allSupportArticles: SupportArticle[] = fs.readdirSync(DIR)
  .filter((f) => f.endsWith('.json'))
  .sort()
  .map((f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')) as SupportArticle);
/** Published articles only, in file-name order within each category. */
export const supportArticles: SupportArticle[] = allSupportArticles.filter((a) => a.status === 'published');

/** Addresses under /support/ that are not articles or categories. */
export const RESERVED = ['search'];
{
  const seen = new Set<string>(RESERVED);
  for (const s of [...supportCategories.map((c) => c.slug), ...supportArticles.map((a) => a.slug)]) {
    if (seen.has(s)) throw new Error(`Two support pages want the same address: /support/${s}`);
    seen.add(s);
  }
}

export const supportUrl = (slug: string) => `/support/${slug}`;
export const categoryOf = (a: SupportArticle) => supportCategories.find((c) => c.slug === a.category)!;
export const inCategory = (slug: string) => supportArticles.filter((a) => a.category === slug);
export const supportSlugs = () => [...supportCategories.map((c) => c.slug), ...supportArticles.map((a) => a.slug)];

/** Up to n other articles: same category first. */
export const moreArticles = (a: SupportArticle, n = 3) =>
  [...inCategory(a.category), ...supportArticles.filter((x) => x.category !== a.category)].filter((x) => x.slug !== a.slug).slice(0, n);

/** Plain text of an article, for the search. */
export const plainText = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

/** Bracketed notes like "[Confirm the limits]" are shown highlighted so they are easy to spot and replace. */
export const markPlaceholders = (html: string) => html.replace(/\[([^\]<]{2,})\]/g, '<mark class="sp-ph">[$1]</mark>');

// ---- Search ----
const index = supportArticles.map((a) => ({
  article: a,
  title: a.title.toLowerCase(),
  text: plainText(a.html + ' ' + a.faqs.map((f) => f.q + ' ' + f.a).join(' ') + ' ' + a.tags.join(' ')).replace(/\[[^\]]*\]/g, ''),
  category: categoryOf(a).name,
}));

/** A piece of a snippet; `hit` parts are the matching words (shown in bold). */
export type SnippetPart = { text: string; hit: boolean };
export type SearchHit = { article: SupportArticle; snippet: SnippetPart[] };

/**
 * Matches every word of the query (2+ letters) against each article's title, category and text; titles count most.
 * Returns the articles with a short piece of text around the first match.
 */
export function searchSupport(query: string, limit = 50): SearchHit[] {
  const words = query.toLowerCase().split(/\s+/).filter((w) => w.length > 1).slice(0, 12);
  if (!words.length) return [];
  const scored = index.map((e) => {
    const rest = `${e.category} ${e.article.excerpt} ${e.text}`.toLowerCase();
    let s = 0;
    for (const w of words) {
      const inTitle = e.title.includes(w);
      if (!inTitle && !rest.includes(w)) return { e, s: 0 };
      s += inTitle ? 3 : 1;
    }
    return { e, s };
  });
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return scored.filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, limit).map(({ e }) => {
    const text = e.text || e.article.excerpt;
    const lower = text.toLowerCase();
    const found = words.map((w) => lower.indexOf(w)).filter((i) => i >= 0);
    const at = found.length ? Math.min(...found) : -1;
    const start = at < 0 ? 0 : Math.max(0, text.lastIndexOf(' ', Math.max(0, at - 60)));
    let part = text.slice(start, start + 170);
    if (start > 0) part = '…' + part.trimStart();
    if (start + 170 < text.length) part += '…';
    return { article: e.article, snippet: part.split(re).map((bit, i) => ({ text: bit, hit: i % 2 === 1 })).filter((x) => x.text) };
  });
}
