// The shared results table (public/tools-table/js/tools-page-table.js, from the tools-page-table prototype). It is
// plain JavaScript that puts itself on window.ToolsTable; these are the parts of it the tool pages use.
import type { FixDoc } from '@webqa/checks/advice-types';

/** Addresses of the files the server builds for a saved run (PDF, Excel, CSV); see lib/client/download.ts and packages/exports. */
export type ToolDownloads = { pdf: string; xlsx: string; csv: string };

export type Column<Row> = {
  key: string;
  label: string;
  cellClass?: string;
  numeric?: boolean;
  optional?: boolean;
  sortable?: boolean;
  grow?: boolean;
  compact?: boolean;
  align?: 'center';
  startShare?: number;
  minStartWidth?: number;
  render?: (row: Row, ctx: { rowNumber: number }) => string;
  value?: (row: Row, ctx: { rowNumber: number }) => string | number;
};
export type ToolsTableApi = {
  create: <Row>(container: HTMLElement, options: { columns: Column<Row>[]; visible?: string[]; data: Row[]; fileName: string; pageSizes?: number[]; downloads?: ToolDownloads }) => unknown;
  escapeHtml: (v: unknown) => string;
  badge: (text: unknown, tone: string, modifier?: string) => string;
};
declare global { interface Window { ToolsTable?: ToolsTableApi } }

/** One answer of POST /api/tools/:check. */
export type ToolResult<Output> = {
  /** The page that was tested (after redirects); for an untestable URL, the tidied address typed. */
  url: string;
  /** What the visitor typed. */
  requestedUrl?: string;
  testable: boolean;
  message: string | null;
  finalUrl: string | null;
  result: Output | null;
  fix: FixDoc | null;
};
export type RuleLine = { id: string; status: 'pass' | 'fail' | 'warn' | 'not-checked'; text: string };

/** Columns, which optional columns to show, and the rows, for one check's results table. */
export type TableDefinition<Rules = any, Output = any, Row extends { url: string; fix: FixDoc | null } = any> = {
  columns: (T: ToolsTableApi) => Column<Row>[];
  visible: (rules: Rules) => string[];
  rows: (results: ToolResult<Output>[], rules: Rules) => Row[];
};

export const RESULT_LABEL = { pass: 'Pass', warn: 'Warning', fail: 'Fail' } as const;

/** True when the typed address redirected somewhere else (ignoring a trailing slash and http/https case). */
export const redirectedFrom = (r: { url: string; requestedUrl?: string; testable: boolean }) =>
  r.testable && r.requestedUrl && r.requestedUrl !== r.url ? r.requestedUrl : '';

/** The URL cell: the tested page, and under it in grey the address typed when it redirected. */
export function urlCell(T: ToolsTableApi, row: { url: string; redirectedFrom?: string }) {
  const esc = T.escapeHtml;
  const link = `<a href="${esc(row.url)}" target="_blank" rel="nofollow noopener">${esc(row.url)}</a>`;
  return row.redirectedFrom ? `${link}<span style="display:block;margin-top:0.2rem;color:#7c8798;font-size:0.8125rem">Redirected from ${esc(row.redirectedFrom)}</span>` : link;
}

/**
 * The Content cell: the text (or a grey note), and under it "How to fix this" when the row failed. The reasons are not
 * listed here (Amit: too much in a table cell); they are in the How to fix window, and the failing columns are red.
 */
export function contentCell(T: ToolsTableApi, row: { url: string; content: string; contentNote: string; problems: string[]; fix: FixDoc | null; result?: string }) {
  const esc = T.escapeHtml;
  const text = row.content ? esc(row.content) : `<span style="color:#7c8798">${esc(row.contentNote)}</span>`;
  // A page that could not be tested has no How to fix: say why instead (one short grey line).
  if (row.result === 'Not tested') {
    const why = row.problems.filter(Boolean)[0];
    return why ? `${text}<span style="display:block;margin-top:0.25rem;color:#7c8798;font-size:0.8125rem">${esc(why)}</span>` : text;
  }
  const fix = row.fix ? `<span style="display:block;margin-top:0.35rem"><button type="button" class="see-details" style="margin-left:0" data-fix="${esc(row.url)}">How to fix this</button></span>` : '';
  return text + fix;
}
