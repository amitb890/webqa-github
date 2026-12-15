import Link from 'next/link';
import PageHero from '@/components/ui/PageHero';
import SectionHead from '@/components/ui/SectionHead';
import CtaBand from '@/components/ui/CtaBand';
import Faq from '@/components/ui/Faq';
import Img from '@/components/ui/Img';
import { settingsCoding, settingsFaq, settingsSecurity, settingsSeo } from '@/content/features';
import { pageMetadata } from '@/lib/seo';
import './settings.css';

export const metadata = pageMetadata({
  path: '/features/settings',
  ogImage: 'features-settings.png',
  title: 'Define Project-Wide Audit Rules in Settings | Webqa',
  description: 'Set acceptance criteria for each test—title length, casing, “must not equal H1,” and more. Apply rules across audits and tools for consistent Pass/Fail results.',
});

const tones = ['bg-brand-50 text-brand-600', 'bg-teal-soft text-teal-ink', 'bg-amber-soft text-amber-ink', 'bg-green-soft text-green-ink', 'bg-coral-soft text-coral-ink'];

export default function SettingsFeaturePage() {
  return (
    <>
      <PageHero title="Customized Auditing Settings for Maximum Impact" text="We analyze every element — design, performance, SEO, and user experience to uncover growth opportunities." image="settings/Group-1048.webp" alt="The WebQA settings screen" />

      <section className="section">
        <div className="container-x">
          <SectionHead className="!max-w-4xl" title="Customized Auditing Settings" lead="Our Customized Auditing Settings let you define exactly what matters for your website’s success. Choose specific metrics, focus areas, and performance goals tailored to your business. From SEO to speed optimization, our flexible settings ensure every audit delivers precise insights, empowering you to take targeted, impactful action." />
        </div>
      </section>

      <section className="section bg-white">
        <div className="container-x">
          <SectionHead title="Customized SEO Controls" />
          <div className="mt-12 grid items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
            <Img src="settings/Group-1050.svg" alt="SEO rule settings in WebQA" className="mx-auto h-auto w-full max-w-lg" zoomable />
            <dl className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
              {settingsSeo.map(([t, d], i) => (
                <div key={t}>
                  <dt className="flex items-center gap-3 text-lg font-medium text-ink"><span className={`flex h-8 w-8 flex-none items-center justify-center rounded-lg text-sm ${tones[i % tones.length]}`} aria-hidden="true">{i + 1}</span>{t}</dt>
                  <dd className="mt-2 text-[0.9875rem]">{d}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="section" id="performance">
        <div className="container-x">
          <SectionHead className="!max-w-4xl" title="Define your acceptance criteria for performance tests" lead="Set the scores a page must reach before a performance check passes. Choose minimum PageSpeed scores for desktop and mobile, then apply the same Lighthouse, Core Web Vitals, and mobile-friendliness bars to every audit in the project." />
          <div className="card mx-auto mt-10 max-w-4xl overflow-hidden p-2 md:p-4">
            <Img src="settings/Group-1009-(1).webp" alt="Performance score thresholds in WebQA settings" sizes="(min-width: 60rem) 56rem, 100vw" className="h-auto w-full rounded-lg" zoomable />
          </div>
        </div>
      </section>

      <section className="section bg-white">
        <div className="container-x">
          <SectionHead title="Coding Best Practices" lead="Set the markup and delivery rules every page must meet. These checks cover compression, caching, page weight, and HTML patterns that slow rendering or make pages harder to crawl." />
          <div className="mx-auto mt-10 grid max-w-5xl gap-3 md:grid-cols-2">
            {settingsCoding.map(([t, d]) => (
              <details key={t} className="card px-5 py-1 shadow-none open:bg-brand-50/60">
                <summary className="flex items-center justify-between gap-4 py-4 font-medium text-ink">{t}<span className="caret" aria-hidden="true" /></summary>
                <p className="pb-5 text-[0.9875rem]">{d}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-x">
          <SectionHead title="Security Settings" lead="Turn on the security checks a project must pass. Each card opens that test in Tools so you can run it on its own." />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {settingsSecurity.map(([t, slug, d], i) => (
              <li key={t}>
                <Link href={`/tools/${slug}`} className="card group block h-full p-6 no-underline transition-shadow hover:shadow-lift">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[i % tones.length]}`} aria-hidden="true">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z" /><path d="m9 12 2 2 4-4" /></svg>
                  </span>
                  <h3 className="mt-4 text-lg group-hover:text-brand-600">{t}</h3>
                  <p className="mt-2 text-[0.9375rem] text-body">{d}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="bg-white"><Faq items={settingsFaq} /></div>
      <div className="bg-white"><CtaBand title="Increase Your Website Performance with Premium Features" text="Explore organic and paid traffic metrics for any website using Site Explorer." image="settings/image-71-(3).webp" /></div>
    </>
  );
}
