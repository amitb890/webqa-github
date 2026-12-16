// Builds what the analysis page shows from a stored test and its results. Runs on the server.
// The wording comes from each check's advice (packages/checks/src/*/advice.ts), computed now from the stored
// result and rules, so better wording reaches old reports too.
import 'server-only';
import { getCheck, type ExportData, type FixDoc, type Presentation, type Status } from '@webqa/checks';
import { groupId, shippedGroups, testDefinitions, toolForTest } from '@webqa/config';
import type { TestWithResults } from '@webqa/db';

export const STATUS_LABEL: Record<Status, string> = { pass: 'Pass', warn: 'Warning', fail: 'Fail' };

export type ReportRow = {
  key: string;
  label: string;
  /** Tool page for "Learn more". */
  slug?: string;
  definition?: string;
  status: Status;
  presentation: Presentation;
  /** What the PDF / Excel / CSV downloads show for this test (see packages/exports). */
  exportData: ExportData;
  fix: FixDoc | null;
  /** The Google preview is shown for this test. */
  snippet: boolean;
};
export type ReportGroup = { id: string; label: string; rows: ReportRow[]; passed: number };
export type ReportAction = { key: string; label: string; status: Exclude<Status, 'pass'>; items: string[] };
export type ReportData = {
  id: number;
  /** The page that was tested (after redirects). */
  url: string;
  /** What the visitor typed, when it redirected somewhere else; otherwise null. */
  redirectedFrom: string | null;
  createdAt: string;
  groups: ReportGroup[];
  counts: { pass: number; notPassed: number; total: number };
  score: number;
  actions: ReportAction[];
};

const SNIPPET_TESTS = new Set(['title', 'description']);

const errorPresentation = (): Presentation => ({
  status: 'warn', message: 'This test could not run on this page. Please run the test again.', chips: [], lines: [], criteria: [], actions: [], hasFix: false,
});

export function buildReport(test: TestWithResults): ReportData {
  const byKey = new Map(test.results.map((r) => [r.testKey, r]));
  const groups: ReportGroup[] = shippedGroups().map((g) => {
    const rows: ReportRow[] = g.tests.filter((t) => byKey.has(t.key)).map((t) => {
      const result = byKey.get(t.key)!;
      const check = getCheck(result.checkName);
      const base = { key: t.key, label: t.title ?? t.label, slug: toolForTest(t.key)?.slug, definition: testDefinitions[t.key], snippet: SNIPPET_TESTS.has(t.key) };
      if (!check || result.status === 'error' || !result.output) {
        return { ...base, status: 'warn' as const, presentation: errorPresentation(), exportData: { fields: [] }, fix: null, snippet: false };
      }
      const presentation = check.present(result.output, result.rules);
      // Preflight warnings (e.g. an invalid certificate) belong to the page, so each test shows them too.
      for (const w of test.warnings) if (!presentation.lines.some((l) => l.text === w.message)) presentation.lines.push({ status: 'warn', text: w.message });
      return { ...base, status: presentation.status, presentation, exportData: check.exportData(result.output, result.rules), fix: presentation.hasFix ? check.howToFix(result.output, result.rules) : null };
    });
    return { id: groupId(g.label), label: g.label, rows, passed: rows.filter((r) => r.status === 'pass').length };
  }).filter((g) => g.rows.length > 0); // categories with no test that ran are hidden

  const all = groups.flatMap((g) => g.rows);
  const pass = all.filter((r) => r.status === 'pass').length;
  // Health score: the share of tests that passed, as in version 1 (passed / total x 100), over the tests that ran.
  // Warnings and failed tests count the same: not passed. Explained in the support article
  // how-webqa-calculates-the-health-score; keep the two in step.
  const score = all.length ? Math.round((pass / all.length) * 100) : 0;
  // Action items: failed first, then warnings; within each, in the order the tests appear on the page.
  const actions = all
    .filter((r): r is ReportRow & { status: 'warn' | 'fail' } => r.status !== 'pass' && r.presentation.actions.length > 0)
    .map((r) => ({ key: r.key, label: r.label, status: r.status, items: r.presentation.actions }))
    .sort((a, b) => Number(b.status === 'fail') - Number(a.status === 'fail'));

  return {
    id: test.id,
    url: test.url,
    redirectedFrom: test.requestedUrl && test.requestedUrl !== test.url ? test.requestedUrl : null,
    createdAt: test.createdAt.toISOString(),
    groups,
    counts: { pass, notPassed: all.length - pass, total: all.length },
    score,
    actions,
  };
}
