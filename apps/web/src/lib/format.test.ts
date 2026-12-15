import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatDate, cut } from './format.ts';

test('formatDate as on the Astro site', () => {
  assert.equal(formatDate('2026-11-13T17:53:00Z', 'UTC'), '13 Nov 2026, 5:53 pm');
  assert.equal(formatDate('2026-01-05T00:07:00Z', 'UTC'), '05 Jan 2026, 12:07 am');
});
test('cut', () => { assert.equal(cut('abcdef', 3), 'abc…'); assert.equal(cut('ab', 3), 'ab'); });
