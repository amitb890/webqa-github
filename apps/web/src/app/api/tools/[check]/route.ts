// POST /api/tools/:check {urls (1-100), settings}: runs one check on each URL (tool pages' results tables).
// Answer: {test, rules, results: [{url, testable, message, reason, warnings, finalUrl, result, fix}], archive}, results in
// input order. Every run is saved (tool_runs) so it shows in Previous Tests; `archive` is the address that reopens it,
// or null if saving failed (the results are still shown). TODO accounts: save tool runs to a project.
import { checkTestable } from '@webqa/checks/preflight';
import { getCheck } from '@webqa/checks';
import { testKeyForCheck, toolForTest } from '@webqa/config';
import { saveToolRun } from '@webqa/db';
import { toolRunRequest } from '@webqa/validation';
import { error, json, rateLimited, readBody } from '@/server/http';
import { fetchLimit } from '@/server/runner';
import { createLimiter } from '@/server/limit';
import { SERVER } from '@/server/config';

export const maxDuration = 300;

export async function POST(req: Request, ctx: RouteContext<'/api/tools/[check]'>) {
  const name = (await ctx.params).check;
  const check = getCheck(name);
  const testKey = testKeyForCheck(name);
  const tool = testKey ? toolForTest(testKey) : undefined;
  if (!check || !testKey || !tool) return error('Unknown test.', 404);
  const limited = rateLimited(req, 'fetch');
  if (limited) return limited;
  const body = await readBody(req, toolRunRequest);
  if ('response' in body) return body.response;

  const rules = check.rulesFromSettings(body.data.settings);
  const limit = createLimiter(SERVER.toolConcurrency);
  const started = Date.now();
  const results = await Promise.all(body.data.urls.map((url) => limit(async () => {
    const pre = await fetchLimit(() => checkTestable(url));
    if (!pre.testable) return { url, testable: false, message: pre.message, reason: pre.reason, warnings: [], finalUrl: pre.finalUrl ?? null, result: null, fix: null };
    const result = check.run(pre.page, rules);
    return {
      url, testable: true, message: null, reason: null,
      warnings: pre.warnings.map((w) => ({ code: w.code, message: w.message })),
      finalUrl: pre.page.finalUrl,
      result,
      // The "How to fix this" window for this row, written on the server like the report's.
      fix: result.status === 'pass' ? null : check.howToFix(result, rules),
    };
  })));
  console.log(`[tools] ${name} ${body.data.urls.length} URL(s) ${Date.now() - started} ms`);

  let archive: string | null = null;
  try {
    const tested = results.filter((r) => r.result);
    const passed = tested.filter((r) => r.result!.status === 'pass').length;
    const id = await saveToolRun({
      toolSlug: tool.slug, checkName: name, urls: body.data.urls,
      passed, failed: tested.length - passed, errors: results.length - tested.length,
      settings: body.data.settings, rules, results,
    });
    archive = `/tools/${tool.slug}/archive/${id}`;
  } catch (e) {
    console.error('[tools] could not save the run', e);
  }
  return json({ test: name, rules, results, archive });
}
