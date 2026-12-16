// GET /api/tool-runs/:id/export?format=pdf|xlsx|csv   a saved tool run (the result of Test Now on a tool page) as a download.
// :id is the 22-character id of the archive address /tools/<slug>/archive/<id>.
import { getToolRun, isToolRunId } from '@webqa/db';
import { toolBySlug } from '@webqa/config';
import { toolDocument, type ToolRunInput } from '@webqa/exports';
import { error } from '@/server/http';
import { downloadResponse } from '@/server/exports';
import { absoluteUrl } from '@/lib/seo';

export async function GET(req: Request, ctx: RouteContext<'/api/tool-runs/[id]/export'>) {
  const id = (await ctx.params).id;
  if (!isToolRunId(id)) return error('Unknown result.', 404);
  return downloadResponse(req, async () => {
    const run = await getToolRun(id);
    const tool = run && toolBySlug(run.toolSlug);
    if (!run || !tool) return null;
    return toolDocument({
      tool: { slug: tool.slug, name: tool.name, heading: tool.heading },
      checkName: run.checkName,
      rules: run.rules,
      results: run.results as ToolRunInput['results'],
      createdAt: run.createdAt,
      link: absoluteUrl(`/tools/${tool.slug}/archive/${id}`),
    });
  });
}
