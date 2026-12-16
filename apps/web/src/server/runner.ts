// Runs tests outside the web request. The queue's state is the `tests` table itself:
//   queued -> running (claimed by exactly one worker) -> done | untestable | failed.
// This process works on up to SERVER.runnerConcurrency tests at once; more wait in memory. Because the state
// is in PostgreSQL, a restart loses nothing: queued tests are picked up again (see instrumentation.ts), and
// several app processes can share the work (a test is claimed by one of them only).
//
// TODO scale: when the crawler and site audits arrive, move this to a separate worker process with Redis +
// BullMQ. Only `enqueue` is called from outside, so the pages and API routes do not change.
import 'server-only';
import { checkTestable, type FetchedPage } from '@webqa/checks/preflight';
import { getCheck } from '@webqa/checks';
import { checkNameFor } from '@webqa/config';
import { claimTest, domainOf, finishTest, getTest, queuedIds, requeueStale, saveResult, updateTest } from '@webqa/db';
import { createLimiter } from './limit';
import { SERVER } from './config';

type State = { pending: Set<number>; limit: ReturnType<typeof createLimiter>; fetch: ReturnType<typeof createLimiter>; sweeper?: ReturnType<typeof setInterval> };
const g = globalThis as unknown as { __webqaRunner?: State };
const state: State = (g.__webqaRunner ??= {
  pending: new Set(),
  limit: createLimiter(SERVER.runnerConcurrency),
  fetch: createLimiter(SERVER.fetchConcurrency),
});

/** Every fetch of another website goes through this, so one process never opens too many connections. */
export const fetchLimit = state.fetch;

/** Starts a test (if it is queued and not already waiting here). `page`: the page the preflight already fetched. */
export function enqueue(id: number, page?: FetchedPage) {
  if (state.pending.has(id)) return;
  state.pending.add(id);
  state.limit(() => run(id, page))
    .catch((e) => console.error(`[runner] test ${id} crashed`, e))
    .finally(() => state.pending.delete(id));
}

async function run(id: number, fetched?: FetchedPage) {
  if (!(await claimTest(id))) return; // already done, or another worker has it
  const started = Date.now();
  try {
    const test = await getTest(id);
    if (!test) return;
    let page = fetched;
    if (!page) {
      // Restarted test: fetch the page again.
      const pre = await fetchLimit(() => checkTestable(test.url));
      if (!pre.testable) {
        await finishTest(id, 'untestable', { reason: pre.reason, message: pre.message });
        return;
      }
      page = pre.page;
      await updateTest(id, { url: page.finalUrl, domain: domainOf(page.finalUrl), httpStatus: page.status, warnings: pre.warnings.map((w) => ({ code: w.code, message: w.message })) });
    }
    for (const key of test.testKeys) {
      const checkName = checkNameFor(key);
      const check = checkName ? getCheck(checkName) : undefined;
      if (!check || !checkName) continue; // a test that is not shipped (or was withdrawn) is skipped
      const t0 = Date.now();
      const rules = check.rulesFromSettings(test.settings?.[key] ?? {});
      try {
        const output = check.run(page, rules);
        await saveResult({ testId: id, testKey: key, checkName, status: output.status, rules, output, durationMs: Date.now() - t0 });
      } catch (e) {
        console.error(`[runner] test ${id} ${checkName} failed`, e);
        await saveResult({ testId: id, testKey: key, checkName, status: 'error', rules, output: null, error: String((e as Error)?.message ?? e).slice(0, 500), durationMs: Date.now() - t0 });
      }
    }
    await finishTest(id, 'done');
    console.log(`[runner] test ${id} done in ${Date.now() - started} ms`);
  } catch (e) {
    console.error(`[runner] test ${id} failed`, e);
    await finishTest(id, 'failed', { message: 'The test could not be completed. Please try again.' }).catch(() => {});
  }
}

/** Picks up recent queued tests (e.g. after a restart) and frees tests stuck in 'running'. */
export async function sweep() {
  for (const id of await requeueStale()) enqueue(id);
  for (const id of await queuedIds(200, new Date(Date.now() - SERVER.autoResumeMs))) enqueue(id);
}

/** Called once per server process (instrumentation.ts). */
export function startRunner() {
  if (state.sweeper) return;
  sweep().catch((e) => console.error('[runner] first sweep failed', e));
  state.sweeper = setInterval(() => sweep().catch((e) => console.error('[runner] sweep failed', e)), 30_000);
  state.sweeper.unref?.();
}

export const runnerStats = () => ({ running: state.limit.active(), waiting: state.limit.waiting(), fetching: fetchLimit.active() });
