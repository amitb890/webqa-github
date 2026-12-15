// Every support category and article: /support/<slug> (pre-rendered). Categories and articles share /support/,
// so their slugs must all be different (checked in lib/support.ts).
import { notFound } from 'next/navigation';
import SupportArticlePage from '@/components/support/SupportArticlePage';
import SupportCategoryPage from '@/components/support/SupportCategoryPage';
import { inCategory, supportArticles, supportCategories, supportSlugs } from '@/lib/support';
import { pageMetadata } from '@/lib/seo';
import '@/styles/articles.css';
import '@/styles/support.css';

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => supportSlugs().map((slug) => ({ slug }));

const find = (slug: string) => ({
  article: supportArticles.find((a) => a.slug === slug),
  category: supportCategories.find((c) => c.slug === slug),
});

export async function generateMetadata({ params }: Props) {
  const slug = (await params).slug;
  const { article, category } = find(slug);
  if (article) return pageMetadata({ path: `/support/${slug}`, title: `${article.title} | Webqa Support`, description: article.excerpt, noindex: !!article.sample });
  if (category) return pageMetadata({ path: `/support/${slug}`, title: `${category.name} | Webqa Support`, description: category.description, noindex: inCategory(slug).every((a) => a.sample) });
  return {};
}

export default async function SupportSlugPage({ params }: Props) {
  const { article, category } = find((await params).slug);
  if (article) return <SupportArticlePage article={article} />;
  if (category) return <SupportCategoryPage category={category} />;
  notFound();
}
