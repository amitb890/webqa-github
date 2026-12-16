// POST /api/tools/:check {urls (1-100), settings}: runs one check on each URL (tool pages' results tables).
// Answer: {test, rules, results: [{url, testable, message, reason, warnings, finalUrl, result, fix}], archive}, results in
// input order. Every run is saved (tool_runs) so it shows in Previous Tests; `archive` is the address that reopens it,
// or null if saving failed (the results are still shown). TODO accounts: save tool runs to a project.
// With ?progress=1 (the tool pages) the answer is streamed as NDJSON, one line per event, so the loader can follow the run:
//   {"type":"start","url","index","total"}   a URL started
//   {"type":"done","url","index","total","status":"pass"|"warn"|"fail"|"untested"}   a URL finished
//   {"type":"result","answer":{...}}         the same answer as without ?progress (always the last line)
//   {"type":"error","error"}                 the run broke off (last line)
// Bad input, unknown tests and rate limits still answer with a normal JSON error and status code.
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
  const urls = body.data.urls;
  const limit = createLimiter(SERVER.toolConcurrency);

  /** Tests one URL; `emit` hears when it starts and ends. */
  type Emit = (event: Record<string, unknown>) => void;
  const testOne = (url: string, index: number, emit: Emit) => limit(async () => {
    emit({ type: 'start', url, index, total: urls.length });
    const pre = await fetchLimit(() => checkTestable(url));
    if (!pre.testable) {
      emit({ type: 'done', url, index, total: urls.length, status: 'untested' });
      return { url: pre.requestedUrl, requestedUrl: url, testable: false, message: pre.message, reason: pre.reason, warnings: [], finalUrl: pre.finalUrl ?? null, result: null, fix: null };
    }
    const result = check.run(pre.page, rules);
    emit({ type: 'done', url, index, total: urls.length, status: result.status });
    return {
      // The row shows the page that was tested (after redirects); requestedUrl is what the visitor typed.
      url: pre.page.finalUrl, requestedUrl: pre.page.requestedUrl, testable: true, message: null, reason: null,
      warnings: pre.warnings.map((w) => ({ code: w.code, message: w.message })),
      finalUrl: pre.page.finalUrl,
      result,
      // The "How to fix this" window for this row, written on the server like the report's.
      fix: result.status === 'pass' ? null : check.howToFix(result, rules),
    };
  });

  const runAll = async (emit: Emit) => {
    const started = Date.now();
    const results = await Promise.all(urls.map((url, i) => testOne(url, i, emit)));
    console.log(`[tools] ${name} ${urls.length} URL(s) ${Date.now() - started} ms`);
    let archive: string | null = null;
    try {
      const tested = results.filter((r) => r.result);
      const passed = tested.filter((r) => r.result!.status === 'pass').length;
      const id = await saveToolRun({
        toolSlug: tool.slug, checkName: name, urls: results.map((r) => r.url),
        passed, failed: tested.length - passed, errors: results.length - tested.length,
        settings: body.data.settings, rules, results,
      });
      archive = `/tools/${tool.slug}/archive/${id}`;
    } catch (e) {
      console.error('[tools] could not save the run', e);
    }
    return { test: name, rules, results, archive };
  };

  if (new URL(req.url).searchParams.get('progress') !== '1') return json(await runAll(() => {}));

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let open = true;
      const emit: Emit = (event) => {
        if (!open) return;
        try { controller.enqueue(encoder.encode(JSON.stringify(event) + '\n')); } catch { open = false; /* the visitor left */ }
      };
      try {
        emit({ type: 'result', answer: await runAll(emit) });
      } catch (e) {
        console.error('[tools] run failed', e);
        emit({ type: 'error', error: 'The test could not be finished. Please try again.' });
      }
      if (open) controller.close();
    },
  });
  return new Response(stream, {
    headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' },
  });
}
