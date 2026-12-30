// The export document: one neutral description of a result, which the three renderers (CSV, XLSX, PDF) turn into files.
// It holds only data (no layout, no check-specific code), so a new test never needs a change here or in a renderer.
//
//   analysis report  ->  AnalysisDocument  (one page, many tests, a health score)
//   tool run         ->  ToolDocument      (one test, many URLs)
import type { ExportField, ExportTable, RuleRow } from '@webqa/checks';

export type { ExportField, ExportTable, RuleRow };

/** The result of one test on one page. `not-tested` = the URL could not be tested (tool runs only). */
export type ResultStatus = 'pass' | 'warn' | 'fail' | 'not-tested';
export type RuleLineStatus = 'pass' | 'fail' | 'warn' | 'not-checked';

export const RESULT_LABEL: Record<ResultStatus, string> = { pass: 'Pass', warn: 'Warning', fail: 'Fail', 'not-tested': 'Not tested' };

/** One test on one page, in the words the report uses. Built from a check's `present()` and `exportData()`. */
export type ExportCheck = {
  key: string;
  /** The test's name, e.g. "Meta Title". */
  label: string;
  status: ResultStatus;
  /** One sentence: "Your page has a meta title tag and it passed all the rules chosen for this test." */
  message: string;
  /** What was found, in column order. The first field is the main finding (shown first in every file). */
  fields: ExportField[];
  /** "Test results": one line per rule, then warnings. */
  results: { status: RuleLineStatus; text: string }[];
  /** "Chosen acceptance criteria": the rules the test ran with. */
  criteria: { name: string; value: string; note?: string; off?: boolean }[];
  /** What to fix, one bullet each. Empty when the test passed. */
  actions: string[];
  /** List-shaped findings (e.g. every broken link). */
  tables: ExportTable[];
  /** The PDF's rules table: rule, what we check, what we found, result. */
  rows: RuleRow[];
  /** One short line for the PDF summary table ("54 characters long, within the maximum of 65"). */
  summary: string;
  /** The Google-style preview, for tests that have one (meta title, meta description). */
  preview?: { title: string | null; description: string | null; siteName?: string };
};

export type AnalysisGroup = { label: string; passed: number; checks: ExportCheck[] };

export type AnalysisDocument = {
  kind: 'analysis';
  /** The test id (the number in /analysis-report/w/<id>). */
  id: number;
  /** The page that was tested (after redirects). */
  url: string;
  redirectedFrom: string | null;
  /** When the test ran (ISO). */
  testedAt: string;
  /** The online report. */
  link: string;
  score: number;
  counts: { total: number; pass: number; warn: number; fail: number };
  groups: AnalysisGroup[];
  /** Action items, failed tests first, as the page lists them. */
  actions: { label: string; status: 'warn' | 'fail'; items: string[] }[];
};

export type ToolEntry = {
  /** 1-based row number, in the order the URLs were entered. */
  n: number;
  /** The page that was tested (after redirects), or the tidied address when it could not be tested. */
  url: string;
  /** What the visitor typed, when it redirected somewhere else. */
  redirectedFrom: string | null;
  /** The result; null when the URL could not be tested (then `message` says why). */
  check: ExportCheck | null;
  message: string | null;
};

export type ToolDocument = {
  kind: 'tool';
  /** The tool page: its short name ("Meta Title") and its heading ("Meta Title Test"). */
  tool: { slug: string; name: string; heading: string };
  /** When the run happened (ISO). */
  testedAt: string;
  /** The saved result online; null when it was not saved. */
  link: string | null;
  counts: { urls: number; pass: number; warn: number; fail: number; notTested: number };
  /** The rules the run used (the same for every URL). */
  criteria: ExportCheck['criteria'];
  /** Column headings of the findings (the field labels, in order). */
  columns: string[];
  entries: ToolEntry[];
};

export type ExportDocument = AnalysisDocument | ToolDocument;
export type ExportFormat = 'pdf' | 'xlsx' | 'csv';
export const FORMATS: readonly ExportFormat[] = ['pdf', 'xlsx', 'csv'];
export const isFormat = (s: unknown): s is ExportFormat => typeof s === 'string' && (FORMATS as readonly string[]).includes(s);
