import assert from 'node:assert/strict';
import { test } from 'node:test';
import { csvCell, renderCsv, fileName, isFormat } from './index.ts';
import { pdfText, shortUrl, isRtl } from './pdf/text.ts';
import { sampleAnalysis, sampleToolRun, SAMPLE_PAGES } from './testing.ts';

test('csvCell quotes commas, quotes and line breaks', () => {
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('line1\nline2'), '"line1\nline2"');
  assert.equal(csvCell(null), '');
  assert.equal(csvCell(42), '42');
});

test('csvCell stops spreadsheet formulas: a page title that starts with = + - @ is shown as text', () => {
  for (const evil of ['=HYPERLINK("http://evil","x")', '+1+1', '-2+3', '@SUM(A1)', '\t=1+1', '\r=1+1']) {
    const cell = csvCell(evil);
    assert.ok(!/^"?[=+\-@]/.test(cell), `${JSON.stringify(evil)} -> ${cell}`);
  }
  assert.equal(csvCell(-5), '-5', 'real negative numbers stay numbers');
});

test('the CSV uses CRLF line breaks and keeps every character (Arabic, emoji, CJK)', () => {
  const csv = renderCsv(sampleToolRun('meta-title', SAMPLE_PAGES));
  assert.ok(csv.includes('\r\n'));
  assert.ok(csv.includes('متجر الإلكترونيات'));
  assert.ok(csv.includes('🔥'));
  assert.ok(csv.includes('日本語'));
});

test('file names are safe and tell what they are', () => {
  const analysis = sampleAnalysis(SAMPLE_PAGES[0], 102317);
  assert.equal(fileName(analysis, 'pdf'), 'webqa-report-example.com-102317.pdf');
  const tool = sampleToolRun('meta-title');
  assert.match(fileName(tool, 'xlsx'), /^webqa-meta-title-\d+-urls-2026-12-15\.xlsx$/);
  assert.ok(isFormat('csv') && !isFormat('docx') && !isFormat(undefined));
});

test('pdfText removes emoji and control characters, marks unsupported scripts once per run, and caps the length', () => {
  assert.equal(pdfText('🔥 Sale 🔥'), 'Sale');
  assert.equal(pdfText('a\u0000b\u200Ec'), 'abc');
  assert.equal(pdfText('日本語のタイトル'), '?');
  assert.equal(pdfText('Café Münster Ελληνικά Русский'), 'Café Münster Ελληνικά Русский');
  assert.ok(pdfText('x'.repeat(5000), 100).length === 100);
  assert.ok(isRtl('متجر') && !isRtl('shop'));
  assert.equal(shortUrl('https://www.example.com/'), 'example.com');
});
