// The shared results table (public/tools-table/js/tools-page-table.js, from the tools-page-table prototype). It is
// plain JavaScript that puts itself on window.ToolsTable; these are the parts of it the tool pages use.
import type { FixDoc } from '@webqa/checks/advice-types';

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
  create: <Row>(container: HTMLElement, options: { columns: Column<Row>[]; visible: string[]; data: Row[]; fileName: string }) => unknown;
  escapeHtml: (v: unknown) => string;
  badge: (text: unknown, tone: string, modifier?: string) => string;
};
declare global { interface Window { ToolsTable?: ToolsTableApi } }

/** One answer of POST /api/tools/:check. */
export type ToolResult<Output> = {
  url: string;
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

/** The Content cell: the text (or a grey note), and under it in red why the row failed, plus "How to fix this". */
export function contentCell(T: ToolsTableApi, row: { url: string; content: string; contentNote: string; problems: string[]; fix: FixDoc | null }) {
  const esc = T.escapeHtml;
  const text = row.content ? esc(row.content) : `<span style="color:#7c8798">${esc(row.contentNote)}</span>`;
  const fix = row.fix ? ` <button type="button" class="see-details" data-fix="${esc(row.url)}">How to fix this</button>` : '';
  const why = row.problems.length
    ? `<ul style="margin:0.35rem 0 0;padding:0;list-style:none;color:#c2473c;font-size:0.8125rem;line-height:1.4">${row.problems.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>${fix}`
    : '';
  return text + why;
}
