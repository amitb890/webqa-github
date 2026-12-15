import { dbKind } from '@webqa/db';
import { json } from '@/server/http';
import { runnerStats } from '@/server/runner';

export const dynamic = 'force-dynamic';

/** For uptime checks and the deploy script: is the app up and can it reach the database? */
export async function GET() {
  try {
    return json({ ok: true, db: await dbKind(), runner: runnerStats() });
  } catch {
    return json({ ok: false, db: 'unreachable' }, 503);
  }
}
