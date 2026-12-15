// Tool runs, and the Previous Tests list (/test-archive), which shows website analyses and tool runs together,
// newest first, like version 1's archive (PagesController::testResults + ToolArchiveController).
import { randomBytes } from 'node:crypto';
import { eq, sql, type SQL } from 'drizzle-orm';
import { getDb } from '../client.ts';
import { tests, toolRuns, type NewToolRun, type ToolRun } from '../schema.ts';
import { domainOf } from './tests.ts';

/** A random, unguessable id for a saved tool run (22 characters, safe in an address). */
export const newToolRunId = () => randomBytes(16).toString('base64url');
export const isToolRunId = (s: string) => /^[A-Za-z0-9_-]{22}$/.test(s);

export type ToolRunInput = Omit<NewToolRun, 'id' | 'url' | 'domain' | 'urlCount' | 'createdAt'>;

/** Saves a tool run and returns its id. */
export async function saveToolRun(run: ToolRunInput): Promise<string> {
  const db = await getDb();
  const id = newToolRunId();
  const first = run.urls[0] ?? '';
  await db.insert(toolRuns).values({ ...run, id, url: first, domain: domainOf(first), urlCount: run.urls.length });
  return id;
}

export async function getToolRun(id: string): Promise<ToolRun | undefined> {
  if (!isToolRunId(id)) return undefined;
  const db = await getDb();
  const [row] = await db.select().from(toolRuns).where(eq(toolRuns.id, id)).limit(1);
  return row;
}

/** '' = everything, 'analysis' = website analyses only, any other value = runs of that tool (its slug). */
export type ArchiveOptions = { q: string; type: string; sort: 'date' | 'url' | 'id'; dir: 'asc' | 'desc'; page: number; size: number };
export type ArchiveRow = {
  kind: 'analysis' | 'tool';
  /** Test id (analysis) or tool run id. */
  id: string;
  url: string;
  domain: string;
  /** Tool slug for tool runs, null for analyses. */
  tool: string | null;
  urlCount: number;
  createdAt: Date;
};

const like = (q: string) => `%${q.replace(/[\\%_]/g, '\\$&')}%`;

/**
 * One page of Previous Tests. Both tables are filtered first and then merged with UNION ALL, so each side can use
 * its created_at index. TODO scale: past a few million rows, add pg_trgm indexes for the search and keyset paging
 * instead of OFFSET, and estimate the total instead of counting.
 */
export async function listArchive(o: ArchiveOptions): Promise<{ rows: ArchiveRow[]; total: number }> {
  const db = await getDb();
  const q = o.q.trim();
  const withAnalyses = o.type === '' || o.type === 'analysis';
  const withTools = o.type !== 'analysis';

  const testWhere: SQL[] = [];
  const toolWhere: SQL[] = [];
  if (q) {
    testWhere.push(sql`(${tests.url} ilike ${like(q)} or ${tests.domain} ilike ${like(q)}${/^\d+$/.test(q) && q.length < 16 ? sql` or ${tests.id} = ${Number(q)}` : sql``})`);
    // Any of the run's URLs, not only the first one shown.
    toolWhere.push(sql`(${toolRuns.domain} ilike ${like(q)} or exists (select 1 from unnest(${toolRuns.urls}) as u where u ilike ${like(q)}))`);
  }
  if (o.type && o.type !== 'analysis') toolWhere.push(sql`${toolRuns.toolSlug} = ${o.type}`);
  const where = (parts: SQL[]) => (parts.length ? sql`where ${sql.join(parts, sql` and `)}` : sql``);

  const parts: SQL[] = [];
  if (withAnalyses) parts.push(sql`select 'analysis' as kind, ${tests.id}::text as id, ${tests.url} as url, ${tests.domain} as domain, null::text as tool, 1 as url_count, ${tests.createdAt} as created_at from ${tests} ${where(testWhere)}`);
  if (withTools) parts.push(sql`select 'tool' as kind, ${toolRuns.id} as id, ${toolRuns.url} as url, ${toolRuns.domain} as domain, ${toolRuns.toolSlug} as tool, ${toolRuns.urlCount} as url_count, ${toolRuns.createdAt} as created_at from ${toolRuns} ${where(toolWhere)}`);

  const dir = o.dir === 'asc' ? sql`asc` : sql`desc`;
  const order = o.sort === 'url' ? sql`url ${dir}, created_at desc` : sql`created_at ${dir}, id desc`;
  const union = sql.join(parts.map((p) => sql`(${p})`), sql` union all `);

  const counts: SQL[] = [];
  if (withAnalyses) counts.push(sql`(select count(*) from ${tests} ${where(testWhere)})`);
  if (withTools) counts.push(sql`(select count(*) from ${toolRuns} ${where(toolWhere)})`);

  const [list, total] = await Promise.all([
    db.execute(sql`select * from (${union}) as items order by ${order} limit ${o.size} offset ${(o.page - 1) * o.size}`),
    db.execute(sql`select ${sql.join(counts, sql` + `)} as n`),
  ]);
  const rowsOf = (r: unknown) => ((r as { rows?: unknown[] }).rows ?? (r as unknown[])) as Record<string, unknown>[];
  return {
    rows: rowsOf(list).map((r) => ({
      kind: r.kind as ArchiveRow['kind'],
      id: String(r.id),
      url: String(r.url),
      domain: String(r.domain),
      tool: (r.tool as string | null) ?? null,
      urlCount: Number(r.url_count),
      createdAt: new Date(r.created_at as string),
    })),
    total: Number(rowsOf(total)[0]?.n ?? 0),
  };
}

/** Tool slugs that have at least one saved run (for the archive's test filter). */
export async function toolsInArchive(): Promise<string[]> {
  const db = await getDb();
  const rows = await db.selectDistinct({ slug: toolRuns.toolSlug }).from(toolRuns);
  return rows.map((r) => r.slug).sort();
}
