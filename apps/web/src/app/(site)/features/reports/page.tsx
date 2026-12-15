import PageHero from '@/components/ui/PageHero';
import SectionHead from '@/components/ui/SectionHead';
import Gallery from '@/components/ui/Gallery';
import Points from '@/components/ui/Points';
import CtaBand from '@/components/ui/CtaBand';
import { reportGroups, reportTeams } from '@/content/features';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  path: '/features/reports',
  ogImage: 'features-reports.png',
  title: 'Share Clear Audit Findings With Reports | Webqa',
  description: 'Turn audits into action with per-metric reports. Open from the dashboard, review issues line by line, and export PDF/CSV/XLSX for fast hand-offs.',
});

export default function ReportsPage() {
  return (
    <>
      <PageHero title="Generate Clear Website Reports in Minutes" text="Create detailed reports for SEO, performance, best practices, and security - all from a single dashboard. Share insights, spot issues, and take action fast." cta="Sign up Free" image="reports/reports-hero.png" alt="A WebQA report table on a laptop" />

      {reportGroups.map((g, i) => (
        <section key={g.title} className={`section ${i % 2 ? 'bg-white' : 'bg-page'}`}>
          <div className="container-x">
            <SectionHead title={g.title} lead={g.lead} />
            <div className="mt-12 grid items-center gap-8 md:grid-cols-2 md:gap-12 lg:gap-16">
              <div className={i % 2 ? 'md:order-2' : undefined}><Gallery images={g.images} alt={g.alt} /></div>
              <div>
                <h3 className="h-sub">{g.sub}</h3>
                <Points items={g.points} />
              </div>
            </div>
          </div>
        </section>
      ))}

      <section className="section">
        <div className="container-x">
          <SectionHead className="!max-w-4xl" title="Reports that keep every team aligned" lead="Marketing analysts, web developers, project managers, and website owners all need the same thing: clear answers and fast next steps. WebQA Reports turns audits into structured, shareable findings - so each team can review what matters to them and move work forward without back-and-forth." />
          <ul className="mt-12 grid gap-5 md:grid-cols-2">
            {reportTeams.map((c, i) => (
              <li key={c.t} className="card p-6 md:p-7">
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl font-medium ${c.tone}`} aria-hidden="true">{i + 1}</span>
                <h3 className="mt-4 text-xl">{c.t}</h3>
                <p className="mt-2 text-[0.9875rem]">{c.d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CtaBand title="Improve Your Website's Performance with Actionable Reports" text="Generate SEO, performance, best practices, and security reports in minutes—then share fixes with your team and move faster." image="reports/image-71-(1).webp" />
    </>
  );
}
