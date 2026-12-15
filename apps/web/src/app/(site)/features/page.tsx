import { Fragment } from 'react';
import Link from 'next/link';
import Img from '@/components/ui/Img';
import PageHero from '@/components/ui/PageHero';
import SectionHead from '@/components/ui/SectionHead';
import CtaBand from '@/components/ui/CtaBand';
import { featureBlocks } from '@/content/features';
import { SIGNUP_URL } from '@/lib/site';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  path: '/features',
  title: 'Features that Turn Audits into Action | Webqa',
  description: 'Explore Webqa features—Webpage Audit, Website Tracker, Reports, and Settings. Set your standards, audit any URL, share results, and export PDF/CSV/XLSX.',
});

const tones = ['text-brand-600', 'text-teal-ink', 'text-amber-ink'];

export default function FeaturesPage() {
  return (
    <>
      <PageHero title="Features that turn audits into action" text="Define your own standards, audit any page, and move from findings to fixes with shareable results, reports, and site-wide tracking." cta="Sign up Free" image="features-root/Group-1064.webp" alt="The WebQA audit dashboard" />
      {featureBlocks.map((b, i) => (
        <Fragment key={b.title}>
          <section className={`section ${b.bg}`}>
            <div className="container-x">
              <SectionHead title={b.title} lead={b.lead} />
              <div className="card mx-auto mt-10 max-w-4xl overflow-hidden p-2 md:p-4">
                <Img src={b.image} alt={`${b.title} in the WebQA app`} sizes="(min-width: 60rem) 56rem, 100vw" className="h-auto w-full rounded-lg" zoomable />
              </div>
              <div className="mx-auto mt-10 max-w-4xl">
                <h3 className="text-lg">{b.sub}</h3>
                <dl className="mt-5 grid gap-6 md:grid-cols-3">
                  {b.points.map(([t, d], k) => (
                    <div key={t}>
                      <dt className={`font-medium ${tones[k]}`}>{t}</dt>
                      <dd className="mt-1.5 text-[0.9875rem]">{d}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-8 flex flex-wrap items-center gap-5">
                  <Link href={SIGNUP_URL} className="btn btn-primary">Sign up Free</Link>
                  <Link href={b.href} className="link-arrow">More about {b.title}</Link>
                </p>
              </div>
            </div>
          </section>
          {i === 1 && <div className="bg-white pt-4"><CtaBand title="Ship better webpages with smarter, customised audits" text="Set your standards, audit any URL, and act on clear Pass/Fail results—plus shareable reports and bulk tools." image="features-root/image-71.webp" /></div>}
        </Fragment>
      ))}
      <div className="bg-white"><CtaBand title="Raise your website’s quality bar" text="Set the rules once—Webqa applies them everywhere, surfaces issues, and helps you prioritize what to fix next." image="features-root/young-person-intership-Photoroom-1.webp" /></div>
    </>
  );
}
