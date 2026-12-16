// The analysis page: the result of one test. Address: /analysis-report/w/<six-digit test id>.
// Rendered on the server from the stored results. A test that has not finished yet shows its progress.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { testId } from '@webqa/validation';
import { getTestWithResults } from '@webqa/db';
import ReportView from '@/components/report/ReportView';
import ReportPending from '@/components/report/ReportPending';
import ReportUntestable from '@/components/report/ReportUntestable';
import { buildReport } from '@/lib/report';
import { pageMetadata, absoluteUrl } from '@/lib/seo';
import { enqueue } from '@/server/runner';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

async function load(raw: string) {
  const id = testId.safeParse(raw);
  return id.success ? getTestWithResults(id.data) : undefined;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const test = await load((await params).id);
  return pageMetadata({
    path: `/analysis-report/w/${(await params).id}`,
    title: test ? `Test report for ${test.url} | Webqa` : 'Test report | Webqa',
    description: 'The result of a Webqa test: passed, failed and warning checks, the health score and the issues to fix.',
    noindex: true,
  });
}

export default async function ReportPage({ params }: Props) {
  const test = await load((await params).id);
  if (!test) notFound();

  if (test.status === 'queued' || test.status === 'running') {
    // An older test that never ran (e.g. a sample) runs now, the first time its report is opened.
    if (test.status === 'queued') enqueue(test.id);
    return <section className="section rp-section"><ReportPending id={test.id} url={test.url} /></section>;
  }
  if (test.status !== 'done') {
    return <section className="section rp-section"><ReportUntestable url={test.url} message={test.message ?? 'This page could not be tested.'} /></section>;
  }
  return (
    <section className="section rp-section">
      <ReportView data={buildReport(test)} shareUrl={absoluteUrl(`/analysis-report/w/${test.id}`)} />
    </section>
  );
}
