// Search results: /support/search?q=... Design: Design/version-1/website/support/support-search-results.png
// Searched on the server (lib/support.ts searchSupport). Kept out of search engines.
import Link from 'next/link';
import ArticlesCta from '@/components/articles/ArticlesCta';
import SupportHero from '@/components/support/SupportHero';
import SupportBar from '@/components/support/SupportBar';
import SupportRow from '@/components/support/SupportRow';
import { searchSupport } from '@/lib/support';
import { pageMetadata } from '@/lib/seo';
import { LIMITS } from '@webqa/validation';
import '@/styles/articles.css';
import '@/styles/support.css';

type Props = { searchParams: Promise<{ q?: string | string[] }> };

const queryOf = async (searchParams: Props['searchParams']) => {
  const q = (await searchParams).q;
  return (Array.isArray(q) ? q[0] : q ?? '').trim().slice(0, LIMITS.searchLength);
};

export async function generateMetadata({ searchParams }: Props) {
  const q = await queryOf(searchParams);
  return pageMetadata({ path: '/support/search', title: q ? `${q} | Webqa Support` : 'Search results | Webqa Support', description: 'Search the Webqa help centre.', noindex: true });
}

export default async function SupportSearchPage({ searchParams }: Props) {
  const q = await queryOf(searchParams);
  const hits = searchSupport(q);
  return (
    <>
      <SupportHero headingLevel="p" query={q} />
      <section className="section pt-8 md:pt-10">
        <div className="container-x">
          <SupportBar>
            <h1 className="sp-search-for">{q ? <>Search results for: <strong>{q}</strong></> : 'Search the help centre'}</h1>
          </SupportBar>
          <div className="sp-list">
            {hits.map((h) => (
              <SupportRow key={h.article.slug} article={h.article}>
                {h.snippet.map((p, i) => (p.hit ? <strong key={i}>{p.text}</strong> : p.text))}
              </SupportRow>
            ))}
          </div>
          {q && hits.length === 0 && (
            <p className="sp-empty">No articles match your search. Try other words, or <Link href="/support">browse the help topics</Link>.</p>
          )}
        </div>
      </section>
      <ArticlesCta />
    </>
  );
}
