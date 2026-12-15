import Link from 'next/link';
import Img from '@/components/ui/Img';
import SectionHead from '@/components/ui/SectionHead';
import ContactForm from '@/components/about/ContactForm';
import { aboutFeatures, aboutTools, testimonials } from '@/content/about';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  path: '/about',
  title: 'About us | Webqa',
  description: 'Webqa simplifies website audits with your standards—custom checks, pass/fail clarity, shareable analysis, and a website tracker for faster fixes.',
});

export default function AboutPage() {
  return (
    <>
      {/* Hero */}
      <section className="bg-white">
        <div className="container-x grid items-center gap-8 py-14 md:grid-cols-[1fr_minmax(0,2.2fr)_1fr] md:py-20">
          <div className="relative hidden md:block">
            <Img src="about/hero-left.png" alt="" eager sizes="14rem" className="h-auto w-full max-w-56" />
            <Img src="about/hero-badge-left.png" alt="" eager width={64} className="absolute -right-2 -top-6 w-14" />
          </div>
          <div className="text-center">
            <h1 className="h-display">We bring <span className="text-brand-600">control</span> to website audits.</h1>
            <p className="lead mx-auto mt-5 max-w-xl">Modern teams shape higher quality websites with audits that adapt to their standards, not the other way around.</p>
          </div>
          <div className="relative hidden justify-self-end md:block">
            <Img src="about/hero-right.png" alt="" eager sizes="14rem" className="h-auto w-full max-w-56" />
            <Img src="about/hero-badge-right.png" alt="" eager width={64} className="absolute -left-6 -top-4 w-14" />
          </div>
        </div>
      </section>

      {/* About, mission, vision */}
      <section className="section">
        <div className="container-x">
          <div className="rounded-3xl bg-brand-500 p-7 text-white md:p-12 lg:p-16">
            <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
              <div>
                <h2 className="h-section text-white">About Webqa</h2>
                <p className="mt-5 text-lg font-medium text-white">Webqa is a website auditing and testing platform. We help teams understand, improve, and maintain the quality of their websites across SEO, performance, security, and web development best practices.</p>
              </div>
              <div className="grid gap-4 text-white/90">
                <p>Auditing a website properly is getting harder - not because there aren’t enough tools, but because none of them let you truly define your own standards.</p>
                <p>Most website auditors lock you into their rules, apply the same checks to every website, and leave you stitching together results from multiple sources just to get a complete picture.</p>
                <p className="font-medium text-white">Webqa exists to change that.</p>
                <p>It’s built for teams who care about doing audits the right way for their context. You decide what “good” looks like and align the checks to match, instead of settling for generic, one-size-fits-all reports. By bringing everything into one place and letting you shape how audits work from project to project, Webqa turns website QA from an exhausting chore into a repeatable, standards-driven practice.</p>
              </div>
            </div>
            <div className="mt-10 grid gap-8 border-t border-white/25 pt-10 md:grid-cols-2 md:gap-12">
              <div className="flex gap-5">
                <Img src="about/mission.png" alt="" width={96} className="h-20 w-20 flex-none object-contain" />
                <div>
                  <h3 className="h-sub text-white">Our Mission</h3>
                  <p className="mt-3 text-white/90">Our mission is to make website auditing calm, consistent and standards driven.</p>
                  <p className="mt-3 text-white/90">You shouldn’t need ten different tools, conflicting rules, or scattered spreadsheets to test a single page. With Webqa, teams define what “good” looks like once, audit against those standards, and align around a single source of truth.</p>
                </div>
              </div>
              <div className="flex gap-5">
                <Img src="about/vision.png" alt="" width={96} className="h-20 w-20 flex-none object-contain" />
                <div>
                  <h3 className="h-sub text-white">Our Vision</h3>
                  <p className="mt-3 text-white/90">A web where quality is measurable and consistent - where you are empowered to define standards, audit with confidence, and fix what matters without friction.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="section pt-0">
        <div className="container-x">
          <SectionHead align="left" title="Features that turn audits into action" lead="Webqa gives you customizable checks, shareable reports, and a live website tracker—so teams align fast and fix what matters." />
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {aboutFeatures.map((f) => (
              <li key={f.t} className="card flex flex-col p-6">
                <Img src={f.icon} alt="" width={44} className="h-11 w-11 object-contain" />
                <h3 className="mt-4 text-xl">{f.t}</h3>
                <p className="mt-2 flex-1 text-[0.9375rem]">{f.d}</p>
                <Link href={f.href} className="link-arrow mt-5 text-[0.9375rem]" aria-label={`Learn more about ${f.t}`}>Learn more</Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Tools */}
      <section className="section bg-white">
        <div className="container-x">
          <div className="grid gap-6 lg:grid-cols-2 lg:items-end lg:gap-16">
            <h2 className="h-section">Explore some of our Tools</h2>
            <p className="lead">Your everyday QA, simplified. Run targeted tests, customize acceptance criteria, and turn results into clear fixes for SEO, performance, and accessibility.</p>
          </div>
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {aboutTools.map((t) => (
              <li key={t.t}>
                <Link href={t.href} className="group block h-full rounded-2xl border border-line bg-page p-6 no-underline transition-shadow hover:shadow-lift">
                  <Img src={t.icon} alt="" width={40} className="h-10 w-10 object-contain" />
                  <h3 className="mt-4 text-lg group-hover:text-brand-600">{t.t}</h3>
                  <p className="mt-2 text-[0.9375rem] text-body">{t.d}</p>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-9 text-center"><Link href="/tools" className="btn btn-primary">View All Tools</Link></p>
        </div>
      </section>

      {/* Testimonials */}
      <section className="section">
        <div className="container-x">
          <SectionHead align="left" title="Loved by SEOs, developers and Digital Teams" lead="Real stories from professionals and teams sharing the problems they’ve solved and the wins they’re proud of." />
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {testimonials.map((t) => (
              <li key={t.n} className="card flex flex-col p-6">
                <blockquote className="flex-1 text-[0.9375rem] text-ink">“{t.q}”</blockquote>
                <div className="mt-5 flex items-center gap-3">
                  <Img src={t.p} alt="" width={88} height={88} className="h-11 w-11 flex-none rounded-full object-cover" />
                  <p className="text-sm leading-tight"><span className="block font-medium text-ink">{t.n}</span><span className="text-muted">{t.r}</span></p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Contact */}
      <section className="section bg-white" id="contact">
        <div className="container-x grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
          <div>
            <h2 className="h-section">Contact us</h2>
            <p className="lead mt-4">Please use the contact form if you have any questions or if you need any assistance.</p>
          </div>
          <ContactForm />
        </div>
      </section>
    </>
  );
}
