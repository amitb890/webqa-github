// The database connection. One per process, created on first use.
//
//   DATABASE_URL set   -> PostgreSQL through a connection pool (node-postgres). Use this on servers.
//   DATABASE_URL empty -> an embedded PostgreSQL (PGlite) in .data/pglite, for a computer without PostgreSQL.
//                         One process at a time; fine for development, not for production.
//
// Migrations run automatically for the embedded database. For PostgreSQL run `npm run db:migrate` when deploying.
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from './schema.ts';

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const here = path.dirname(fileURLToPath(import.meta.url));
export const MIGRATIONS_DIR = path.resolve(here, '../migrations');
/** The workspace root (webqa-v2/). */
const ROOT = path.resolve(here, '../../..');

type Handle = { db: Db; kind: 'postgres' | 'pglite'; close: () => Promise<void> };

// Kept on globalThis so the Next.js dev server's hot reload does not open a second connection.
const g = globalThis as unknown as { __webqaDb?: Promise<Handle> };

async function open(): Promise<Handle> {
  const url = process.env.DATABASE_URL?.trim();
  if (url) {
    const { Pool } = (await import('pg')).default;
    const { drizzle } = await import('drizzle-orm/node-postgres');
    const pool = new Pool({
      connectionString: url,
      max: Number(process.env.DATABASE_POOL_MAX) || 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    });
    pool.on('error', (e) => console.error('[db] idle client error', e.message));
    return { db: drizzle(pool, { schema }) as unknown as Db, kind: 'postgres', close: () => pool.end() };
  }

  // On a server the embedded database would quietly keep data inside the app's folder: refuse instead.
  if (process.env.NODE_ENV === 'production' && process.env.WEBQA_ALLOW_PGLITE !== '1') {
    throw new Error('DATABASE_URL is not set. In production Webqa needs PostgreSQL (see deploy/README.md).');
  }
  const dir = process.env.WEBQA_PGLITE_DIR?.trim() || path.join(ROOT, '.data', 'pglite');
  fs.mkdirSync(dir, { recursive: true });
  const { PGlite } = await import('@electric-sql/pglite');
  const { drizzle } = await import('drizzle-orm/pglite');
  const { migrate } = await import('drizzle-orm/pglite/migrator');
  const client = new PGlite(dir);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: MIGRATIONS_DIR });
  return { db: db as unknown as Db, kind: 'pglite', close: () => client.close() };
}

/** The database. Safe to call from anywhere on the server; the connection is opened once. */
export async function getDb(): Promise<Db> {
  g.__webqaDb ??= open().catch((e) => { g.__webqaDb = undefined; throw e; });
  return (await g.__webqaDb).db;
}

export async function dbKind(): Promise<Handle['kind']> {
  await getDb();
  return (await g.__webqaDb!).kind;
}

/** Closes the connection (scripts and tests). */
export async function closeDb() {
  const h = await g.__webqaDb?.catch(() => undefined);
  g.__webqaDb = undefined;
  await h?.close();
}
