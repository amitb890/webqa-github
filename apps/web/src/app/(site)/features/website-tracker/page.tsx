import PageHero from '@/components/ui/PageHero';
import SectionHead from '@/components/ui/SectionHead';
import Split from '@/components/ui/Split';
import CtaBand from '@/components/ui/CtaBand';
import Faq from '@/components/ui/Faq';
import Img from '@/components/ui/Img';
import { trackerFaq, trackerRows } from '@/content/features';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  path: '/features/website-tracker',
  ogImage: 'features-website-tracker.png',
  title: 'Track Every URL in One Live Table | Webqa',
  description: 'Replace spreadsheets with Website Tracker. See metrics for every URL, grouped by directory. Re-check in a click, view pass/fail colors, and export CSV/XLSX.',
});

export default function WebsiteTrackerPage() {
  return (
    <>
      <PageHero title="Effortless Website Tracking in One Place" text="Replace scattered sheets with a single, filterable tracker for every URL—see key metrics at a glance, spot patterns, drill into reports, re-check in one click, share what matters, and keep teams aligned." cta="Try Website Tracker Free" image="tracker/Group-1044.webp" alt="The Website Tracker table" />

      <section className="section">
        <div className="container-x">
          <SectionHead title="Your entire website, one live tracker" />
          <div className="mt-14 grid gap-16 lg:gap-24">
            {trackerRows.map((r, i) => (
              <Split key={r.t} image={r.image} alt={r.t} flip={i % 2 === 1}>
                <h3 className="h-sub">{r.t}</h3>
                {r.p.map((p, k) => <p key={k} className="mt-4">{p}</p>)}
              </Split>
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-white">
        <div className="container-x">
          <SectionHead title="See Website Tracker in action" lead="Flip through real screenshots of the live, filterable table. Watch how pages group by directory, pass/fail colors surface priorities, and one-click re-checks keep every metric fresh." />
          <div className="card mx-auto mt-10 max-w-5xl overflow-hidden p-2 md:p-4">
            <Img src="tracker/Group-1012.webp" alt="Website Tracker showing pass and fail results for each URL" sizes="(min-width: 68rem) 64rem, 100vw" className="h-auto w-full rounded-lg" zoomable />
          </div>
        </div>
      </section>

      <Faq items={trackerFaq} />
      <CtaBand title="Replace Clumsy spreadsheets with Website Tracker" text="See all metrics for every page, grouped by directory. Build review-ready views, refresh results anytime, and keep teams aligned on what to fix first." image="tracker/image-71-(2).webp" />
    </>
  );
}
