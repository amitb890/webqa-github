// Layout for a single tool page (/tools/<slug>).
// Top: the tools menu and the tool itself (URL box, test criteria). Below: the article, with a contents list beside
// it, then the questions and a call to action. Tools and their rules come from packages/config.
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { checkNameFor, testByKey, toolBySlug, toolGroupOf, toolGroups } from '@webqa/config';
import ToolsCta from '@/components/tools/ToolsCta';
import ToolMenu from './ToolMenu';
import ToolForm, { LOADER_ID, RESULTS_HEAD_ID, RESULTS_ID } from './ToolForm';
import ArticleEnhancer from './ArticleEnhancer';
import '@/styles/tool.css';

export type ToolArticle = {
  sections: { id: string; title: string }[];
  /** Answers may hold simple HTML (links, <code>). */
  faqs?: { q: string; a: string }[];
  faqTitle?: string;
};

export default function ToolLayout({ slug, sections, faqs = [], faqTitle = 'FAQs', children }: ToolArticle & { slug: string; children: React.ReactNode }) {
  const tool = toolBySlug(slug);
  const group = toolGroupOf(slug);
  if (!tool || !group) notFound();
  // The rules for this tool, the same ones the homepage Test Settings panel shows.
  const criteria = tool.noCriteria || !tool.setting ? null : testByKey(tool.setting) ?? null;
  // Tools whose test is shipped run for real and show a results table; the others only check the form.
  const check = tool.setting ? checkNameFor(tool.setting) : undefined;
  const toc = faqs.length ? [...sections, { id: 'faqs', title: faqTitle }] : sections;

  return (
    <>
      <section className="container-x pb-10 pt-8 md:pt-10">
        <div className="grid items-start gap-5 lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:gap-7">
          <ToolMenu groups={toolGroups} slug={slug} current={group.id} />
          <div className="card min-w-0 p-6 md:p-9">
            <p className="mb-2 text-sm">
              <Link href="/tools" className="text-muted no-underline hover:text-brand-600">Tools</Link> <span className="text-muted">/</span>{' '}
              <Link href={`/tools#${group.id}`} className="text-muted no-underline hover:text-brand-600">{group.label}</Link>
            </p>
            <h1 className="h-section !text-[clamp(1.75rem,1.3rem+1.8vw,2.375rem)]">{tool.heading}</h1>
            <p className="mt-3 max-w-3xl">{tool.lead}</p>
            <ToolForm criteria={criteria} check={check} />
          </div>
        </div>
        {check && <div className="tool-loader-box" id={LOADER_ID} />}
        {check && <div className="tool-results-box" id={RESULTS_HEAD_ID} />}
        {check && <div className="tool-results mt-6" id={RESULTS_ID} hidden />}
      </section>

      <section className="section pt-6 md:pt-10">
        <div className="container-x grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:gap-7">
          <nav className="toc-panel hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto" aria-label="Content">
            <p className="toc-title">Content</p>
            <ol className="grid gap-0.5 text-[0.9375rem]" data-toc>
              {toc.map((s) => <li key={s.id}><a href={`#${s.id}`} className="toc-link">{s.title}</a></li>)}
            </ol>
          </nav>
          <div className="min-w-0 max-w-3xl">
            <article className="article">{children}</article>
            {faqs.length > 0 && (
              <section className="mt-14 border-t border-line pt-12" aria-labelledby="faqs">
                <h2 id="faqs" className="h-sub scroll-mt-24">{faqTitle}</h2>
                <div className="mt-6 grid gap-3">
                  {faqs.map((f) => (
                    <details key={f.q} className="tool-faq card shadow-none">
                      <summary><span className="tm-plus" aria-hidden="true" />{f.q}</summary>
                      <p dangerouslySetInnerHTML={{ __html: f.a }} />
                    </details>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </section>

      <ToolsCta />
      <ArticleEnhancer />
    </>
  );
}
