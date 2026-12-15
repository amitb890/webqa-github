// The loader shown while a test runs. Live URL: /analysis-report. When the test is done it opens the report
// at /analysis-report/w/<id>.
import { Suspense } from 'react';
import { shippedTests } from '@webqa/config';
import TestLoader from '@/components/loader/TestLoader';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  path: '/analysis-report',
  title: 'Running your test | Webqa',
  description: 'Webqa is testing your page. The report opens when the test is complete.',
  noindex: true,
});

export default function LoaderPage() {
  // The step text under the bar: "Checking <test name>…", in the order of the test settings, shipped tests only.
  const steps = shippedTests().map((t) => t.label);
  return (
    <section className="section pt-8 md:pt-12">
      <div className="container-x">
        <Suspense fallback={<div className="card loader" />}>
          <TestLoader stepLabels={steps} />
        </Suspense>
      </div>
    </section>
  );
}
