/* eslint-disable @next/next/no-img-element -- article pictures are served as they are from public/articles */
// One article: /articles/<slug>. Design: Design/version-1/website/articles/articles-single.png
// The article text is "html" in src/content/articles/<slug>.json; the contents list is built from its h2 headings.
import { absoluteUrl } from '@/lib/seo';
import { articleIndex, categories, readingTime, related, slugify, type Article } from '@/lib/articles';
import ArticlesNav from './ArticlesNav';
import ArticleTags from './ArticleTags';
import ArticleCard from './ArticleCard';
import ArticlesCta from './ArticlesCta';
import ArticleToc from './ArticleToc';
import ArticleAfter from './ArticleAfter';
import '@/styles/articles.css';

export default function ArticlePage({ article }: { article: Article }) {
  const url = absoluteUrl(`/articles/${article.slug}`);
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: article.title,
    description: article.description,
    image: article.image ? absoluteUrl(article.image.src) : undefined,
    mainEntityOfPage: url,
    articleSection: article.category,
    keywords: article.tags.join(', '),
    publisher: { '@type': 'Organization', name: 'Webqa', url: 'https://webqa.co' },
  };
  return (
    <>
      <ArticlesNav current={slugify(article.category)} categories={categories} index={articleIndex} />
      <article className="section pt-10 md:pt-14">
        <div className="container-x">
          {/* Title and featured picture are centred on the whole page, above the two-column part. */}
          <header className="art-head">
            <ArticleTags article={article} />
            <h1>{article.title}</h1>
            <p className="art-meta"><span>{readingTime(article)} min read</span></p>
            {article.image && <img className="art-hero" src={article.image.src} width={article.image.width} height={article.image.height} alt="" fetchPriority="high" decoding="async" />}
          </header>
          <div className="art-layout mt-12 md:mt-16">
            {article.sections.length > 0 ? <ArticleToc sections={article.sections} /> : <div className="hidden lg:block" />}
            <div>
              {article.sections.length > 0 && (
                <details className="art-toc-mobile mb-8">
                  <summary>In this article</summary>
                  <ol>{article.sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}</ol>
                </details>
              )}
              <div className="prose" dangerouslySetInnerHTML={{ __html: article.html }} />
              <ArticleAfter url={url} title={article.title} />
            </div>
          </div>
        </div>
      </article>
      <ArticlesCta />
      <section className="section pt-0">
        <div className="container-x">
          <div className="art-section-head"><h2>Related articles</h2></div>
          <div className="art-grid">{related(article).map((a) => <ArticleCard key={a.slug} article={a} />)}</div>
        </div>
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
    </>
  );
}
