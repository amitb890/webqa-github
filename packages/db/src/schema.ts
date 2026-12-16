// Database tables (PostgreSQL, Drizzle ORM). Change a table here, then run `npm run db:generate` to write the
// migration (SQL in ../migrations) and `npm run db:migrate` to apply it.
//
// Lessons from version 1 (see the wiki, version-1.html): no page HTML in the database, one row per check result
// (not one JSON blob per URL), indexes on what lists sort and filter by, and the work runs outside the web request.
import { sql } from 'drizzle-orm';
import { bigint, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

export const testStatus = pgEnum('test_status', ['queued', 'running', 'done', 'untestable', 'failed']);
export const resultStatus = pgEnum('result_status', ['pass', 'warn', 'fail', 'error']);

/** A test run of one page, started from a Test Now form. Ids continue from version 1 (the last live id was 102281). */
export const tests = pgTable('tests', {
  id: bigint('id', { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({ startWith: 102282 }),
  /** The page that was tested: the address after redirects (e.g. typed http://problogger.net -> https://problogger.com/). */
  url: text('url').notNull(),
  /** What the visitor typed, tidied (https:// added, #fragment dropped). Equal to url when there was no redirect. */
  requestedUrl: text('requested_url'),
  /** Host without www., for search and for grouping by site later. */
  domain: text('domain').notNull(),
  httpStatus: bigint('http_status', { mode: 'number' }),
  status: testStatus('status').notNull().default('queued'),
  /** Which form started it: home, footer, report, features, tools, other. */
  source: text('source').notNull().default('other'),
  /** The test keys the visitor left ticked, e.g. ['title', 'description']. */
  testKeys: text('test_keys').array().notNull(),
  /** The settings of each test as sent, keyed by test key. */
  settings: jsonb('settings').$type<Record<string, Record<string, boolean | string>>>().notNull().default({}),
  flags: jsonb('flags').$type<Record<string, unknown>>(),
  /** Preflight warnings, e.g. an invalid SSL certificate. */
  warnings: jsonb('warnings').$type<{ code: string; message: string }[]>().notNull().default([]),
  /** Why the page could not be tested (status 'untestable'), shown to the visitor. */
  reason: text('reason'),
  message: text('message'),
  /** Room for accounts and projects later; no foreign keys until those tables exist. */
  userId: uuid('user_id'),
  projectId: uuid('project_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  startedAt: timestamp('started_at', { withTimezone: true }),
  finishedAt: timestamp('finished_at', { withTimezone: true }),
}, (t) => [
  index('tests_created_at_idx').on(t.createdAt.desc()),
  index('tests_domain_idx').on(t.domain),
  index('tests_user_idx').on(t.userId, t.createdAt.desc()),
  // Queued and running rows are few; a partial index keeps "what is waiting" fast however big the table gets.
  index('tests_open_idx').on(t.status, t.createdAt).where(sql`${t.status} in ('queued', 'running')`),
]);

/** One row per check per test. `output` is what the check returned (small: no page HTML). */
export const testResults = pgTable('test_results', {
  id: bigint('id', { mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
  testId: bigint('test_id', { mode: 'number' }).notNull().references(() => tests.id, { onDelete: 'cascade' }),
  /** Test key from packages/config (e.g. 'title'). */
  testKey: text('test_key').notNull(),
  /** Check that ran it (e.g. 'meta-title'). */
  checkName: text('check_name').notNull(),
  status: resultStatus('status').notNull(),
  /** The rules the check ran with (from the settings). */
  rules: jsonb('rules').notNull(),
  output: jsonb('output'),
  /** For status 'error': what went wrong (for the team, not shown to visitors). */
  error: text('error'),
  durationMs: bigint('duration_ms', { mode: 'number' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex('test_results_test_key_idx').on(t.testId, t.testKey),
]);

/**
 * A run of a tool page (/tools/<slug>): one check on up to 100 URLs. Saved so it shows in Previous Tests and can be
 * reopened at /tools/<slug>/archive/<id>, like version 1's "tool-..." archive. The results are kept as one JSON list
 * because a run is only ever read as a whole (the results table); the summary columns serve the archive list.
 */
export const toolRuns = pgTable('tool_runs', {
  /** Random and unguessable: the address of the saved result. */
  id: text('id').primaryKey(),
  /** Tool page slug, e.g. 'meta-title'. */
  toolSlug: text('tool_slug').notNull(),
  /** Check that ran (e.g. 'meta-title'). */
  checkName: text('check_name').notNull(),
  /** The first URL and its host (the archive list shows these, "+N more" for the rest). */
  url: text('url').notNull(),
  domain: text('domain').notNull(),
  urls: text('urls').array().notNull(),
  urlCount: integer('url_count').notNull(),
  passed: integer('passed').notNull(),
  failed: integer('failed').notNull(),
  /** URLs that could not be tested. */
  errors: integer('errors').notNull(),
  settings: jsonb('settings').$type<Record<string, boolean | string>>().notNull().default({}),
  rules: jsonb('rules').notNull(),
  /** What the tool API answered for each URL, in order. */
  results: jsonb('results').$type<unknown[]>().notNull(),
  userId: uuid('user_id'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index('tool_runs_created_at_idx').on(t.createdAt.desc()),
  index('tool_runs_tool_idx').on(t.toolSlug, t.createdAt.desc()),
  index('tool_runs_domain_idx').on(t.domain),
]);

export type Test = typeof tests.$inferSelect;
export type NewTest = typeof tests.$inferInsert;
export type TestResult = typeof testResults.$inferSelect;
export type NewTestResult = typeof testResults.$inferInsert;
export type ToolRun = typeof toolRuns.$inferSelect;
export type NewToolRun = typeof toolRuns.$inferInsert;
export type TestStatus = (typeof testStatus.enumValues)[number];
