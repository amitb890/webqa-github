// Automated tests for the Meta Description test (spec: ./README.md, section 7). Run from packages/checks: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { metaDescription, rulesFromSettings, DEFAULT_RULES, type MetaDescriptionRules } from './meta-description.ts';

const page = (head: string, body = '') => ({ html: `<!doctype html><html><head>${head}</head><body>${body}</body></html>` });
const desc = (d: string, extra = '') => page(`<title>Shop</title><meta name="description" content="${d}">${extra}`);
const rules = (over: Partial<MetaDescriptionRules> = {}): MetaDescriptionRules => ({ ...structuredClone(DEFAULT_RULES), ...over });
const rule = (r: ReturnType<typeof metaDescription>, id: string) => r.rules.find((x) => x.id === id);

test('missing tag fails; other rules not checked', () => {
  const r = metaDescription(page('<title>Shop</title>'));
  assert.equal(r.status, 'fail');
  assert.equal(r.message, 'Your page has no meta description tag.');
  assert.equal(r.description, null);
  assert.equal(rule(r, 'max-length')?.status, 'not-checked');
});
test('no content attribute, empty and spaces fail as empty', () => {
  for (const head of ['<meta name="description">', '<meta name="description" content="">', '<meta name="description" content="   ">']) {
    const r = metaDescription(page(head));
    assert.equal(r.message, "Your page's meta description tag is empty.", head);
  }
});
test('entities and spaces cleaned; name in any case and quote style', () => {
  assert.equal(metaDescription(desc('Bags &amp; wallets,\n   made by hand')).description, 'Bags & wallets, made by hand');
  assert.equal(metaDescription(page("<META NAME='Description' CONTENT='Upper case tag'>")).description, 'Upper case tag');
  assert.equal(metaDescription(page('<meta content="Content first" name=description>')).description, 'Content first');
});
test('og:description, twitter:description and tags in comments or scripts are ignored', () => {
  const r = metaDescription(page('<!-- <meta name="description" content="old"> --><script>x="<meta name=\'description\' content=\'js\'>"</script><meta property="og:description" content="og"><meta name="twitter:description" content="tw">'));
  assert.equal(r.description, null);
  assert.equal(r.tagCount, 0);
});
test('two tags: first used, warning', () => {
  const r = metaDescription(desc('First description here', '<meta name="description" content="Second one">'));
  assert.equal(r.description, 'First description here');
  assert.equal(r.status, 'warn');
  assert.match(r.warnings[0].message, /2 meta description tags/);
});
test('length in visible characters', () => {
  assert.equal(metaDescription(desc('Café 👜 東京')).length, 9);
});
test('maximum length: at, above', () => {
  assert.equal(rule(metaDescription(desc('a'.repeat(160))), 'max-length')?.status, 'pass');
  const r = metaDescription(desc('a'.repeat(161)));
  assert.equal(rule(r, 'max-length')?.text, 'The meta description is 161 characters long. The maximum allowed is 160.');
  assert.equal(r.message, 'Your page has a meta description tag, but it did not pass one of the rules chosen for this test.');
});
test('minimum length: off by default, then checked', () => {
  assert.equal(rule(metaDescription(desc('Short')), 'min-length'), undefined);
  const on = rules({ minLength: { on: true, value: 50 } });
  assert.equal(rule(metaDescription(desc('Short'), on), 'min-length')?.status, 'fail');
  assert.equal(rule(metaDescription(desc('x'.repeat(50)), on), 'min-length')?.status, 'pass');
});
test('same as the meta title (when ticked)', () => {
  const on = rules({ notEqualTitle: true });
  assert.equal(rule(metaDescription(page('<title>Leather Bags</title><meta name="description" content="leather bags!">'), on), 'not-title')?.status, 'fail');
  assert.equal(rule(metaDescription(desc('Handmade leather bags, made to order.'), on), 'not-title')?.status, 'pass');
  assert.equal(rule(metaDescription(page('<meta name="description" content="No title here">'), on), 'not-title')?.text, 'The page has no meta title to compare with.');
  assert.equal(rule(metaDescription(desc('Shop')), 'not-title'), undefined);
});
test('all rules pass; first paragraph found for suggestions', () => {
  const r = metaDescription(desc('Handmade leather bags and wallets, cut and stitched by hand in our own workshop.'),
    );
  assert.equal(r.status, 'pass');
  assert.equal(r.message, 'Your page has a meta description tag and it passed all the rules chosen for this test.');
  const p = metaDescription(page('<title>x</title>', '<nav><p>Home About Contact and many other menu links here for you</p></nav><p>Short.</p><p>Every bag is cut and stitched by hand in our own workshop, made to order in full-grain leather.</p>'));
  assert.match(p.firstParagraph ?? '', /^Every bag is cut/);
});
test('rules from the website settings', () => {
  assert.deepEqual(rulesFromSettings({ max_desc_length: true, max_desc_length_val: '150', min_desc_length: true, min_desc_length_val: 70, is_desc_equal_title: true }),
    { maxLength: { on: true, value: 150 }, minLength: { on: true, value: 70 }, notEqualTitle: true });
  assert.deepEqual(rulesFromSettings({}), DEFAULT_RULES);
});
test('defaults match the website settings file', () => {
  const file = new URL('../../../config/src/test-settings.json', import.meta.url);
  const t = JSON.parse(fs.readFileSync(file, 'utf8')).groups.flatMap((g: any) => g.tests).find((x: any) => x.key === 'description');
  const settings: Record<string, unknown> = {};
  for (const row of t.rows) { settings[row.id] = row.checked; for (const p of row.parts ?? []) if (typeof p === 'object') settings[p.input] = p.value; }
  assert.deepEqual(rulesFromSettings(settings), DEFAULT_RULES);
  assert.equal(t.rows.find((r: any) => r.id === 'meta_desc').fixed, true);
});
