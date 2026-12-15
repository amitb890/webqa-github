// /sitemap.xml. Lists the public pages search engines should index. Left out on purpose: drafts (privacy policy,
// terms), support pages that still hold sample text, reports, the support search, URL discovery and /admin.
// TODO: add lastModified once content comes from the database (the article dates are made up for now).
import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/seo';
import { articlePaths } from '@/lib/articles';
import { supportArticles, supportCategories, inCategory } from '@/lib/support';
import { toolArticleSlugs } from '@/lib/tool-articles';

const STATIC = [
  '/', '/about', '/features', '/features/webpage-audit', '/features/reports', '/features/settings', '/features/website-tracker',
  '/tools', '/articles', '/support', '/test-archive',
];

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    ...STATIC,
    '/tools/meta-title',
    '/tools/mobile-friendliness',
    ...toolArticleSlugs().map((s) => `/tools/${s}`),
    ...articlePaths().map((p) => `/articles/${p.join('/')}`),
    ...supportCategories.filter((c) => !inCategory(c.slug).every((a) => a.sample)).map((c) => `/support/${c.slug}`),
    ...supportArticles.filter((a) => !a.sample).map((a) => `/support/${a.slug}`),
  ];
  return [...new Set(paths)].map((p) => ({ url: absoluteUrl(p) }));
}
