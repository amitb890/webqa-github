// Checks that the JSON files are consistent with each other. Run: npm test (in packages/config).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allTests, allTools, LIVE_TESTS, testByKey, testDefinitions, defaultValues, shippedGroups } from './index.ts';

test('test keys are unique', () => {
  const keys = allTests.map((t) => t.key);
  assert.equal(new Set(keys).size, keys.length);
});

test('every shipped test exists in test-settings.json', () => {
  for (const key of Object.keys(LIVE_TESTS)) assert.ok(testByKey(key), `unknown shipped test "${key}"`);
});

test('every tool points at a known test (or has none)', () => {
  for (const t of allTools) if (t.setting) assert.ok(testByKey(t.setting), `tool ${t.slug}: unknown setting "${t.setting}"`);
});

test('tool slugs are unique', () => {
  const slugs = allTools.map((t) => t.slug);
  assert.equal(new Set(slugs).size, slugs.length);
});

test('every test has a tooltip definition', () => {
  for (const t of allTests) assert.ok(testDefinitions[t.key], `no definition for "${t.key}"`);
});

test('setting ids are unique inside each test', () => {
  for (const t of allTests) {
    const ids: string[] = [];
    for (const r of t.rows) {
      if (r.kind === 'heading' || r.kind === 'text') continue;
      ids.push(r.id);
      if (r.kind === 'metric') ids.push(r.valueId);
      for (const p of r.parts) if (typeof p !== 'string') ids.push(p.input);
    }
    assert.equal(new Set(ids).size, ids.length, `duplicate setting id in "${t.key}"`);
  }
});

test('defaults: Meta Title', () => {
  const d = defaultValues(testByKey('title')!);
  assert.equal(d.meta_title, true);
  assert.equal(d.max_title_length, true);
  assert.equal(d.max_title_length_val, '65');
  assert.equal(d.title_casing_both, true);
  assert.equal(d.excluded_words, '');
});

test('shipped groups contain only shipped tests', () => {
  for (const g of shippedGroups()) for (const t of g.tests) assert.ok(t.key in LIVE_TESTS);
});
