// The flat tables: one header row, then one row per result.
//
//   analysis report:  # | Category | Test | Content | Length | Details | Result | Message | Issues | What to fix | Page URL
//                     (one row per test; the CSV file only, the Excel "Results" sheet has a block per test: see xlsx.ts)
//   tool run:         # | URL | [Redirected from] | <the check's field labels> | Result | Summary | Issues | Action items
//                     (one row per URL; the CSV file and the Excel "Results" sheet)
import { RESULT_LABEL, type ExportCheck, type ExportDocument, type ResultStatus } from './model.ts';

/** How a column is drawn in Excel: widths, wrapping, alignment, links, colours. */
export type CellKind = 'text' | 'long' | 'number' | 'url' | 'status';
export type Cell = string | number | null;
export type TableColumn = { header: string; kind: CellKind };
export type TableRow = {
  cells: Cell[];
  status: ResultStatus;
  /** Indexes of the cells that are the reason the test failed (e.g. a title that is too long): drawn in red. */
  failedCells: number[];
};
export type Tabular = { columns: TableColumn[]; rows: TableRow[] };

/** "• one\n• two" for several items, the plain text for one, '' for none. */
export function bullets(items: string[]): string {
  const list = items.map((s) => s.trim()).filter(Boolean);
  return list.length > 1 ? list.map((s) => `• ${s}`).join('\n') : (list[0] ?? '');
}

/** "one | two": several items on ONE line. A line break inside a CSV cell makes rows look scattered in many viewers. */
export const inline = (items: string[]) => items.map((s) => s.trim()).filter(Boolean).join(' | ');

const text = (v: string | number | null | undefined) => (v === null || v === undefined ? '' : String(v));
export const issuesOf = (c: ExportCheck) => c.results.filter((r) => r.status === 'fail' || r.status === 'warn').map((r) => r.text);

/** `list` writes several items into one cell: `bullets` for Excel, `inline` for CSV. */
export function tabular(doc: ExportDocument, list: (items: string[]) => string = bullets): Tabular {
  return doc.kind === 'analysis' ? analysisTable(doc, list) : toolTable(doc, list);
}

function analysisTable(doc: Extract<ExportDocument, { kind: 'analysis' }>, list: (items: string[]) => string): Tabular {
  const columns: TableColumn[] = [
    { header: '#', kind: 'number' },
    { header: 'Category', kind: 'text' },
    { header: 'Test', kind: 'text' },
    { header: 'Content', kind: 'long' },
    { header: 'Length', kind: 'number' },
    { header: 'Details', kind: 'long' },
    { header: 'Result', kind: 'status' },
    { header: 'Message', kind: 'long' },
    { header: 'Issues', kind: 'long' },
    { header: 'What to fix', kind: 'long' },
    { header: 'Page URL', kind: 'url' },
  ];
  const rows: TableRow[] = [];
  for (const g of doc.groups) {
    for (const c of g.checks) {
      const [main, ...others] = c.fields;
      const length = others.find((f) => f.label === 'Length');
      const details = others.filter((f) => f !== length && text(f.value) !== '').map((f) => `${f.label}: ${text(f.value)}`);
      rows.push({
        status: c.status,
        failedCells: [...(main?.status === 'fail' ? [3] : []), ...(length?.status === 'fail' ? [4] : [])],
        cells: [
          rows.length + 1, g.label, c.label, main?.value ?? null, length?.value ?? null, list(details),
          RESULT_LABEL[c.status], c.message, list(issuesOf(c)), list(c.actions), doc.url,
        ],
      });
    }
  }
  return { columns, rows };
}

function toolTable(doc: Extract<ExportDocument, { kind: 'tool' }>, list: (items: string[]) => string): Tabular {
  const withRedirect = doc.entries.some((e) => e.redirectedFrom);
  const kindOf = (i: number): CellKind => {
    const values = doc.entries.map((e) => e.check?.fields[i]?.value).filter((v) => v !== null && v !== undefined && v !== '');
    if (values.length && values.every((v) => typeof v === 'number')) return 'number';
    return values.some((v) => String(v).length > 48) ? 'long' : 'text';
  };
  const columns: TableColumn[] = [
    { header: '#', kind: 'number' },
    { header: 'URL', kind: 'url' },
    ...(withRedirect ? [{ header: 'Redirected from', kind: 'url' as const }] : []),
    ...doc.columns.map((header, i) => ({ header, kind: kindOf(i) })),
    { header: 'Result', kind: 'status' },
    { header: 'Summary', kind: 'long' },
    { header: 'Issues', kind: 'long' },
    { header: 'Action items', kind: 'long' },
  ];
  const lead = withRedirect ? 3 : 2; // cells before the first field
  const rows: TableRow[] = doc.entries.map((e) => {
    const c = e.check;
    const fieldCells: Cell[] = doc.columns.map((_, i) => {
      const v = c?.fields[i]?.value;
      return v === undefined || v === '' ? null : v;
    });
    return {
      status: c ? c.status : 'not-tested',
      failedCells: c ? c.fields.flatMap((f, i) => (f.status === 'fail' ? [lead + i] : [])) : [],
      cells: [
        e.n, e.url, ...(withRedirect ? [e.redirectedFrom] : []), ...fieldCells,
        RESULT_LABEL[c ? c.status : 'not-tested'],
        c ? c.message : e.message,
        c ? list(issuesOf(c)) : '',
        c ? list(c.actions) : '',
      ],
    };
  });
  return { columns, rows };
}
