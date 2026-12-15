// Runs against a fresh embedded database in a temporary folder.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'webqa-db-'));
process.env.WEBQA_PGLITE_DIR = dir;
delete process.env.DATABASE_URL;
const db = await import('./index.ts');
after(async () => { await db.closeDb(); fs.rmSync(dir, { recursive: true, force: true }); });

test('domainOf', () => {
  assert.equal(db.domainOf('https://www.Example.com/a?b'), 'example.com');
  assert.equal(db.domainOf('shop.example.com'), 'shop.example.com');
});

test('create, claim once, save results, finish, list', async () => {
  const t = await db.createTest({ url: 'https://example.com/', testKeys: ['title'], source: 'home' });
  assert.ok(t.id >= 102282, `id ${t.id} continues after version 1`);
  assert.equal(t.status, 'queued');
  assert.equal(await db.claimTest(t.id), true);
  assert.equal(await db.claimTest(t.id), false, 'a test is claimed only once');
  await db.saveResult({ testId: t.id, testKey: 'title', checkName: 'meta-title', status: 'fail', rules: {}, output: { a: 1 } });
  await db.saveResult({ testId: t.id, testKey: 'title', checkName: 'meta-title', status: 'pass', rules: {}, output: { a: 2 } });
  await db.finishTest(t.id, 'done');
  const full = await db.getTestWithResults(t.id);
  assert.equal(full?.status, 'done');
  assert.equal(full?.results.length, 1, 'a re-run replaces the result');
  assert.equal(full?.results[0].status, 'pass');

  await db.insertTestWithId({ id: 102001, url: 'https://a-site.org', testKeys: ['title'], createdAt: new Date('2026-01-01') });
  const { rows, total } = await db.listTests({ q: '', sort: 'date', dir: 'desc', page: 1, size: 10 });
  assert.equal(total, 2);
  assert.equal(rows[0].id, t.id);
  assert.deepEqual([rows[0].passed, rows[0].total], [1, 1]);
  assert.equal((await db.listTests({ q: 'a-site', sort: 'date', dir: 'desc', page: 1, size: 10 })).total, 1);
  assert.equal((await db.listTests({ q: '102001', sort: 'date', dir: 'desc', page: 1, size: 10 })).rows[0].id, 102001);
  assert.equal((await db.listTests({ q: '100%', sort: 'date', dir: 'desc', page: 1, size: 10 })).total, 0, '% is matched literally');
});

test('tool runs: save, load, and list with analyses', async () => {
  const id = await db.saveToolRun({
    toolSlug: 'meta-title', checkName: 'meta-title', urls: ['https://shop.example.org/a', 'https://shop.example.org/b'],
    passed: 1, failed: 1, errors: 0, settings: {}, rules: {}, results: [{ url: 'https://shop.example.org/a' }],
  });
  assert.ok(db.isToolRunId(id));
  const run = await db.getToolRun(id);
  assert.equal(run?.urlCount, 2);
  assert.equal(run?.domain, 'shop.example.org');
  assert.equal(await db.getToolRun('not-a-valid-id'), undefined);

  const base = { q: '', type: '', sort: 'date' as const, dir: 'desc' as const, page: 1, size: 10 };
  const all = await db.listArchive(base);
  assert.equal(all.rows[0].kind, 'tool', 'newest first, tool runs included');
  assert.equal(all.rows[0].urlCount, 2);
  assert.ok(all.rows.some((r) => r.kind === 'analysis'));
  assert.equal(all.total, all.rows.length);

  assert.ok((await db.listArchive({ ...base, type: 'analysis' })).rows.every((r) => r.kind === 'analysis'));
  const tools = await db.listArchive({ ...base, type: 'meta-title' });
  assert.deepEqual(tools.rows.map((r) => r.id), [id]);
  assert.equal((await db.listArchive({ ...base, type: 'meta-description' })).total, 0);
  // Search finds a run by any of its URLs, not only the first.
  assert.deepEqual((await db.listArchive({ ...base, q: '/b' })).rows.map((r) => r.id), [id]);
  assert.deepEqual(await db.toolsInArchive(), ['meta-title']);
});
