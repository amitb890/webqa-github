// GET /api/tests/:id/export?format=pdf|xlsx|csv   the analysis report of one finished test as a download.
// The file is built from the same report the page shows (buildReport), so it holds every test, now and in future.
import { getTestWithResults } from '@webqa/db';
import { analysisDocument } from '@webqa/exports';
import { testId } from '@webqa/validation';
import { error } from '@/server/http';
import { downloadResponse } from '@/server/exports';
import { buildReport } from '@/lib/report';
import { absoluteUrl } from '@/lib/seo';

export async function GET(req: Request, ctx: RouteContext<'/api/tests/[id]/export'>) {
  const id = testId.safeParse((await ctx.params).id);
  if (!id.success) return error('Unknown test.', 404);
  return downloadResponse(req, async () => {
    const test = await getTestWithResults(id.data);
    if (!test) return null;
    if (test.status !== 'done') return error('This test has not finished yet. Download the report when it is ready.', 409);
    return analysisDocument(buildReport(test), absoluteUrl(`/analysis-report/w/${test.id}`));
  });
}
