// One support category: /support/<category-slug>. Design: Design/version-1/website/support/support-category.png
import ArticlesCta from '@/components/articles/ArticlesCta';
import { inCategory, type SupportCategory } from '@/lib/support';
import SupportHero from './SupportHero';
import SupportBar from './SupportBar';
import SupportRow from './SupportRow';

export default function SupportCategoryPage({ category }: { category: SupportCategory }) {
  const items = inCategory(category.slug);
  return (
    <>
      <SupportHero headingLevel="p" />
      <section className="section pt-8 md:pt-10">
        <div className="container-x">
          <SupportBar crumbs={[{ label: 'Support', href: '/support' }, { label: category.name }]}>
            <h1 className="sp-h1">{category.name}</h1>
          </SupportBar>
          {items.length
            ? <div className="sp-list">{items.map((a) => <SupportRow key={a.slug} article={a} />)}</div>
            : <p className="sp-empty">No articles in this category yet.</p>}
        </div>
      </section>
      <ArticlesCta />
    </>
  );
}
