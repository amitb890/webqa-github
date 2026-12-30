// Excel (XLSX) download.
//
//   analysis report:  Summary | Results | Action items | Criteria
//   tool run:         Summary | Results | Action items | one sheet per list-shaped finding
//
// "Results" of an analysis report is one block per test, as on webqa.co: the test's name, a label and value per finding, any
// list-shaped findings, then the result. Of a tool run it is the flat table of tabular.ts, one row per URL. Everything is
// built from the document model, so a new test needs no code here.
import ExcelJS from 'exceljs';
import { healthBand } from '@webqa/config';
import { RESULT_LABEL, type AnalysisDocument, type ExportCheck, type ExportDocument, type ResultStatus, type ToolDocument } from './model.ts';
import { formatDateTime } from './format.ts';
import { bullets, issuesOf, tabular, type CellKind } from './tabular.ts';

// Brand colours (apps/web/src/styles/global.css and report.css), as Excel's ARGB.
const C = {
  brand: 'FF1E5FC2', brandSoft: 'FFEDF3FD', ink: 'FF1B2230', body: 'FF556070', muted: 'FF7C8798', line: 'FFE2E8F3', page: 'FFF6F8FC', white: 'FFFFFFFF',
  link: 'FF1E5FC2',
};
const STATUS: Record<ResultStatus, { fill: string; font: string }> = {
  pass: { fill: 'FFEEF7E6', font: 'FF3B7A12' },
  warn: { fill: 'FFFDF1DC', font: 'FFA8650A' },
  fail: { fill: 'FFFDE9E6', font: 'FFC2473C' },
  'not-tested': { fill: 'FFEEF1F6', font: 'FF556070' },
};
const FONT = 'Calibri';
const MAX_CELL = 32_000; // Excel's limit is 32,767 characters per cell

const border: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: C.line } }, bottom: { style: 'thin', color: { argb: C.line } },
  left: { style: 'thin', color: { argb: C.line } }, right: { style: 'thin', color: { argb: C.line } },
};
const fill = (argb: string): ExcelJS.Fill => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });
const clip = (s: string) => (s.length > MAX_CELL ? `${s.slice(0, MAX_CELL - 1)}…` : s);

/** A sheet name Excel accepts (no : \ / ? * [ ], at most 31 characters) and that is not used yet. */
function sheetName(wb: ExcelJS.Workbook, wanted: string): string {
  const base = wanted.replace(/[:\\/?*[\]]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 31) || 'Sheet';
  let name = base;
  for (let i = 2; wb.getWorksheet(name); i++) name = `${base.slice(0, 31 - String(i).length - 1)} ${i}`;
  return name;
}

function setup(ws: ExcelJS.Worksheet, o: { landscape?: boolean; repeatHeader?: boolean } = {}) {
  ws.pageSetup = {
    paperSize: 9, // A4
    orientation: o.landscape ? 'landscape' : 'portrait',
    fitToPage: true, fitToWidth: 1, fitToHeight: 0,
    margins: { left: 0.5, right: 0.5, top: 0.6, bottom: 0.7, header: 0.3, footer: 0.3 },
    ...(o.repeatHeader ? { printTitlesRow: '1:1' } : {}),
  };
  ws.headerFooter = { oddFooter: '&L&8Webqa · webqa.co&R&8Page &P of &N' };
  ws.properties.defaultRowHeight = 18;
}

/** A banner across the top of the Summary sheet: the report's name on brand blue. */
function banner(ws: ExcelJS.Worksheet, title: string, subtitle: string, cols: number) {
  ws.mergeCells(1, 1, 1, cols);
  const t = ws.getCell(1, 1);
  t.value = title;
  t.font = { name: FONT, size: 18, bold: true, color: { argb: C.white } };
  t.fill = fill(C.brand);
  t.alignment = { vertical: 'middle', indent: 1 };
  ws.getRow(1).height = 38;
  ws.mergeCells(2, 1, 2, cols);
  const s = ws.getCell(2, 1);
  s.value = subtitle;
  s.font = { name: FONT, size: 10, color: { argb: C.brand } };
  s.fill = fill(C.brandSoft);
  s.alignment = { vertical: 'middle', indent: 1 };
  ws.getRow(2).height = 22;
}

/** A "label: value" line of the Summary sheet. */
function fact(ws: ExcelJS.Worksheet, row: number, label: string, value: ExcelJS.CellValue, o: { link?: string; color?: string; bold?: boolean; fillArgb?: string; size?: number; numFmt?: string } = {}) {
  const l = ws.getCell(row, 1);
  l.value = label;
  l.font = { name: FONT, size: 10, bold: true, color: { argb: C.muted } };
  l.alignment = { vertical: 'middle', indent: 1 };
  const v = ws.getCell(row, 2);
  v.value = o.link && typeof value === 'string' ? { text: clip(value), hyperlink: o.link } : typeof value === 'string' ? clip(value) : value;
  v.font = { name: FONT, size: o.size ?? 11, bold: o.bold, color: { argb: o.link ? C.link : o.color ?? C.ink }, underline: o.link ? true : undefined };
  v.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  if (o.fillArgb) v.fill = fill(o.fillArgb);
  if (o.numFmt) v.numFmt = o.numFmt;
  ws.getRow(row).height = Math.max(20, o.size ? o.size + 12 : 20);
}

function sectionTitle(ws: ExcelJS.Worksheet, row: number, text: string, cols: number) {
  ws.mergeCells(row, 1, row, cols);
  const c = ws.getCell(row, 1);
  c.value = text;
  c.font = { name: FONT, size: 12, bold: true, color: { argb: C.ink } };
  c.border = { bottom: { style: 'medium', color: { argb: C.brand } } };
  c.alignment = { vertical: 'middle', indent: 1 };
  ws.getRow(row).height = 26;
}

function header(row: ExcelJS.Row, from = 1) {
  row.height = 26;
  row.eachCell({ includeEmpty: false }, (cell, col) => {
    if (col < from) return;
    cell.font = { name: FONT, size: 11, bold: true, color: { argb: C.white } };
    cell.fill = fill(C.brand);
    cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true, indent: 0 };
    cell.border = border;
  });
}

const WIDTH: Record<CellKind, number> = { text: 22, long: 52, number: 9, url: 44, status: 13 };

// ---- sheets -----------------------------------------------------------------------------------------------------

const LABEL_WIDTH = 28;
const VALUE_WIDTH = 90;

/** Height for wrapped text (Google Sheets and Numbers do not work it out themselves). Wide scripts count double. */
function heightFor(value: string, width: number): number {
  const lines = value.split('\n').reduce((n, l) => n + Math.max(1, Math.ceil([...l].reduce((w, ch) => w + (ch.codePointAt(0)! >= 0x1100 ? 2 : 1), 0) / (width * 0.95))), 0);
  return Math.min(400, lines * 15 + 7);
}

/** An analysis report's Results: one block per test, under its category. */
function resultBlocks(wb: ExcelJS.Workbook, doc: AnalysisDocument) {
  const ws = wb.addWorksheet(sheetName(wb, 'Results'), { views: [{ showGridLines: false }] });
  setup(ws);
  ws.getColumn(1).width = LABEL_WIDTH;
  ws.getColumn(2).width = VALUE_WIDTH;
  let r = 1;
  for (const g of doc.groups) {
    if (!g.checks.length) continue;
    sectionTitle(ws, r, `${g.label} (${g.passed} of ${g.checks.length} passed)`, 2);
    r += 2;
    for (const c of g.checks) r = resultBlock(ws, r, c) + 1; // one empty row between two tests
  }
}

/** Draws one test from row `r` and returns the first row after it. */
function resultBlock(ws: ExcelJS.Worksheet, r: number, c: ExportCheck): number {
  ws.mergeCells(r, 1, r, 2);
  ws.getCell(r, 1).value = c.label;
  header(ws.getRow(r));
  ws.getCell(r, 1).alignment = { vertical: 'middle', indent: 1 };
  r++;

  const pair = (label: string, value: string | number, look: { fill?: string; font?: string; bold?: boolean } = {}) => {
    const l = ws.getCell(r, 1);
    l.value = label;
    l.font = { name: FONT, size: 11, bold: true, color: { argb: C.ink } };
    l.fill = fill(C.brandSoft);
    l.alignment = { vertical: 'middle', indent: 1, wrapText: true };
    l.border = border;
    const v = ws.getCell(r, 2);
    const link = typeof value === 'string' && /^https?:\/\/\S+$/i.test(value) && value.length < 2000;
    v.value = typeof value === 'number' ? value : link ? { text: value, hyperlink: value } : clip(value);
    v.font = { name: FONT, size: 11, bold: look.bold, color: { argb: look.font ?? (link ? C.link : C.ink) }, underline: link || undefined };
    if (look.fill) v.fill = fill(look.fill);
    v.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
    v.border = border;
    ws.getRow(r).height = Math.max(22, heightFor(String(value), VALUE_WIDTH));
    r++;
  };

  c.fields.forEach((f, i) => {
    const empty = f.value === null || f.value === '';
    pair(f.label, empty ? (i === 0 ? 'Not found' : 'N/A') : f.value!, f.status === 'fail' ? { fill: STATUS.fail.fill, font: STATUS.fail.font, bold: true } : empty ? { font: C.muted } : {});
  });
  const issues = issuesOf(c);
  if (issues.length) pair('Issues', bullets(issues));

  // List-shaped findings (e.g. every broken link) sit inside their test's block, with their own columns.
  for (const t of c.tables) {
    pair(t.title, t.rows.length);
    const head = ws.getRow(r++);
    t.columns.forEach((h, i) => { head.getCell(i + 1).value = h; });
    head.eachCell((cell, i) => {
      cell.font = { name: FONT, size: 11, bold: true, color: { argb: C.ink } };
      cell.fill = fill(C.line);
      cell.border = border;
      if (i > 2) ws.getColumn(i).width = Math.max(ws.getColumn(i).width ?? 0, 22);
    });
    for (const values of t.rows) {
      const row = ws.getRow(r++);
      values.forEach((v, i) => {
        const cell = row.getCell(i + 1);
        cell.value = typeof v === 'string' ? clip(v) : v;
        cell.font = { name: FONT, size: 11, color: { argb: C.ink } };
        cell.alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
        cell.border = border;
      });
      row.height = Math.max(22, ...values.map((v, i) => heightFor(String(v ?? ''), i === 0 ? LABEL_WIDTH : i === 1 ? VALUE_WIDTH : 22)));
    }
  }

  const s = STATUS[c.status];
  pair('Result', RESULT_LABEL[c.status], { fill: s.fill, font: s.font, bold: true });
  return r;
}

/** A tool run's Results: the flat table (same columns as the CSV file), styled. */
function resultsSheet(wb: ExcelJS.Workbook, doc: ToolDocument) {
  const t = tabular(doc);
  const ws = wb.addWorksheet(sheetName(wb, 'Results'), { views: [{ state: 'frozen', ySplit: 1, xSplit: 2 }] });
  setup(ws, { landscape: true, repeatHeader: true });
  ws.addRow(t.columns.map((c) => c.header));
  header(ws.getRow(1));

  t.columns.forEach((c, i) => {
    const col = ws.getColumn(i + 1);
    const longest = Math.max(0, ...t.rows.map((r) => String(r.cells[i] ?? '').split('\n').reduce((m, l) => Math.max(m, l.length), 0)));
    col.width = c.kind === 'number' ? Math.max(c.header.length + 3, 9)
      : Math.min(WIDTH[c.kind] + (c.kind === 'long' ? 14 : 0), Math.max(c.header.length + 4, c.kind === 'text' ? 14 : 24, Math.ceil(longest * 1.05)));
  });

  t.rows.forEach((r, ri) => {
    const row = ws.addRow(r.cells.map((v, i) => (typeof v === 'string' ? (t.columns[i].kind === 'url' && /^https?:\/\//i.test(v) ? { text: clip(v), hyperlink: v } : clip(v)) : v)));
    row.eachCell({ includeEmpty: true }, (cell, col) => {
      const kind = t.columns[col - 1].kind;
      cell.font = { name: FONT, size: 11, color: { argb: kind === 'url' && cell.value ? C.link : C.ink }, underline: kind === 'url' && cell.value ? true : undefined };
      cell.alignment = { vertical: 'top', horizontal: kind === 'number' ? 'right' : kind === 'status' ? 'center' : 'left', wrapText: kind !== 'url' && kind !== 'number' };
      cell.border = border;
      if (ri % 2 === 1) cell.fill = fill(C.page);
      if (kind === 'status') {
        const s = STATUS[r.status];
        cell.fill = fill(s.fill);
        cell.font = { name: FONT, size: 11, bold: true, color: { argb: s.font } };
        cell.alignment = { vertical: 'top', horizontal: 'center' };
      }
      if (r.failedCells.includes(col - 1)) cell.font = { name: FONT, size: 11, bold: true, color: { argb: STATUS.fail.font } };
    });
  });
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: t.columns.length } };
}

/** Every action item as its own row, so it can be sorted, filtered and handed to someone. */
function actionsSheet(wb: ExcelJS.Workbook, doc: ExportDocument) {
  const ws = wb.addWorksheet(sheetName(wb, 'Action items'), { views: [{ state: 'frozen', ySplit: 1 }] });
  setup(ws, { landscape: true, repeatHeader: true });
  const rows: (string | number)[][] = [];
  if (doc.kind === 'analysis') {
    let n = 0;
    for (const a of doc.actions) for (const item of a.items) rows.push([++n, a.status === 'fail' ? 'Fail' : 'Warning', a.label, item]);
    ws.addRow(['#', 'Priority', 'Test', 'What to do']);
    ws.getColumn(1).width = 6; ws.getColumn(2).width = 12; ws.getColumn(3).width = 26; ws.getColumn(4).width = 100;
  } else {
    for (const e of doc.entries) for (const item of e.check?.actions ?? []) rows.push([e.n, e.url, item]);
    ws.addRow(['#', 'URL', 'What to do']);
    ws.getColumn(1).width = 6; ws.getColumn(2).width = 44; ws.getColumn(3).width = 100;
  }
  header(ws.getRow(1));
  const last = doc.kind === 'analysis' ? 4 : 3;
  rows.forEach((r, ri) => {
    const row = ws.addRow(r.map((v) => (typeof v === 'string' ? clip(v) : v)));
    row.eachCell({ includeEmpty: true }, (cell, col) => {
      cell.font = { name: FONT, size: 11, color: { argb: C.ink } };
      cell.alignment = { vertical: 'top', wrapText: col === last, horizontal: col === 1 ? 'right' : 'left' };
      cell.border = border;
      if (ri % 2 === 1) cell.fill = fill(C.page);
    });
    if (doc.kind === 'analysis') {
      const cell = row.getCell(2);
      const s = STATUS[r[1] === 'Fail' ? 'fail' : 'warn'];
      cell.fill = fill(s.fill);
      cell.font = { name: FONT, size: 11, bold: true, color: { argb: s.font } };
      cell.alignment = { vertical: 'top', horizontal: 'center' };
    }
  });
  if (!rows.length) {
    ws.addRow([]);
    const note = ws.addRow(['', 'Nothing to fix: every test passed.']);
    note.getCell(2).font = { name: FONT, size: 11, italic: true, color: { argb: C.muted } };
  } else {
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: last } };
  }
}

function criteriaSheet(wb: ExcelJS.Workbook, doc: AnalysisDocument) {
  const ws = wb.addWorksheet(sheetName(wb, 'Criteria'), { views: [{ state: 'frozen', ySplit: 1 }] });
  setup(ws, { repeatHeader: true });
  ws.addRow(['Test', 'Rule', 'Value', 'Note']);
  header(ws.getRow(1));
  [26, 30, 52, 18].forEach((w, i) => { ws.getColumn(i + 1).width = w; });
  for (const g of doc.groups) {
    for (const c of g.checks) {
      for (const k of c.criteria) {
        const row = ws.addRow([c.label, k.name, k.value, k.note ?? (k.off ? 'Off' : '')]);
        row.eachCell({ includeEmpty: true }, (cell) => {
          cell.font = { name: FONT, size: 11, color: { argb: k.off ? C.muted : C.ink } };
          cell.alignment = { vertical: 'top', wrapText: true };
          cell.border = border;
        });
      }
    }
  }
}

/** A tool run's list-shaped findings (e.g. every broken link of one URL), each on its own sheet. */
function tableSheets(wb: ExcelJS.Workbook, doc: ToolDocument) {
  const items = doc.entries.flatMap((e) => (e.check?.tables ?? []).map((t) => ({ name: `${e.n} ${t.title}`, table: t, heading: `${e.url}: ${t.title}` })));
  for (const { name, table, heading } of items) {
    const ws = wb.addWorksheet(sheetName(wb, name), { views: [{ state: 'frozen', ySplit: 3 }] });
    setup(ws, { landscape: true, repeatHeader: false });
    ws.mergeCells(1, 1, 1, Math.max(1, table.columns.length));
    const title = ws.getCell(1, 1);
    title.value = clip(heading);
    title.font = { name: FONT, size: 13, bold: true, color: { argb: C.ink } };
    ws.addRow([]);
    ws.addRow(table.columns);
    header(ws.getRow(3));
    table.columns.forEach((c, i) => {
      const longest = Math.max(c.length, ...table.rows.map((r) => String(r[i] ?? '').length));
      ws.getColumn(i + 1).width = Math.min(70, Math.max(10, longest + 3));
    });
    table.rows.forEach((r, ri) => {
      const row = ws.addRow(r.map((v) => (typeof v === 'string' ? clip(v) : v)));
      row.eachCell({ includeEmpty: true }, (cell) => {
        cell.font = { name: FONT, size: 11, color: { argb: C.ink } };
        cell.alignment = { vertical: 'top', wrapText: true, horizontal: typeof cell.value === 'number' ? 'right' : 'left' };
        cell.border = border;
        if (ri % 2 === 1) cell.fill = fill(C.page);
      });
    });
    if (table.rows.length) ws.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: table.columns.length } };
  }
}

function summarySheet(wb: ExcelJS.Workbook, doc: ExportDocument) {
  const ws = wb.addWorksheet(sheetName(wb, 'Summary'), { views: [{ showGridLines: false }] });
  setup(ws, {});
  ws.getColumn(1).width = 24;
  ws.getColumn(2).width = 62;
  ws.getColumn(3).width = 12;
  ws.getColumn(4).width = 12;
  ws.getColumn(5).width = 14;

  if (doc.kind === 'analysis') {
    banner(ws, 'Webpage Audit Report', `Webqa · ${formatDateTime(doc.testedAt)}`, 5);
    const band = healthBand(doc.score);
    let r = 4;
    fact(ws, r++, 'Page tested', doc.url, { link: doc.url });
    if (doc.redirectedFrom) fact(ws, r++, 'Redirected from', doc.redirectedFrom);
    fact(ws, r++, 'Tested on', formatDateTime(doc.testedAt));
    fact(ws, r++, 'Report ID', doc.id);
    fact(ws, r++, 'Online report', doc.link, { link: doc.link });
    r++;
    sectionTitle(ws, r++, 'Result', 5);
    fact(ws, r++, 'Health score', `${doc.score} / 100 · ${band.name}`, { bold: true, size: 16, color: `FF${band.color.slice(1).toUpperCase()}` });
    fact(ws, r++, 'Tests run', doc.counts.total);
    fact(ws, r++, 'Passed', doc.counts.pass, { bold: true, color: STATUS.pass.font, fillArgb: STATUS.pass.fill });
    fact(ws, r++, 'Warnings', doc.counts.warn, { bold: true, color: STATUS.warn.font, fillArgb: STATUS.warn.fill });
    fact(ws, r++, 'Failed', doc.counts.fail, { bold: true, color: STATUS.fail.font, fillArgb: STATUS.fail.fill });
    r++;
    sectionTitle(ws, r++, 'Results by category', 5);
    const head = ws.getRow(r++);
    ['Category', '', 'Passed', 'Tests', 'Pass rate'].forEach((h, i) => { head.getCell(i + 1).value = h || null; });
    ws.mergeCells(head.number, 1, head.number, 2);
    header(head);
    for (const g of doc.groups) {
      const row = ws.getRow(r++);
      row.getCell(1).value = g.label;
      ws.mergeCells(row.number, 1, row.number, 2);
      row.getCell(3).value = g.passed;
      row.getCell(4).value = g.checks.length;
      row.getCell(5).value = g.checks.length ? g.passed / g.checks.length : 0;
      row.getCell(5).numFmt = '0%';
      for (let c = 1; c <= 5; c++) {
        const cell = row.getCell(c);
        cell.font = { name: FONT, size: 11, color: { argb: C.ink } };
        cell.border = border;
        cell.alignment = { vertical: 'middle', horizontal: c >= 3 ? 'center' : 'left', indent: c === 1 ? 1 : 0 };
      }
      row.height = 22;
    }
  } else {
    banner(ws, doc.tool.heading, `Webqa · ${formatDateTime(doc.testedAt)}`, 5);
    let r = 4;
    fact(ws, r++, 'Test', doc.tool.name);
    fact(ws, r++, 'Tested on', formatDateTime(doc.testedAt));
    if (doc.link) fact(ws, r++, 'Saved result', doc.link, { link: doc.link });
    r++;
    sectionTitle(ws, r++, 'Result', 5);
    const tested = doc.counts.urls - doc.counts.notTested;
    fact(ws, r++, 'URLs entered', doc.counts.urls);
    fact(ws, r++, 'Passed', doc.counts.pass, { bold: true, color: STATUS.pass.font, fillArgb: STATUS.pass.fill });
    fact(ws, r++, 'Warnings', doc.counts.warn, { bold: true, color: STATUS.warn.font, fillArgb: STATUS.warn.fill });
    fact(ws, r++, 'Failed', doc.counts.fail, { bold: true, color: STATUS.fail.font, fillArgb: STATUS.fail.fill });
    fact(ws, r++, 'Not tested', doc.counts.notTested, { bold: true, color: STATUS['not-tested'].font, fillArgb: STATUS['not-tested'].fill });
    fact(ws, r++, 'Pass rate', tested ? doc.counts.pass / tested : 0, { numFmt: '0%', bold: true });
    if (doc.criteria.length) {
      r++;
      sectionTitle(ws, r++, 'Test criteria used', 5);
      for (const k of doc.criteria) fact(ws, r++, k.name, k.off ? `${k.value} (off)` : k.note ? `${k.value} (${k.note.toLowerCase()})` : k.value);
    }
  }
  const foot = ws.getRow(ws.rowCount + 2);
  ws.mergeCells(foot.number, 1, foot.number, 5);
  foot.getCell(1).value = 'Generated by Webqa · https://webqa.co';
  foot.getCell(1).font = { name: FONT, size: 9, color: { argb: C.muted } };
  foot.getCell(1).alignment = { indent: 1 };
}

export async function renderXlsx(doc: ExportDocument): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Webqa';
  wb.company = 'Webqa';
  wb.title = doc.kind === 'analysis' ? `Webpage audit report: ${doc.url}` : `${doc.tool.heading} results`;
  wb.created = new Date(doc.testedAt);
  wb.modified = new Date(doc.testedAt);

  summarySheet(wb, doc);
  if (doc.kind === 'analysis') resultBlocks(wb, doc);
  else resultsSheet(wb, doc);
  actionsSheet(wb, doc);
  if (doc.kind === 'analysis') criteriaSheet(wb, doc);
  else tableSheets(wb, doc);
  wb.views = [{ x: 0, y: 0, width: 24000, height: 14000, firstSheet: 0, activeTab: 0, visibility: 'visible' }];
  return new Uint8Array(await wb.xlsx.writeBuffer());
}
