import Link from 'next/link';
import Img from '@/components/ui/Img';
import SectionHead from '@/components/ui/SectionHead';
import Tabs from '@/components/ui/Tabs';
import TypingText from '@/components/ui/TypingText';
import AuditForm from '@/components/forms/AuditForm';
import TestSettings from '@/components/settings/TestSettings';
import VideoPoster from '@/components/home/VideoPoster';
import { customise, heroWords, highlights, personas, problems, steps } from '@/content/home';
import { pageMetadata } from '@/lib/seo';
import { SIGNUP_URL } from '@/lib/site';
import '@/components/home/home.css';

export const metadata = pageMetadata({
  path: '/',
  ogImage: 'home.png',
  title: 'Website Auditing and Testing Tool | Webqa',
  description: 'Define your standards, audit any URL, get clear pass/fail results, share analyses, track site-wide metrics, and run bulk checks—fix what matters faster.',
});

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section>
        <div className="container-x pb-10 pt-14 text-center md:pb-14 md:pt-20">
          {/* Screen readers get one steady sentence; the changing words are for the eye only. */}
          <h1 className="h-display mx-auto max-w-4xl lg:text-[4rem]" aria-label={`Test Your Website for ${heroWords.slice(0, -1).join(', ')} and ${heroWords.at(-1)}`}>
            <span aria-hidden="true">Test Your Website for</span>
            <span className="text-brand-600" aria-hidden="true"><TypingText words={heroWords} /></span>
          </h1>
          <p className="lead mx-auto mt-6 max-w-2xl">Test a webpage for Technical SEO, HTML Code, Pagespeed, Performance, Mobile friendliness best practices and standards.</p>
          <AuditForm inputId="hero-url" variant="hero" source="home" placeholder="Enter a URL to conduct a test" className="mx-auto mt-10 max-w-[52rem] md:mt-14" />
          <TestSettings />
          {/* As in the version 1 design: the W sits whole in its own space under the form, not behind it. */}
          <Img src="home/w.png" alt="" width={420} eager className="pointer-events-none mx-auto mt-4 w-60 select-none md:mt-2 md:w-[22rem]" />
        </div>
      </section>

      {/* What is WebQA */}
      <section className="section pt-0">
        <div className="container-x">
          <SectionHead title="What is WebQA?" lead="WebQA is more than just a website audit tool — it’s a customizable platform that helps you uncover hidden issues, improve performance, and keep your site secure. With flexible settings, actionable insights, and clear reports, WebQA adapts to your needs and makes optimizing your website simple and effective." />
          <ul className="mx-auto mt-10 grid max-w-4xl gap-4 sm:grid-cols-2">
            {highlights.map((h) => (
              <li key={h.title} className="card flex gap-4 p-5">
                <span className={`flex h-9 w-9 flex-none items-center justify-center rounded-full ${h.tone}`} aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
                </span>
                <div>
                  <h3 className="text-[1.0625rem] tracking-normal">{h.title}</h3>
                  <p className="mt-1 text-[0.9375rem] leading-relaxed">{h.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-center"><Link href="/features" className="btn btn-primary">See All Features</Link></p>
        </div>
      </section>

      {/* Explainer video */}
      <section className="section pt-0">
        <div className="container-x">
          <h2 className="text-center text-xl">Learn more about WebQA. Watch the video</h2>
          <VideoPoster src="/media/webqa-explainer.mp4" ctaHref={SIGNUP_URL}>
            <Img src="home/learnMore_thumbnail.png" alt="" sizes="(min-width: 60rem) 56rem, 100vw" className="h-full w-full object-cover" />
          </VideoPoster>
        </div>
      </section>

      {/* Who it is for */}
      <section className="section bg-white">
        <Tabs className="container-x">
          <SectionHead title="Built for teams who want flawless websites" lead="WebQA is built for anyone who cares about website performance, security, and growth. Whether you optimize for search, manage projects, build websites, or run a business, WebQA gives you the insights you need to fix issues and keep your site at its best." />
          <div className="mx-auto mt-10 grid max-w-3xl grid-cols-2 border-b border-line sm:grid-cols-4" role="tablist" aria-label="Who WebQA is for">
            {personas.map((p, i) => (
              <button key={p.id} type="button" role="tab" data-tab={p.id} aria-selected={i === 0} tabIndex={i === 0 ? 0 : -1} className="persona-tab">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={p.icon} /></svg>
                {p.label}
              </button>
            ))}
          </div>
          {personas.map((p, i) => (
            <div key={p.id} data-panel={p.id} role="tabpanel" hidden={i !== 0} className="mx-auto mt-10 grid max-w-5xl items-center gap-8 md:grid-cols-2 md:gap-14">
              <Img src={p.image} alt="" sizes="(min-width: 48rem) 30rem, 100vw" className="mx-auto h-auto w-full max-w-md" />
              <div>
                <h3 className="mb-5 text-sm font-medium uppercase tracking-wider text-brand-600">{p.label}</h3>
                <dl className="grid gap-6">
                  {p.points.map(([t, d]) => (
                    <div key={t}>
                      <dt className="text-lg font-medium text-ink">{t}</dt>
                      <dd className="mt-1">{d}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          ))}
        </Tabs>
      </section>

      {/* Problems */}
      <section className="section">
        <Tabs className="container-x">
          <SectionHead title="Solve Website Issues Before They Hurt Your Growth" lead="WebQA helps you uncover and fix the issues holding your website back — from slow-loading pages and broken meta tags to poor security and missed best practices. With clear insights and customizable audits, you can resolve problems early, boost performance, and keep your site search-engine and user-friendly." />
          <div className="mt-12 grid items-start gap-8 lg:grid-cols-[minmax(0,26rem)_1fr] lg:gap-14">
            <div className="grid gap-3" role="tablist" aria-label="Problems WebQA solves" aria-orientation="vertical">
              {problems.map((p, i) => (
                <button key={p.id} type="button" role="tab" data-tab={p.id} aria-selected={i === 0} tabIndex={i === 0 ? 0 : -1} className="problem-tab card">
                  <span className="flex items-center justify-between gap-3 text-lg font-medium text-ink">{p.label}<span className="problem-caret" aria-hidden="true" /></span>
                  <span className="problem-text">{p.text}</span>
                </button>
              ))}
            </div>
            <div>
              {problems.map((p, i) => (
                <div key={p.id} data-panel={p.id} role="tabpanel" hidden={i !== 0}>
                  {/* Just the screenshot, no card around it: the picture is cropped to the screenshot itself, so its top
                      lines up with the first tab and the link lines up with its left edge. */}
                  <Img src={p.image} alt={`${p.label} in the WebQA app`} sizes="(min-width: 64rem) 44rem, 100vw" className="h-auto w-full rounded-xl border border-line bg-white p-2 shadow-card md:p-3" zoomable />
                  <p className="mt-5 text-left"><Link href={p.href} className="link-arrow">Learn more about {p.label}</Link></p>
                </div>
              ))}
            </div>
          </div>
        </Tabs>
      </section>

      {/* Steps */}
      <section className="section bg-white">
        <div className="container-x">
          <SectionHead title="Steps for Website Auditing" />
          <ol className="mt-12 grid gap-8 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title}>
                <div className="overflow-hidden rounded-2xl border border-line bg-page p-3">
                  <Img src={s.image} alt={`Step ${i + 1}: ${s.title}`} sizes="(min-width: 48rem) 24rem, 100vw" className="aspect-[3/2] w-full rounded-lg bg-white object-contain" zoomable />
                </div>
                <div className="mt-5 flex items-center gap-3">
                  <span className={`flex h-10 w-10 flex-none items-center justify-center rounded-full font-medium text-white ${s.tone}`}>{i + 1}</span>
                  {i < steps.length - 1 && <span className="hidden h-px flex-1 border-t border-dashed border-muted/50 md:block" aria-hidden="true" />}
                </div>
                <h3 className="mt-4 text-xl">{s.title}</h3>
                <p className="mt-2">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Customise */}
      <section className="section">
        <Tabs className="container-x">
          <SectionHead className="!max-w-4xl" title="Customize Your Website Audit, Your Way" lead="WebQA goes beyond generic audits. With flexible settings and customizable criteria, you decide how each test is performed. Whether it’s setting the ideal length for meta titles or defining performance thresholds, WebQA adapts to your preferences — giving you accurate, tailored results that match your goals." />
          <div className="mt-10 flex flex-wrap justify-center gap-2" role="tablist" aria-label="Customisable test groups">
            {customise.map((c, i) => <button key={c.id} type="button" role="tab" data-tab={c.id} aria-selected={i === 0} tabIndex={i === 0 ? 0 : -1} className="pill-tab">{c.label}</button>)}
          </div>
          {customise.map((c, i) => (
            <div key={c.id} data-panel={c.id} role="tabpanel" hidden={i !== 0} className="mt-6 grid overflow-hidden rounded-3xl border border-line bg-white md:grid-cols-2">
              <div className="flex flex-col justify-center p-8 md:p-12 lg:p-16">
                <h3 className="h-sub">{c.title}</h3>
                <p className="mt-4">{c.text}</p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <Link href="/features/settings" className="btn btn-outline">Learn More</Link>
                  <a href={SIGNUP_URL} className="btn btn-primary">Sign Up for Free</a>
                </div>
              </div>
              {/* Same blue as the background inside the screenshots, so picture and panel read as one. */}
              <div className="flex items-end bg-[#3a7cec] px-6 pt-6 md:px-8 md:pt-8">
                <Img src={c.image} alt={`${c.title} settings in WebQA`} sizes="(min-width: 48rem) 36rem, 100vw" className="h-auto w-full rounded-t-xl" zoomable />
              </div>
            </div>
          ))}
        </Tabs>
      </section>

      {/* Closing call to action */}
      <section className="section pt-0">
        <div className="container-x">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-100 via-brand-50 to-teal-soft px-6 py-16 text-center md:py-20">
            <Img src="home/w.png" alt="" width={300} className="pointer-events-none absolute -bottom-10 left-6 w-64 opacity-60" />
            <h2 className="h-section relative mx-auto max-w-2xl">Think your site is flawless? Test it with WebQA for hidden issues.</h2>
            <a href={SIGNUP_URL} className="btn btn-primary relative mt-8">Sign up free</a>
          </div>
        </div>
      </section>
    </>
  );
}
