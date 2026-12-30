// Builds the export documents (model.ts) from what the website already has:
//   - an analysis report (ReportData, built by apps/web/src/lib/report.ts) -> analysisDocument()
//   - a saved tool run (the rows of POST /api/tools/:check, kept in tool_runs) -> toolDocument()
// Both go through each check's own present() / exportData() (packages/checks), so a new test needs nothing here.
import { getCheck, type ExportData, type Presentation } from '@webqa/checks';
import { testByKey, testKeyForCheck } from '@webqa/config';
import type { AnalysisDocument, ExportCheck, ResultStatus, ToolDocument, ToolEntry } from './model.ts';

/** One test on one page: the report's wording (Presentation) plus the check's labelled findings (ExportData). */
export function exportCheck(key: string, label: string, p: Presentation, data: ExportData): ExportCheck {
  return {
    key,
    label,
    status: p.status,
    message: p.message,
    fields: data.fields,
    results: p.lines.map((l) => ({ status: l.status, text: l.text })),
    criteria: p.criteria.map((c) => ({ name: c.name, value: c.value, ...(c.note ? { note: c.note } : {}), ...(c.off ? { off: true } : {}) })),
    actions: p.actions,
    tables: data.tables ?? [],
    // A check without its own rules table gets one row per "Test results" line.
    rows: p.rows ?? p.lines.map((l) => ({ rule: '', check: '', found: l.text, status: l.status })),
    summary: p.summary ?? p.message,
    ...(p.snippet ? { preview: { title: p.snippet.title, description: p.snippet.description, siteName: p.snippet.siteName } } : {}),
  };
}

// ---- Analysis report -------------------------------------------------------------------------------------------

/**
 * The part of ReportData (apps/web/src/lib/report.ts) the export needs. ReportData fits it as it is; it is written out here
 * so this package does not depend on the app.
 */
export type AnalysisInput = {
  id: number;
  url: string;
  redirectedFrom: string | null;
  createdAt: string;
  score: number;
  groups: {
    label: string;
    passed: number;
    rows: { key: string; label: string; presentation: Presentation; exportData: ExportData }[];
  }[];
  actions: { label: string; status: 'warn' | 'fail'; items: string[] }[];
};

export function analysisDocument(report: AnalysisInput, link: string): AnalysisDocument {
  const groups = report.groups.map((g) => ({
    label: g.label,
    passed: g.passed,
    checks: g.rows.map((r) => exportCheck(r.key, r.label, r.presentation, r.exportData)),
  }));
  const all = groups.flatMap((g) => g.checks);
  const count = (s: ResultStatus) => all.filter((c) => c.status === s).length;
  return {
    kind: 'analysis',
    id: report.id,
    url: report.url,
    redirectedFrom: report.redirectedFrom,
    testedAt: report.createdAt,
    link,
    score: report.score,
    counts: { total: all.length, pass: count('pass'), warn: count('warn'), fail: count('fail') },
    groups,
    actions: report.actions,
  };
}

// ---- Tool run --------------------------------------------------------------------------------------------------

/** One answer of POST /api/tools/:check, as it is saved in tool_runs.results. */
export type ToolResultInput = {
  url: string;
  requestedUrl?: string;
  testable: boolean;
  message: string | null;
  result: unknown;
};

export type ToolRunInput = {
  tool: { slug: string; name: string; heading: string };
  /** The check that ran, e.g. 'meta-title'. */
  checkName: string;
  rules: unknown;
  results: ToolResultInput[];
  createdAt: Date | string;
  /** The saved result's address, e.g. https://webqa.co/tools/meta-title/archive/<id>. */
  link: string | null;
};

export function toolDocument(run: ToolRunInput): ToolDocument {
  const check = getCheck(run.checkName);
  if (!check) throw new Error(`Unknown check "${run.checkName}"`);
  const key = testKeyForCheck(run.checkName) ?? run.checkName;
  const label = testByKey(key)?.label ?? run.tool.name;

  const entries: ToolEntry[] = run.results.map((r, i) => {
    const redirectedFrom = r.testable && r.requestedUrl && r.requestedUrl !== r.url ? r.requestedUrl : null;
    if (!r.testable || !r.result) return { n: i + 1, url: r.url, redirectedFrom, check: null, message: r.message ?? 'This page could not be tested.' };
    const p = check.present(r.result, run.rules);
    return { n: i + 1, url: r.url, redirectedFrom, check: exportCheck(key, label, p, check.exportData(r.result, run.rules)), message: null };
  });

  const tested = entries.filter((e) => e.check);
  const count = (s: ResultStatus) => tested.filter((e) => e.check!.status === s).length;
  // Every URL ran with the same rules, so the first result's criteria stand for the whole run; the columns are the field
  // labels of the first result (a check keeps its labels the same for every result).
  const first = tested[0]?.check;
  return {
    kind: 'tool',
    tool: run.tool,
    testedAt: new Date(run.createdAt).toISOString(),
    link: run.link,
    counts: { urls: entries.length, pass: count('pass'), warn: count('warn'), fail: count('fail'), notTested: entries.length - tested.length },
    criteria: first?.criteria ?? [],
    columns: first?.fields.map((f) => f.label) ?? [],
    entries,
  };
}
