// Every article and every category page under /articles/ (all pre-rendered).
//   /articles/<article-slug>            one article
//   /articles/<category-slug>           a category
//   /articles/<category-slug>/page/<n>  later pages of a category
import { notFound } from 'next/navigation';
import ArticlePage from '@/components/articles/ArticlePage';
import CategoryPage from '@/components/articles/CategoryPage';
import { articlePaths, articles, categories, categoryPages } from '@/lib/articles';
import { pageMetadata } from '@/lib/seo';

type Props = { params: Promise<{ path: string[] }> };
export const dynamicParams = false;
export const generateStaticParams = () => articlePaths().map((path) => ({ path }));

function resolve(path: string[]) {
  if (path.length === 1) {
    const article = articles.find((a) => a.slug === path[0]);
    if (article) return { kind: 'article' as const, article };
  }
  const category = categories.find((c) => c.slug === path[0]);
  if (!category) return null;
  const page = path.length === 1 ? 1 : path.length === 3 && path[1] === 'page' ? Number(path[2]) : NaN;
  const { items, pages } = categoryPages(category);
  if (!Number.isInteger(page) || page < 1 || page > pages) return null;
  return { kind: 'category' as const, category, items, page, pages };
}

export async function generateMetadata({ params }: Props) {
  const { path } = await params;
  const r = resolve(path);
  if (!r) return {};
  if (r.kind === 'article') {
    return pageMetadata({ path: `/articles/${r.article.slug}`, title: `${r.article.title} | Webqa`, description: r.article.description, ogImage: r.article.image?.src });
  }
  return pageMetadata({
    path: `/articles/${path.join('/')}`,
    title: `${r.category.name} Articles${r.page > 1 ? ` (page ${r.page})` : ''} | Webqa`,
    description: `Webqa articles about ${r.category.name.toLowerCase()}: what it is, common mistakes and how to check and fix it on your website.`,
  });
}

export default async function ArticlesPathPage({ params }: Props) {
  const r = resolve((await params).path);
  if (!r) notFound();
  return r.kind === 'article' ? <ArticlePage article={r.article} /> : <CategoryPage {...r} />;
}
