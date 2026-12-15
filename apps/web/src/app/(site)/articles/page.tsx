// All articles: https://webqa.co/articles. Design: Design/version-1/website/articles/articles.png.
// Layout: newest article as the feature, then a row for every category with 2+ articles, then every other article.
import Link from 'next/link';
import ArticlesNav from '@/components/articles/ArticlesNav';
import ArticleFeature from '@/components/articles/ArticleFeature';
import ArticleCard from '@/components/articles/ArticleCard';
import ArticlesCta from '@/components/articles/ArticlesCta';
import { articleIndex, articles, categories } from '@/lib/articles';
import { pageMetadata } from '@/lib/seo';
import '@/styles/articles.css';

export const metadata = pageMetadata({
  path: '/articles',
  title: 'Articles on SEO and Website Quality | Webqa',
  description: 'Practical articles on technical SEO and website quality: meta titles, URL slugs, canonical tags, pagination, orphan pages, robots meta and more.',
});

export default function ArticlesPage() {
  const [feature, ...rest] = articles;
  const shown = new Set([feature.slug]);
  const rows = categories
    .filter((c) => c.count >= 2)
    .map((c) => {
      const items = articles.filter((a) => a.category === c.name && !shown.has(a.slug)).slice(0, 3);
      items.forEach((a) => shown.add(a.slug));
      return { ...c, items };
    })
    .filter((r) => r.items.length);
  const more = rest.filter((a) => !shown.has(a.slug));

  return (
    <>
      <section className="pt-12 text-center md:pt-16"><h1 className="h-display pb-8 md:pb-10">Articles</h1></section>
      <ArticlesNav current="home" categories={categories} index={articleIndex} />
      <section className="section pb-0 pt-10 md:pt-14"><div className="container-x"><ArticleFeature article={feature} /></div></section>
      {rows.map((r) => (
        <section key={r.slug} className="section pb-0 pt-16 md:pt-20">
          <div className="container-x">
            <div className="art-section-head">
              <h2>{r.name}</h2>
              <Link href={`/articles/${r.slug}`} className="btn btn-outline btn-sm" aria-label={`View all ${r.name} articles`}>View all</Link>
            </div>
            <div className="art-grid">{r.items.map((a) => <ArticleCard key={a.slug} article={a} />)}</div>
          </div>
        </section>
      ))}
      {more.length > 0 && (
        <section className="section pb-0 pt-16 md:pt-20">
          <div className="container-x">
            <div className="art-section-head"><h2>More articles</h2></div>
            <div className="art-grid">{more.map((a) => <ArticleCard key={a.slug} article={a} />)}</div>
          </div>
        </section>
      )}
      <div className="pt-16 md:pt-24" />
      <ArticlesCta />
    </>
  );
}
