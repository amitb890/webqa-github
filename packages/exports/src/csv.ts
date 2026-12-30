// CSV download: the flat table of tabular.ts. UTF-8 with a byte-order mark (so Excel reads accents and other scripts
// correctly), comma separated, CRLF line breaks, one header row, no blank filler rows. Every result is exactly one line of
// the file: no cell holds a line break.
import type { ExportDocument } from './model.ts';
import { inline, tabular, type Cell } from './tabular.ts';

/**
 * Text that starts with = + - @ (or a tab / carriage return) is read as a formula by Excel and Google Sheets. Page titles and
 * descriptions come from other people's websites, so one could be "=HYPERLINK(...)": a single quote in front makes it plain
 * text (the OWASP recommendation). Numbers are written as they are.
 */
export function csvCell(value: Cell): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

const oneLine = (v: Cell): Cell => (typeof v === 'string' ? v.replace(/\s*[\r\n]+\s*/g, ' ').trim() : v);
const line = (cells: Cell[]) => cells.map((c) => csvCell(oneLine(c))).join(',');

export function renderCsv(doc: ExportDocument): string {
  const t = tabular(doc, inline);
  const lines = [line(t.columns.map((c) => c.header)), ...t.rows.map((r) => line(r.cells))];

  // List-shaped findings (e.g. every broken link) go below the table, each under its own heading, after a blank line.
  if (doc.kind === 'analysis') {
    for (const g of doc.groups) {
      for (const c of g.checks) {
        for (const table of c.tables) {
          lines.push('', line([`${c.label}: ${table.title}`]), line(table.columns), ...table.rows.map((r) => line(r)));
        }
      }
    }
  } else {
    for (const e of doc.entries) {
      for (const table of e.check?.tables ?? []) {
        lines.push('', line([`${e.url}: ${table.title}`]), line(table.columns), ...table.rows.map((r) => line(r)));
      }
    }
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}
