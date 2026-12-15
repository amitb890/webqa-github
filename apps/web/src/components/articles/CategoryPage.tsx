// One category: /articles/<category-slug>. Design: Design/version-1/website/articles/articles-category.png
import { Fragment } from 'react';
import Link from 'next/link';
import { articleIndex, categories, PER_PAGE, type Article, type Category } from '@/lib/articles';
import ArticlesNav from './ArticlesNav';
import ArticleFeature from './ArticleFeature';
import ArticleCard from './ArticleCard';
import ArticlesCta from './ArticlesCta';
import '@/styles/articles.css';

type Props = { category: Category; items: Article[]; page: number; pages: number };

export default function CategoryPage({ category, items, page, pages }: Props) {
  const feature = page === 1 ? items[0] : null;
  const start = page === 1 ? 1 : 1 + PER_PAGE * (page - 1);
  const cards = items.slice(start, start + PER_PAGE);
  const pageUrl = (n: number) => (n === 1 ? `/articles/${category.slug}` : `/articles/${category.slug}/page/${n}`);
  // Page links: first, last, and one either side of the current page.
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  return (
    <>
      <section className="pt-12 text-center md:pt-16">
        <p className="text-sm font-medium uppercase tracking-wider text-muted">Articles</p>
        <h1 className="h-display mt-2 pb-8 md:pb-10">{category.name}</h1>
      </section>
      <ArticlesNav current={category.slug} categories={categories} index={articleIndex} />
      {feature && (
        <section className="section pb-0 pt-10 md:pt-14">
          <div className="container-x"><ArticleFeature article={feature} /></div>
        </section>
      )}
      {cards.length > 0 && (
        <section className="section pb-0 pt-14 md:pt-20">
          <div className="container-x"><div className="art-grid">{cards.map((a) => <ArticleCard key={a.slug} article={a} />)}</div></div>
        </section>
      )}
      {pages > 1 && (
        <nav className="art-pager container-x" aria-label="Pages">
          {page > 1 ? <Link href={pageUrl(page - 1)} aria-label="Previous page">‹</Link> : <span className="is-off" aria-hidden="true">‹</span>}
          {nums.map((n, i) => (
            <Fragment key={n}>
              {i > 0 && n - nums[i - 1] > 1 && <span className="is-off" aria-hidden="true">…</span>}
              {n === page ? <span aria-current="page">{n}</span> : <Link href={pageUrl(n)}>{n}</Link>}
            </Fragment>
          ))}
          {page < pages ? <Link href={pageUrl(page + 1)} aria-label="Next page">›</Link> : <span className="is-off" aria-hidden="true">›</span>}
        </nav>
      )}
      <div className="pt-16 md:pt-24" />
      <ArticlesCta />
    </>
  );
}
