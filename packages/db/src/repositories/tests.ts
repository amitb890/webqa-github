// Everything the app reads or writes about tests. Pages and API routes call these functions and never write SQL
// themselves, so a change to the tables stays in this package.
import { and, asc, count, desc, eq, gte, ilike, inArray, lt, or, sql } from 'drizzle-orm';
import { getDb } from '../client.ts';
import { tests, testResults, type NewTest, type NewTestResult, type Test, type TestResult, type TestStatus } from '../schema.ts';

export type TestWithResults = Test & { results: TestResult[] };

/** "https://www.Example.com/a" -> "example.com". Bad input gives the input lowercased. */
export function domainOf(url: string): string {
  try { return new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(url) ? url : `https://${url}`).hostname.toLowerCase().replace(/^www\./, ''); }
  catch { return url.toLowerCase(); }
}

export async function createTest(input: Omit<NewTest, 'id' | 'domain' | 'status'>): Promise<Test> {
  const db = await getDb();
  const [row] = await db.insert(tests).values({ ...input, domain: domainOf(input.url), status: 'queued' }).returning();
  return row;
}

export async function getTest(id: number): Promise<Test | undefined> {
  const db = await getDb();
  const [row] = await db.select().from(tests).where(eq(tests.id, id)).limit(1);
  return row;
}

export async function getTestWithResults(id: number): Promise<TestWithResults | undefined> {
  const test = await getTest(id);
  if (!test) return undefined;
  const db = await getDb();
  const results = await db.select().from(testResults).where(eq(testResults.testId, id)).orderBy(asc(testResults.id));
  return { ...test, results };
}

/**
 * Moves a queued test to running. Returns false when another worker took it first, so a test never runs twice
 * even with many workers.
 */
export async function claimTest(id: number): Promise<boolean> {
  const db = await getDb();
  const rows = await db.update(tests).set({ status: 'running', startedAt: new Date() })
    .where(and(eq(tests.id, id), eq(tests.status, 'queued'))).returning({ id: tests.id });
  return rows.length === 1;
}

export async function updateTest(id: number, values: Partial<Pick<Test, 'url' | 'domain' | 'httpStatus' | 'warnings' | 'reason' | 'message'>>) {
  const db = await getDb();
  await db.update(tests).set(values).where(eq(tests.id, id));
}

export async function finishTest(id: number, status: Extract<TestStatus, 'done' | 'untestable' | 'failed'>, values: Partial<Pick<Test, 'reason' | 'message'>> = {}) {
  const db = await getDb();
  await db.update(tests).set({ ...values, status, finishedAt: new Date() }).where(eq(tests.id, id));
}

/** Saves one check's result (replacing an earlier one for the same test and key, e.g. after a re-run). */
export async function saveResult(row: Omit<NewTestResult, 'id' | 'createdAt'>) {
  const db = await getDb();
  await db.insert(testResults).values(row).onConflictDoUpdate({
    target: [testResults.testId, testResults.testKey],
    set: { checkName: row.checkName, status: row.status, rules: row.rules, output: row.output, error: row.error, durationMs: row.durationMs, createdAt: new Date() },
  });
}

/** Tests stuck in 'running' (the process stopped mid-run) go back to 'queued' so they run again. */
export async function requeueStale(olderThanMs = 5 * 60_000): Promise<number[]> {
  const db = await getDb();
  const rows = await db.update(tests).set({ status: 'queued', startedAt: null })
    .where(and(eq(tests.status, 'running'), lt(tests.startedAt, new Date(Date.now() - olderThanMs)))).returning({ id: tests.id });
  return rows.map((r) => r.id);
}

/** Ids of tests waiting to run, oldest first; with `since`, only those created after it. */
export async function queuedIds(limit = 100, since?: Date): Promise<number[]> {
  const db = await getDb();
  const where = since ? and(eq(tests.status, 'queued'), gte(tests.createdAt, since)) : eq(tests.status, 'queued');
  const rows = await db.select({ id: tests.id }).from(tests).where(where).orderBy(asc(tests.createdAt)).limit(limit);
  return rows.map((r) => r.id);
}

export type ListOptions = { q: string; sort: 'date' | 'url' | 'id'; dir: 'asc' | 'desc'; page: number; size: number };
export type ListedTest = Pick<Test, 'id' | 'url' | 'domain' | 'status' | 'createdAt'> & { passed: number; total: number };

/**
 * The Previous Tests list: search (address or id), sort and paging. Counts of passed / total checks come from
 * test_results with one grouped query for the page shown, not one query per row.
 * TODO scale: for millions of rows add a pg_trgm index on url, and keyset paging instead of OFFSET.
 */
export async function listTests(o: ListOptions): Promise<{ rows: ListedTest[]; total: number }> {
  const db = await getDb();
  const q = o.q.trim();
  const where = q
    ? or(ilike(tests.url, `%${q.replace(/[\\%_]/g, '\\$&')}%`), /^\d+$/.test(q) ? eq(tests.id, Number(q)) : undefined)
    : undefined;
  const column = { date: tests.createdAt, url: tests.url, id: tests.id }[o.sort];
  const order = o.dir === 'asc' ? asc(column) : desc(column);
  const [rows, [{ n }]] = await Promise.all([
    db.select({ id: tests.id, url: tests.url, domain: tests.domain, status: tests.status, createdAt: tests.createdAt })
      .from(tests).where(where).orderBy(order, desc(tests.id)).limit(o.size).offset((o.page - 1) * o.size),
    db.select({ n: count() }).from(tests).where(where),
  ]);
  const ids = rows.map((r) => r.id);
  const counts = ids.length ? await db.select({
    testId: testResults.testId,
    passed: sql<number>`count(*) filter (where ${testResults.status} = 'pass')`.mapWith(Number),
    total: sql<number>`count(*) filter (where ${testResults.status} <> 'error')`.mapWith(Number),
  }).from(testResults).where(inArray(testResults.testId, ids)).groupBy(testResults.testId) : [];
  const byId = new Map(counts.map((c) => [c.testId, c]));
  return { rows: rows.map((r) => ({ ...r, passed: byId.get(r.id)?.passed ?? 0, total: byId.get(r.id)?.total ?? 0 })), total: n };
}

/** Inserts a test with a fixed id (e.g. importing version 1 tests later). Existing ids are left alone. */
export async function insertTestWithId(row: Omit<NewTest, 'domain'> & { id: number; domain?: string }) {
  const db = await getDb();
  await db.insert(tests).values({ ...row, domain: row.domain ?? domainOf(row.url) }).onConflictDoNothing();
  // Keep new ids above every fixed one, so a later createTest never picks an id that is taken.
  await db.execute(sql`select setval(pg_get_serial_sequence('tests', 'id'), greatest((select max(id) from tests), (select last_value from tests_id_seq)))`);
}
