// Sample documents for the tests and for `npm run preview`. Not part of the package's public API (index.ts does not export it).
// Everything is made by running the REAL checks in packages/checks on sample pages, so when a test is added to the registry it
// appears in these samples (and in downloads.test.ts) without any change here.
import { CHECKS, type CheckName } from '@webqa/checks';
import { testByKey, testKeyForCheck, testSettings } from '@webqa/config';
import { analysisDocument, toolDocument, type AnalysisInput, type ToolRunInput } from './build.ts';
import type { AnalysisDocument, ToolDocument } from './model.ts';

export type SamplePage = { name: string; url: string; html: string };

const page = (head: string, body = '<h1>Hello</h1><p>Sample page.</p>') => `<!doctype html><html lang="en"><head><meta charset="utf-8">${head}</head><body>${body}</body></html>`;

export const SAMPLE_PAGES: SamplePage[] = [
  {
    name: 'good',
    url: 'https://www.example.com/',
    html: page('<title>Free Examples for Writers and Designers | Example Domain</title><meta name="description" content="Example Domain offers free, ready-to-use examples for writers and designers. Browse the library, copy what you need, and publish faster today.">', '<h1>Welcome to Example Domain</h1>'),
  },
  {
    name: 'broken',
    url: 'https://shop.example.org/category/shoes?sort=price&page=2&utm_source=newsletter&utm_campaign=autumn-sale-2026-very-long-campaign-name',
    html: page('<title>Shoes</title>', '<h1>Our shoe range</h1>'),
  },
  {
    name: 'too long',
    url: 'https://blog.example.net/2026/12/the-complete-guide',
    html: page(`<title>${'The complete and absolutely exhaustive guide to everything you ever wanted to know about '.repeat(2)}</title><meta name="description" content="${'This description keeps going far beyond what any search engine would show on a results page, which is exactly what this sample is for. '.repeat(3)}">`),
  },
  {
    name: 'arabic',
    url: 'https://www.example.sa/ar/',
    html: page('<title>متجر الإلكترونيات الأول في المملكة العربية السعودية | أفضل الأسعار</title><meta name="description" content="تسوق أحدث الهواتف والحواسيب والأجهزة المنزلية بأفضل الأسعار مع شحن سريع وضمان رسمي لجميع المنتجات.">'),
  },
  {
    name: 'emoji and CJK',
    url: 'https://example.jp/ja/',
    html: page('<title>🔥 Big Sale 🔥 日本語のタイトル – Café Münster Ελληνικά Русский</title><meta name="description" content="🎉 Save big! 日本語の説明文です。Crème brûlée, naïve façade, Привет мир, γειά σου κόσμε.">'),
  },
];

const groupOf = (key: string) => testSettings.groups.find((g) => g.tests.some((t) => t.key === key))?.label ?? 'Other';

/** An analysis report of `sample`, from every registered check at its default rules. */
export function sampleAnalysis(sample: SamplePage = SAMPLE_PAGES[1], id = 101): AnalysisDocument {
  const groups: AnalysisInput['groups'] = [];
  const actions: AnalysisInput['actions'] = [];
  let pass = 0, total = 0;
  for (const name of Object.keys(CHECKS) as CheckName[]) {
    const check = CHECKS[name] as (typeof CHECKS)[CheckName] & { run: (p: object, r: unknown) => any; present: (o: any, r: unknown) => any; exportData: (o: any, r: unknown) => any };
    const key = testKeyForCheck(name) ?? name;
    const label = testByKey(key)?.label ?? name;
    const output = check.run({ html: sample.html, finalUrl: sample.url }, check.defaultRules);
    const presentation = check.present(output, check.defaultRules);
    const exportData = check.exportData(output, check.defaultRules);
    const groupLabel = groupOf(key);
    let group = groups.find((g) => g.label === groupLabel);
    if (!group) groups.push((group = { label: groupLabel, passed: 0, rows: [] }));
    group.rows.push({ key, label, presentation, exportData });
    total += 1;
    if (presentation.status === 'pass') { pass += 1; group.passed += 1; }
    else if (presentation.actions.length) actions.push({ label, status: presentation.status === 'fail' ? 'fail' : 'warn', items: presentation.actions });
  }
  actions.sort((a, b) => Number(b.status === 'fail') - Number(a.status === 'fail'));
  return analysisDocument(
    { id, url: sample.url, redirectedFrom: null, createdAt: '2026-12-15T06:03:00.000Z', score: total ? Math.round((pass / total) * 100) : 0, groups, actions },
    `https://webqa.co/analysis-report/w/${id}`,
  );
}

/** A tool run of one check over `pages` (plus one URL that could not be tested). */
export function sampleToolRun(checkName: CheckName, pages: SamplePage[] = SAMPLE_PAGES, link: string | null = 'https://webqa.co/tools/sample/archive/AbCdEfGhIjKlMnOpQrStUv'): ToolDocument {
  const check = CHECKS[checkName] as unknown as { run: (p: object, r: unknown) => unknown; defaultRules: unknown };
  const results: ToolRunInput['results'] = pages.map((p) => ({ url: p.url, testable: true, message: null, result: check.run({ html: p.html, finalUrl: p.url }, check.defaultRules) }));
  results.push({ url: 'https://down.example.com/', testable: false, message: 'The page did not answer within 10 seconds.', result: null });
  const key = testKeyForCheck(checkName) ?? checkName;
  const label = testByKey(key)?.label ?? checkName;
  return toolDocument({ tool: { slug: checkName, name: label, heading: `${label} Test` }, checkName, rules: check.defaultRules, results, createdAt: '2026-12-15T06:03:00.000Z', link });
}
