// Applies the migrations in ../migrations to DATABASE_URL (or the embedded database when it is empty).
// Run on every deploy, before the new app starts: npm run db:migrate
import { closeDb, dbKind, getDb } from '../src/client.ts';
import { MIGRATIONS_DIR } from '../src/client.ts';

const kind = await dbKind();
if (kind === 'postgres') {
  const { migrate } = await import('drizzle-orm/node-postgres/migrator');
  await migrate((await getDb()) as never, { migrationsFolder: MIGRATIONS_DIR });
}
// The embedded database migrates itself when it opens.
console.log(`Migrations applied (${kind}).`);
await closeDb();
