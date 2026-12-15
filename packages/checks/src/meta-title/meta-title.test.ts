// Automated tests for the Meta Title test (spec: ./README.md, section 8). Run from packages/checks: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { metaTitle, rulesFromSettings, DEFAULT_RULES, type MetaTitleRules } from './meta-title.ts';
import { checkCasing } from '../shared/casing.ts';

const page = (head: string, body = '') => ({ html: `<!doctype html><html><head>${head}</head><body>${body}</body></html>` });
const withTitle = (t: string, body = '') => page(`<title>${t}</title>`, body);
const rules = (over: Partial<MetaTitleRules> = {}): MetaTitleRules => ({ ...structuredClone(DEFAULT_RULES), ...over });
const rule = (r: ReturnType<typeof metaTitle>, id: string) => r.rules.find((x) => x.id === id);

// ---- finding the title ----
test('missing title fails, other rules not checked', () => {
  const r = metaTitle(page('<meta charset="utf-8">', '<h1>Hi</h1>'));
  assert.equal(r.status, 'fail');
  assert.equal(r.message, 'Your page has no meta title tag.');
  assert.equal(r.title, null);
  assert.equal(rule(r, 'present')?.status, 'fail');
  for (const id of ['max-length', 'not-h1', 'casing']) assert.equal(rule(r, id)?.status, 'not-checked', id);
  assert.match(r.actions[0], /Add a <title> tag/);
});
test('empty title and a title of spaces fail as empty', () => {
  for (const t of ['', '   ', '&nbsp;', '\n\t ']) {
    const r = metaTitle(withTitle(t));
    assert.equal(r.status, 'fail', JSON.stringify(t));
    assert.equal(r.message, "Your page's meta title tag is empty.");
  }
});
test('entities decoded and spaces cleaned', () => {
  const r = metaTitle(withTitle('\n  Bags &amp; Wallets &#8211; Example&nbsp;Store\n'));
  assert.equal(r.title, 'Bags & Wallets – Example Store');
});
test('an SVG title, a commented-out title and a title inside a script are ignored', () => {
  const html = '<html><head><!-- <title>Old</title> --><script>var t="<title>x</title>"</script><title>Real Title</title></head><body><svg><title>Icon</title></svg></body></html>';
  const r = metaTitle({ html });
  assert.equal(r.title, 'Real Title');
  assert.equal(r.titleCount, 1);
});
test('two titles: the first is used, with a warning', () => {
  const r = metaTitle(page('<title>First Title</title><title>Second Title</title>'));
  assert.equal(r.title, 'First Title');
  assert.equal(r.status, 'warn');
  assert.equal(r.warnings[0].code, 'several-titles');
  assert.match(r.warnings[0].message, /2 meta title tags/);
});
test('title tag with attributes and upper case', () => {
  assert.equal(metaTitle({ html: '<HTML><HEAD><TITLE lang="en">Upper Case Page</TITLE></HEAD></HTML>' }).title, 'Upper Case Page');
});

// ---- length ----
test('length counts visible characters', () => {
  assert.equal(metaTitle(withTitle('Café')).length, 4);
  assert.equal(metaTitle(withTitle('Shop 👜')).length, 6);
  assert.equal(metaTitle(withTitle('東京のおすすめ')).length, 7);
});
test('maximum length: at, below and above', () => {
  const r65 = metaTitle(withTitle('A'.repeat(65)), rules({ casing: { on: false, mode: 'either' } }));
  assert.equal(rule(r65, 'max-length')?.status, 'pass');
  const r66 = metaTitle(withTitle('A'.repeat(66)), rules({ casing: { on: false, mode: 'either' } }));
  assert.equal(rule(r66, 'max-length')?.status, 'fail');
  assert.equal(rule(r66, 'max-length')?.text, 'The meta title is 66 characters long. The maximum allowed is 65.');
  assert.match(r66.actions[0], /Shorten the meta title to 65 characters or fewer \(now 66\)/);
});
test('minimum length: off by default, then checked', () => {
  assert.equal(rule(metaTitle(withTitle('Shop')), 'min-length'), undefined);
  const on = rules({ minLength: { on: true, value: 10 } });
  assert.equal(rule(metaTitle(withTitle('Shop')), 'min-length'), undefined);
  assert.equal(rule(metaTitle(withTitle('Shop'), on), 'min-length')?.status, 'fail');
  assert.equal(rule(metaTitle(withTitle('Shop Bags!'), on), 'min-length')?.status, 'pass'); // exactly 10
});

// ---- H1 ----
test('title equal to H1 (ignoring case, spaces and end punctuation) fails', () => {
  const r = metaTitle(withTitle('Leather Bags', '<h1>  leather   bags! </h1>'));
  assert.equal(rule(r, 'not-h1')?.status, 'fail');
  assert.match(rule(r, 'not-h1')!.text, /same as the H1 heading/);
});
test('title equal to the second H1 fails; different from all passes; no H1 passes', () => {
  assert.equal(rule(metaTitle(withTitle('Leather Bags', '<h1>Shop</h1><h1>Leather <em>Bags</em></h1>')), 'not-h1')?.status, 'fail');
  assert.equal(rule(metaTitle(withTitle('Leather Bags | Example Store', '<h1>Leather Bags</h1>')), 'not-h1')?.status, 'pass');
  const none = rule(metaTitle(withTitle('Leather Bags')), 'not-h1');
  assert.equal(none?.status, 'pass');
  assert.match(none!.text, /no H1/);
});
test('H1 rule off', () => {
  assert.equal(rule(metaTitle(withTitle('Bags', '<h1>Bags</h1>'), rules({ notEqualH1: false })), 'not-h1'), undefined);
});

// ---- casing ----
const casing = (title: string, mode: 'either' | 'title' | 'sentence', words = '') =>
  rule(metaTitle(withTitle(title), rules({ casing: { on: true, mode }, excludedWords: { on: !!words, words } })), 'casing');

test('title case', () => {
  assert.equal(casing('Handmade Leather Bags and Wallets', 'title')?.status, 'pass');
  assert.equal(casing('Handmade Leather Bags And Wallets', 'title')?.status, 'pass');
  assert.equal(casing('The Best Bags of the Year', 'title')?.status, 'pass');
  assert.equal(casing('the Best Bags', 'title')?.status, 'fail'); // joining word first
  const f = casing('Handmade leather bags', 'title');
  assert.equal(f?.status, 'fail');
  assert.equal(f?.detail, 'Words to change: "leather", "bags".');
});
test('sentence case, each part its own sentence', () => {
  assert.equal(casing('Handmade leather bags and wallets', 'sentence')?.status, 'pass');
  assert.equal(casing('Handmade leather bags | Example store', 'sentence')?.status, 'pass');
  assert.equal(casing('SEO tips: How to write a title', 'sentence')?.status, 'pass');
  assert.equal(casing('2026 guide to leather bags', 'sentence')?.status, 'pass');
  assert.equal(casing('2026 Guide to Leather Bags', 'title')?.status, 'pass');
  assert.equal(casing('Handmade Leather Bags', 'sentence')?.status, 'fail');
  assert.equal(casing('handmade leather bags', 'sentence')?.status, 'fail');
});
test('either: passes with one of the two, fails with neither', () => {
  assert.equal(casing('Handmade Leather Bags', 'either')?.status, 'pass');
  assert.equal(casing('Handmade leather bags', 'either')?.status, 'pass');
  const f = casing('handmade Leather bags', 'either');
  assert.equal(f?.status, 'fail');
  assert.equal(f?.text, 'Casing: neither title case nor sentence case.');
});
test('skipped words: digits, acronyms, inner capitals, symbols, edge punctuation', () => {
  assert.equal(casing('Best SEO tools for 2026', 'sentence')?.status, 'pass');
  assert.equal(casing('Free SEO Tools for 2026', 'title')?.status, 'pass');
  assert.equal(casing('Repair your iPhone with WordPress help', 'sentence')?.status, 'pass');
  assert.equal(casing('Bags (Free) & Wallets – Sale', 'title')?.status, 'pass');
  assert.equal(casing('Long-Term Storage', 'title')?.status, 'pass');
  assert.equal(casing('Long-term storage', 'sentence')?.status, 'pass');
  assert.equal(casing('HANDMADE LEATHER BAGS', 'either')?.status, 'pass'); // only acronym-like words: not applicable
  assert.equal(casing('HANDMADE LEATHER BAGS', 'either')?.text, 'Casing: not applicable (no words to check).');
});
test('excluded words (comma separated, any case) are skipped', () => {
  assert.equal(casing('Shop leather bags in London', 'sentence')?.status, 'fail');
  assert.equal(casing('Shop leather bags in London', 'sentence', 'london')?.status, 'pass');
  assert.equal(casing('Handmade bags | Example Store', 'sentence', 'Example Store')?.status, 'pass');
  assert.equal(casing('Handmade bags | Example Store', 'sentence', ' example , store ')?.status, 'pass');
});
test('excluded words are only used when the setting is ticked', () => {
  const r = metaTitle(withTitle('Shop leather bags in London'), rules({ casing: { on: true, mode: 'sentence' }, excludedWords: { on: false, words: 'London' } }));
  assert.equal(rule(r, 'casing')?.status, 'fail');
});
test('titles with only numbers or caseless scripts: not applicable', () => {
  assert.equal(casing('2026 | 404', 'title')?.status, 'pass');
  assert.equal(metaTitle(withTitle('東京のおすすめ')).casing, 'not-applicable');
});
test('casing off', () => {
  assert.equal(rule(metaTitle(withTitle('handmade Leather bags'), rules({ casing: { on: false, mode: 'either' } })), 'casing'), undefined);
});
test('detected casing reported', () => {
  assert.equal(checkCasing('Handmade Leather Bags').detected, 'title');
  assert.equal(checkCasing('Handmade leather bags').detected, 'sentence');
  assert.equal(checkCasing('handmade Leather bags').detected, 'neither');
});

// ---- whole result ----
test('all rules pass', () => {
  const r = metaTitle(withTitle('Handmade Leather Bags and Wallets | Example Store', '<h1>Leather bags</h1>'));
  assert.equal(r.status, 'pass');
  assert.equal(r.message, 'Your page has a meta title tag and it passed all the rules chosen for this test.');
  assert.deepEqual(r.actions, []);
  assert.deepEqual(r.rules.map((x) => x.id), ['present', 'max-length', 'not-h1', 'casing']);
});
test('two failures counted in the message', () => {
  const r = metaTitle(withTitle('handmade Leather bags and wallets for everyday use and travel, made by hand', '<h1>Shop</h1>'));
  assert.equal(r.status, 'fail');
  assert.equal(r.message, 'Your page has a meta title tag, but it did not pass two of the rules chosen for this test.');
  assert.equal(r.actions.length, 2);
});
test('all optional rules off: only the title must exist', () => {
  const off: MetaTitleRules = { maxLength: { on: false, value: 65 }, minLength: { on: false, value: 10 }, notEqualH1: false, casing: { on: false, mode: 'either' }, excludedWords: { on: false, words: '' } };
  const r = metaTitle(withTitle('x'), off);
  assert.equal(r.status, 'pass');
  assert.deepEqual(r.rules.map((x) => x.id), ['present']);
});

// ---- settings ----
test('rules from the website settings', () => {
  const r = rulesFromSettings({ max_title_length: true, max_title_length_val: '50', min_title_length: '1', min_title_length_val: 20, is_title_equal_h1: false, enableTitleCasingChecks: true, title_casing_sentence: true, is_excluded_words: true, excluded_words: 'London' });
  assert.deepEqual(r, { maxLength: { on: true, value: 50 }, minLength: { on: true, value: 20 }, notEqualH1: false, casing: { on: true, mode: 'sentence' }, excludedWords: { on: true, words: 'London' } });
  assert.deepEqual(rulesFromSettings({}), DEFAULT_RULES);
  assert.equal(rulesFromSettings({ radioTitleCasing: 'title_casing_camel' }).casing.mode, 'title');
  assert.equal(rulesFromSettings({ max_title_length_val: 'abc' }).maxLength.value, 65);
});
test('defaults match the website settings file', () => {
  const file = new URL('../../../config/src/test-settings.json', import.meta.url);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  const t = data.groups.flatMap((g: any) => g.tests).find((x: any) => x.key === 'title');
  const settings: Record<string, unknown> = {};
  for (const row of t.rows) {
    settings[row.id] = row.checked;
    for (const p of row.parts ?? []) if (typeof p === 'object') settings[p.input] = p.value;
  }
  assert.deepEqual(rulesFromSettings(settings), DEFAULT_RULES);
  assert.equal(t.rows.find((r: any) => r.id === 'meta_title').fixed, true, '"must have a meta title" is a fixed rule');
});

test('casing details for the "See details" window', () => {
  const r = metaTitle(withTitle('Trump, Putin and Xi plan historic SEO meeting in 2026'), rules({ casing: { on: true, mode: 'either' }, excludedWords: { on: true, words: 'Trump' } }));
  const d = r.casingDetail!;
  assert.equal(d.mode, 'either');
  assert.equal(d.passed, false);
  assert.deepEqual(d.titleCaseBreakers, ['plan', 'historic', 'meeting']);
  assert.deepEqual(d.sentenceCaseBreakers, ['Putin', 'Xi']);
  assert.deepEqual(d.skippedWords, ['Trump', 'SEO', '2026']);
  assert.equal(d.excludedWords, 'Trump');
  assert.equal(metaTitle(withTitle('Bags'), rules({ casing: { on: false, mode: 'either' } })).casingDetail, null);
});
