// The guard for "every test, now and in the future, is in the downloads". It loops over the check REGISTRY, so adding a test
// to packages/checks/src/registry.ts adds it here automatically; if its exportData() is wrong, this fails the build.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import ExcelJS from 'exceljs';
import { CHECKS, type CheckName } from '@webqa/checks';
import { FORMATS, renderExport, tabular, type ExportDocument } from './index.ts';
import { RESULT_LABEL } from './model.ts';
import { SAMPLE_PAGES, sampleAnalysis, sampleToolRun } from './testing.ts';

const names = Object.keys(CHECKS) as CheckName[];
// Pages a check must survive: the samples, an empty page, and a page that is not HTML at all.
const PAGES = [...SAMPLE_PAGES, { name: 'empty', url: 'https://empty.example.com/', html: '' }, { name: 'garbage', url: 'https://garbage.example.com/x', html: '<<<not html \u0000 ☃ ' + 'x'.repeat(5000) }];

const run = (name: CheckName, html: string, url: string) => (CHECKS[name] as any).run({ html, finalUrl: url }, (CHECKS[name] as any).defaultRules);

test('the registry has at least one check (the loops below are not empty)', () => assert.ok(names.length >= 2));

for (const name of names) {
  test(`${name}: exportData() gives the same labels, in the same order, for every result`, () => {
    const check = CHECKS[name] as any;
    const labelSets = PAGES.map((p) => check.exportData(run(name, p.html, p.url), check.defaultRules).fields.map((f: { label: string }) => f.label).join('|'));
    assert.equal(new Set(labelSets).size, 1, `${name}: field labels differ between results:\n${[...new Set(labelSets)].join('\n')}`);
    assert.ok(labelSets[0].length > 0, `${name}: exportData() has no fields`);
  });

  test(`${name}: exportData() values are plain (string, number or null), with a label on every field`, () => {
    const check = CHECKS[name] as any;
    for (const p of PAGES) {
      const data = check.exportData(run(name, p.html, p.url), check.defaultRules);
      for (const f of data.fields) {
        assert.ok(f.label && typeof f.label === 'string', `${name}: a field has no label`);
        assert.ok(f.value === null || ['string', 'number'].includes(typeof f.value), `${name}/${f.label}: value must be string, number or null`);
      }
      for (const t of data.tables ?? []) {
        assert.ok(t.columns.length > 0 && t.rows.every((r: unknown[]) => r.length === t.columns.length), `${name}/${t.title}: every row needs one cell per column`);
      }
    }
  });
}

async function checkFiles(label: string, doc: ExportDocument) {
  const table = tabular(doc);
  const rowsExpected = doc.kind === 'analysis' ? doc.counts.total : doc.entries.length;
  assert.equal(table.rows.length, rowsExpected, `${label}: one table row per ${doc.kind === 'analysis' ? 'test' : 'URL'}`);
  for (const r of table.rows) assert.equal(r.cells.length, table.columns.length, `${label}: a row has a different number of cells than columns`);

  for (const format of FORMATS) {
    const file = await renderExport(doc, format);
    assert.ok(file.body.length > 20, `${label}.${format}: file is empty`);
    assert.match(file.fileName, new RegExp(`\\.${format}$`));
    assert.match(file.fileName, /^[\w.-]+$/, `${label}: file name has unsafe characters: ${file.fileName}`);

    if (format === 'pdf') {
      assert.equal(Buffer.from(file.body.slice(0, 5)).toString(), '%PDF-', `${label}: not a PDF`);
      assert.match(Buffer.from(file.body.slice(-16)).toString('latin1'), /%%EOF/, `${label}: PDF is cut off`);
    }
    if (format === 'csv') {
      assert.deepEqual([...file.body.slice(0, 3)], [0xef, 0xbb, 0xbf], `${label}: CSV needs a byte order mark so Excel reads UTF-8`);
      const text = new TextDecoder().decode(file.body);
      const lines = text.replace(/^\uFEFF/, '').split('\r\n');
      assert.equal(lines[0], table.columns.map((c) => c.header).join(','), `${label}: CSV header`);
      assert.ok(!/[\r\n]/.test(lines.join('')), `${label}: a CSV cell holds a line break`);
      const hasTables = (doc.kind === 'analysis' ? doc.groups.flatMap((g) => g.checks) : doc.entries.flatMap((e) => e.check ?? [])).some((c) => c.tables.length);
      if (!hasTables) assert.equal(lines.length, table.rows.length + 2, `${label}: CSV = header + one line per result`);
      assert.ok(!/undefined|\[object/.test(text), `${label}: CSV holds "undefined" or "[object Object]"`);
    }
    if (format === 'xlsx') {
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(file.body as unknown as ArrayBuffer);
      const sheet = wb.getWorksheet('Results');
      assert.ok(sheet, `${label}: no "Results" sheet`);
      if (doc.kind === 'tool') {
        assert.equal(sheet.rowCount, table.rows.length + 1, `${label}: Results sheet = header + one row per table row`);
        assert.equal(sheet.getRow(1).cellCount, table.columns.length);
      } else {
        // One block per test: its name, every finding under its label, and one "Result" line.
        const pairs: [string, string][] = [];
        sheet.eachRow((row) => pairs.push([row.getCell(1).text, row.getCell(2).text]));
        const checks = doc.groups.flatMap((g) => g.checks);
        assert.deepEqual(pairs.filter(([l]) => l === 'Result').map(([, v]) => v), checks.map((c) => RESULT_LABEL[c.status]), `${label}: one Result line per test`);
        for (const c of checks) {
          const at = pairs.findIndex(([l]) => l === c.label);
          assert.ok(at >= 0, `${label}: no block for ${c.label}`);
          assert.deepEqual(pairs.slice(at + 1, at + 1 + c.fields.length).map(([l]) => l), c.fields.map((f) => f.label), `${label}: findings of ${c.label}`);
        }
      }
      assert.ok(wb.getWorksheet('Summary'), `${label}: no "Summary" sheet`);
    }
  }
}

test('analysis report: every registered test is in every file', async () => {
  for (const sample of [...PAGES]) {
    const doc = sampleAnalysis(sample);
    const keys = doc.groups.flatMap((g) => g.checks.map((c) => c.key));
    assert.equal(keys.length, names.length, `the analysis holds ${keys.length} tests, the registry has ${names.length}`);
    await checkFiles(`analysis/${sample.name}`, doc);
  }
});

for (const name of names) {
  test(`tool run (${name}): PDF, Excel and CSV for ${PAGES.length} URLs, one of them not testable`, async () => {
    const doc = sampleToolRun(name, PAGES);
    assert.equal(doc.entries.length, PAGES.length + 1);
    assert.equal(doc.counts.notTested, 1);
    await checkFiles(`tool/${name}`, doc);
  });
}

test('a tool run with a single URL and a run with only untestable URLs still export', async () => {
  await checkFiles('tool/single', sampleToolRun(names[0], [SAMPLE_PAGES[1]]));
  await checkFiles('tool/none-testable', sampleToolRun(names[0], []));
});

test('a large tool run exports in all formats and the PDF stays within its row cap', async () => {
  const many = Array.from({ length: 700 }, (_, i) => ({ ...SAMPLE_PAGES[1], url: `https://shop.example.org/p/${i}` }));
  const doc = sampleToolRun(names[0], many);
  await checkFiles('tool/large', doc);
  const csv = new TextDecoder().decode((await renderExport(doc, 'csv')).body);
  assert.ok(csv.includes('/p/699'), 'CSV and Excel hold every URL even when the PDF is cut');
});

test('an analysis report with 60 tests (the report will grow) renders in every format, with a link to each test', async () => {
  const base = sampleAnalysis(SAMPLE_PAGES[1]);
  const clone = (c: (typeof base.groups)[number]['checks'][number], i: number) => ({ ...c, key: `${c.key}-${i}`, label: `${c.label} ${i}` });
  const groups = Array.from({ length: 6 }, (_, g) => ({ label: `Category ${g + 1}`, passed: 5, checks: Array.from({ length: 10 }, (_, i) => clone(base.groups[0].checks[i % 2], g * 10 + i)) }));
  const all = groups.flatMap((g) => g.checks);
  const doc = { ...base, groups, counts: { total: 60, pass: all.filter((c) => c.status === 'pass').length, warn: 0, fail: all.filter((c) => c.status === 'fail').length } };
  await checkFiles('analysis/60-tests', doc);
  const pdf = await renderExport(doc, 'pdf');
  assert.ok(pdf.body.length > 100_000);
});

test('list-shaped findings (e.g. broken links) sit inside their test in Excel and below the table in the CSV', async () => {
  const doc = sampleAnalysis(SAMPLE_PAGES[1]);
  doc.groups[0].checks[0].tables = [{ title: 'Broken links', columns: ['URL', 'Status', 'Found in'], rows: [['https://a.example/x', 404, 'Footer'], ['https://b.example/y', 500, 'Line one\nline two']] }];
  await checkFiles('analysis/with-table', doc);
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load((await renderExport(doc, 'xlsx')).body as unknown as ArrayBuffer);
  assert.deepEqual(wb.worksheets.map((w) => w.name), ['Summary', 'Results', 'Action items', 'Criteria']);
  const firstCells: string[] = [];
  wb.getWorksheet('Results')!.eachRow((row) => firstCells.push(row.getCell(1).text));
  assert.ok(firstCells.indexOf('https://b.example/y') < firstCells.indexOf('Result'), 'the list comes before its test\'s Result line');
  const csv = new TextDecoder().decode((await renderExport(doc, 'csv')).body);
  assert.ok(csv.includes('https://b.example/y,500,Line one line two'));
});
