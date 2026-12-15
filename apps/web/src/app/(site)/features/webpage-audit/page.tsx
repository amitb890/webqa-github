import PageHero from '@/components/ui/PageHero';
import SectionHead from '@/components/ui/SectionHead';
import Split from '@/components/ui/Split';
import CtaBand from '@/components/ui/CtaBand';
import Faq from '@/components/ui/Faq';
import Img from '@/components/ui/Img';
import { auditFaq, auditRows, auditSteps } from '@/content/features';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  path: '/features/webpage-audit',
  ogImage: 'features-webpage-audit.png',
  title: 'Run Precise Webpage Audits with Clear Pass/Fail | Webqa',
  description: 'Audit any URL against your standards. Set criteria like title length and casing, get Pass/Fail results, share analysis links, and export PDF/CSV/XLSX.',
});

export default function WebpageAuditPage() {
  return (
    <>
      <PageHero title="Run a complete Website Audit of your website" text="Keep your website in top shape for users and search engines. Prioritize and fix 170+ technical and on-page SEO issues." image="audit/audit-test-hero.png" alt="A WebQA audit report" />

      <section className="section">
        <div className="container-x">
          <SectionHead className="!max-w-4xl" title="What is Website Audit" lead="A website audit is like a comprehensive health check-up for your website. It's a thorough examination of various aspects that influence your website's performance, user experience, and search engine visibility. The goal is to uncover strengths, weaknesses, and potential issues that might be hindering the site from achieving its goals." />
        </div>
      </section>

      <section className="section bg-white">
        <div className="container-x">
          <SectionHead title="Features that transform the way to audit" />
          <div className="mt-14 grid gap-16 lg:gap-24">
            {auditRows.map((r, i) => (
              <Split key={r.t} image={r.image} alt={r.t} flip={i % 2 === 0} frame={false}>
                <h3 className="h-sub">{r.t}</h3>
                {r.p.map((p, k) => <p key={k} className="mt-4">{p}</p>)}
              </Split>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-x">
          <SectionHead title="Steps for Website Auditing" />
          <ol className="mt-12 grid gap-8 md:grid-cols-3">
            {auditSteps.map((s, i) => (
              <li key={s.t}>
                <div className="overflow-hidden rounded-2xl border border-line bg-white p-3">
                  <Img src={s.image} alt={`Step ${i + 1}: ${s.t}`} sizes="(min-width: 48rem) 24rem, 100vw" className="aspect-[3/2] w-full rounded-lg object-contain" zoomable />
                </div>
                <div className="mt-5 flex items-center gap-3">
                  <span className={`flex h-10 w-10 flex-none items-center justify-center rounded-full font-medium text-white ${s.tone}`}>{i + 1}</span>
                  {i < auditSteps.length - 1 && <span className="hidden h-px flex-1 border-t border-dashed border-muted/50 md:block" aria-hidden="true" />}
                </div>
                <h3 className="mt-4 text-xl">{s.t}</h3>
                <p className="mt-2">{s.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="bg-white"><Faq items={auditFaq} /></div>
      <div className="bg-white"><CtaBand title="Increase Your Website Performance with Premium Features" text="Explore organic and paid traffic metrics for any website using Site Explorer." image="audit/image-71-(4).webp" /></div>
    </>
  );
}
