// The articles (https://webqa.co/articles). One JSON file per article in src/content/articles/, imported from the
// live site. Edit the JSON to change an article.
// TODO backend: once the admin CMS saves to the database, read the articles from there instead (same shape).
//
// Addresses:  /articles                 all articles
//             /articles/<article-slug>  one article
//             /articles/<category-slug> one category (page 2 onwards: /articles/<category-slug>/page/2)
import 'server-only';
import fs from 'node:fs';
import path from 'node:path';

export type Article = {
  slug: string;
  title: string;
  description: string;
  excerpt: string;
  category: string;
  tags: string[];
  published: string; // YYYY-MM-DD. NOTE: made up for now; the live pages do not show dates.
  updated: string;
  image: { src: string; width: number; height: number } | null;
  sections: { id: string; title: string }[];
  html: string;
};
export type Category = { name: string; slug: string; count: number };
/** What the search box in the category bar needs: title, address, category, tags, excerpt. */
export type ArticleIndexEntry = { t: string; u: string; c: string; g: string; e: string };

export const PER_PAGE = 9;
const DIR = path.join(process.cwd(), 'src/content/articles');

export { slugify } from './slugify';
import { slugify } from './slugify';

/** Newest first. */
export const articles: Article[] = fs.readdirSync(DIR)
  .filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')) as Article)
  .sort((a, b) => b.published.localeCompare(a.published) || a.title.localeCompare(b.title));

/** Categories with at least one article, biggest first, then A–Z. */
export const categories: Category[] = Object.values(
  articles.reduce<Record<string, Category>>((acc, a) => {
    acc[a.category] ??= { name: a.category, slug: slugify(a.category), count: 0 };
    acc[a.category].count++;
    return acc;
  }, {}),
).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

const clash = categories.find((c) => articles.some((a) => a.slug === c.slug));
if (clash) throw new Error(`Category "${clash.name}" has the same address as an article: /articles/${clash.slug}`);

export const articleUrl = (a: Pick<Article, 'slug'>) => `/articles/${a.slug}`;
export const categoryUrl = (name: string) => `/articles/${slugify(name)}`;
export const articleIndex: ArticleIndexEntry[] = articles.map((a) => ({ t: a.title, u: articleUrl(a), c: a.category, g: a.tags.join(' '), e: a.excerpt }));

/** Rough reading time at 220 words a minute. */
export const readingTime = (a: Article) =>
  Math.max(1, Math.round(a.html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length / 220));

/** Up to `n` other articles: same category first, then ones sharing a tag, then the newest. */
export function related(a: Article, n = 3): Article[] {
  const others = articles.filter((x) => x.slug !== a.slug);
  const score = (x: Article) => (x.category === a.category ? 10 : 0) + x.tags.filter((t) => t !== 'SEO' && a.tags.includes(t)).length;
  return [...others].sort((x, y) => score(y) - score(x)).slice(0, n);
}

/** Pages of a category: page 1 shows one featured article plus PER_PAGE cards; later pages PER_PAGE cards. */
export function categoryPages(c: Category) {
  const items = articles.filter((a) => a.category === c.name);
  return { items, pages: Math.max(1, 1 + Math.ceil((items.length - 1 - PER_PAGE) / PER_PAGE)) };
}

/** Every address under /articles/ (for the pre-rendered pages and the sitemap). */
export function articlePaths(): string[][] {
  return [
    ...articles.map((a) => [a.slug]),
    ...categories.flatMap((c) => Array.from({ length: categoryPages(c).pages }, (_, i) => (i === 0 ? [c.slug] : [c.slug, 'page', String(i + 1)]))),
  ];
}
