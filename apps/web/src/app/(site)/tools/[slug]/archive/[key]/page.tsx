// A saved tool run: /tools/<slug>/archive/<id>, linked from Previous Tests and shown after Test Now on a tool page.
// Same as version 1's ToolArchiveController::show: the tool's results table as it was, with an "Archived result" bar.
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { getToolRun } from '@webqa/db';
import { toolBySlug, toolGroupOf } from '@webqa/config';
import ArchivedResults from '@/components/tools/ArchivedResults';
import type { ToolAnswer } from '@/components/tools/results';
import LocalDate from '@/components/ui/LocalDate';
import { pageMetadata } from '@/lib/seo';
import '@/styles/tool.css';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string; key: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug, key } = await params;
  const tool = toolBySlug(slug);
  return pageMetadata({
    path: `/tools/${slug}/archive/${key}`,
    title: `${tool?.name ?? 'Tool'} result | Webqa`,
    description: `A saved ${tool?.name ?? 'tool'} result from Webqa.`,
    noindex: true,
  });
}

export default async function ToolArchivePage({ params }: Props) {
  const { slug, key } = await params;
  const run = await getToolRun(key);
  if (!run) notFound();
  // Keep links working if someone edits the tool part of the address.
  if (run.toolSlug !== slug) permanentRedirect(`/tools/${run.toolSlug}/archive/${key}`);
  const tool = toolBySlug(run.toolSlug);
  const group = toolGroupOf(run.toolSlug);
  if (!tool) notFound();

  const answer: ToolAnswer = { test: run.checkName, rules: run.rules, results: run.results as ToolAnswer['results'] };
  const n = run.urlCount;

  return (
    <section className="container-x pb-14 pt-8 md:pt-10">
      <div className="card min-w-0 p-6 md:p-9">
        <p className="mb-2 text-sm">
          <Link href="/test-archive" className="text-muted no-underline hover:text-brand-600">Previous Tests</Link> <span className="text-muted">/</span>{' '}
          {group && <><Link href={`/tools#${group.id}`} className="text-muted no-underline hover:text-brand-600">{group.label}</Link> <span className="text-muted">/</span>{' '}</>}
          <Link href={`/tools/${tool.slug}`} className="text-muted no-underline hover:text-brand-600">{tool.name}</Link>
        </p>
        <h1 className="h-section !text-[clamp(1.75rem,1.3rem+1.8vw,2.375rem)]">{tool.name} result</h1>

        <div className="tool-archive-banner" role="status">
          <p>
            <strong>Archived result</strong>
            <span className="tool-archive-meta">
              <LocalDate iso={run.createdAt.toISOString()} /> · {n} {n === 1 ? 'URL' : 'URLs'} tested · {run.passed} passed, {run.failed} failed
              {run.errors > 0 && `, ${run.errors} could not be tested`}
            </span>
          </p>
          <div className="tool-archive-links">
            <Link href="/test-archive">All previous tests</Link>
            <Link href={`/tools/${tool.slug}`} className="btn btn-primary">Run a new test</Link>
          </div>
        </div>

        {n > 1 && (
          <details className="tool-archive-urls">
            <summary>Show the {n} URLs tested</summary>
            <ol>{run.urls.map((u) => <li key={u}>{u}</li>)}</ol>
          </details>
        )}
      </div>
      <ArchivedResults check={run.checkName} answer={answer} />
    </section>
  );
}
