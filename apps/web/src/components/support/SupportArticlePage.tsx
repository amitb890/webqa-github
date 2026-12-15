// One support article: /support/<slug>. Design: Design/version-1/website/support/support-article.png
import Link from 'next/link';
import ArticlesCta from '@/components/articles/ArticlesCta';
import { categoryOf, markPlaceholders, moreArticles, supportUrl, type SupportArticle } from '@/lib/support';
import SupportHero from './SupportHero';
import SupportBar from './SupportBar';
import HelpfulVote from './HelpfulVote';

export default function SupportArticlePage({ article }: { article: SupportArticle }) {
  const cat = categoryOf(article);
  const more = moreArticles(article);
  const faqLd = article.faqs.length && !article.sample ? {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: article.faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  } : null;
  return (
    <>
      <SupportHero headingLevel="p" />
      <section className="section pt-8 md:pt-10">
        <div className="container-x">
          <SupportBar crumbs={[{ label: 'Support', href: '/support' }, { label: cat.name, href: supportUrl(cat.slug) }, { label: article.title }]} />
          <article className="sp-panel">
            <div className="sp-article">
              {article.sample && <p className="sp-sample">Sample article: the text below is a placeholder for the Webqa team to rewrite. Highlighted notes in [brackets] need facts confirmed.</p>}
              <header className="text-center">
                <h1 className="sp-title">{article.title}</h1>
                {article.tags.length > 0 && <div className="sp-tags">{article.tags.map((t) => <span key={t}>{t}</span>)}</div>}
              </header>
              <div className="prose sp-prose mt-8" dangerouslySetInnerHTML={{ __html: markPlaceholders(article.html) }} />
              {article.faqs.length > 0 && (
                <section className="mt-14">
                  <h2 className="sp-h2">FAQs</h2>
                  <div className="sp-faqs">
                    {article.faqs.map((f, i) => (
                      <details key={f.q} className="sp-faq" open={i === 0}>
                        <summary>{f.q}</summary>
                        <div className="sp-faq-a" dangerouslySetInnerHTML={{ __html: markPlaceholders(f.a) }} />
                      </details>
                    ))}
                  </div>
                </section>
              )}
              <HelpfulVote />
              {more.length > 0 && (
                <section className="mt-14">
                  <h2 className="sp-h2">More articles</h2>
                  <div className="sp-more">
                    {more.map((m) => (
                      <div key={m.slug} className="sp-more-card">
                        <h3><Link href={supportUrl(m.slug)}>{m.title}</Link></h3>
                        <p>{m.excerpt}</p>
                        <Link href={supportUrl(m.slug)} className="btn btn-outline btn-sm" aria-label={`Read more: ${m.title}`}>Read more</Link>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          </article>
        </div>
      </section>
      <ArticlesCta />
      {faqLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd).replace(/</g, '\\u003c') }} />}
    </>
  );
}
