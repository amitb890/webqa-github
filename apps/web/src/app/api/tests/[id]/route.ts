// GET /api/tests/:id  progress of one test (the loader page and a report opened early poll this).
import { testId } from '@webqa/validation';
import { error, json } from '@/server/http';
import { progress } from '@/server/tests-service';

export async function GET(_req: Request, ctx: RouteContext<'/api/tests/[id]'>) {
  const id = testId.safeParse((await ctx.params).id);
  if (!id.success) return error('Unknown test.', 404);
  const p = await progress(id.data);
  return p ? json(p) : error('Unknown test.', 404);
}
