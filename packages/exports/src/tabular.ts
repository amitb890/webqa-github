// One flat table for every document. The CSV file is exactly this table, and the "Results" sheet of the Excel file is this
// table with colours, so the two never disagree and a new test shows up in both with no extra code.
//
//   analysis report:  URL | Category | Test | Result | Summary | Found | Details | Issues | Action items      (one row per test)
//   tool run:         # | URL | [Redirected from] | <the check's field labels> | Result | Summary | Issues | Action items   (one row per URL)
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

const text = (v: string | number | null | undefined) => (v === null || v === undefined ? '' : String(v));
const issuesOf = (c: ExportCheck) => c.results.filter((r) => r.status === 'fail' || r.status === 'warn').map((r) => r.text);

export function tabular(doc: ExportDocument): Tabular {
  return doc.kind === 'analysis' ? analysisTable(doc) : toolTable(doc);
}

function analysisTable(doc: Extract<ExportDocument, { kind: 'analysis' }>): Tabular {
  const columns: TableColumn[] = [
    { header: 'URL', kind: 'url' },
    { header: 'Category', kind: 'text' },
    { header: 'Test', kind: 'text' },
    { header: 'Result', kind: 'status' },
    { header: 'Summary', kind: 'long' },
    { header: 'Found', kind: 'long' },
    { header: 'Details', kind: 'long' },
    { header: 'Issues', kind: 'long' },
    { header: 'Action items', kind: 'long' },
  ];
  const rows: TableRow[] = [];
  for (const g of doc.groups) {
    for (const c of g.checks) {
      const [main, ...rest] = c.fields;
      rows.push({
        status: c.status,
        failedCells: main?.status === 'fail' ? [5] : [],
        cells: [
          doc.url, g.label, c.label, RESULT_LABEL[c.status], c.message,
          text(main?.value),
          rest.filter((f) => text(f.value) !== '').map((f) => `${f.label}: ${text(f.value)}`).join('\n'),
          bullets(issuesOf(c)),
          bullets(c.actions),
        ],
      });
    }
  }
  return { columns, rows };
}

function toolTable(doc: Extract<ExportDocument, { kind: 'tool' }>): Tabular {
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
        c ? bullets(issuesOf(c)) : '',
        c ? bullets(c.actions) : '',
      ],
    };
  });
  return { columns, rows };
}
