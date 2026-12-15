// Starting tests and reading their progress. Used by the API routes.
import 'server-only';
import { checkTestable } from '@webqa/checks/preflight';
import { isShipped, settingIds, testByKey, type TestSettingValues } from '@webqa/config';
import { createTest, getTestWithResults } from '@webqa/db';
import type { StartTestRequest } from '@webqa/validation';
import { enqueue, fetchLimit } from './runner';

/** Only shipped tests, and only the settings each test knows (anything else a browser sends is dropped). */
function cleanSettings(keys: string[], settings: Record<string, TestSettingValues>) {
  const out: Record<string, TestSettingValues> = {};
  for (const key of keys) {
    const ids = settingIds(testByKey(key)!);
    out[key] = Object.fromEntries(Object.entries(settings[key] ?? {}).filter(([id]) => ids.has(id)));
  }
  return out;
}

export type StartResult =
  | { testable: true; id: number }
  | { testable: false; message: string };

/**
 * Checks that the URL can be tested (fetching it once), saves the test and starts it with the page already
 * fetched. Agreed with Amit: only testable URLs get a test id and appear in Previous Tests.
 */
export async function startTest(req: StartTestRequest): Promise<StartResult> {
  const keys = [...new Set(req.tests)].filter(isShipped);
  if (!keys.length) return { testable: false, message: 'Please choose at least one test in Test Settings.' };
  const pre = await fetchLimit(() => checkTestable(req.url));
  if (!pre.testable) return { testable: false, message: pre.message };
  const test = await createTest({
    url: pre.page.requestedUrl,
    finalUrl: pre.page.finalUrl,
    httpStatus: pre.page.status,
    testKeys: keys,
    settings: cleanSettings(keys, req.settings),
    source: req.source,
    flags: req.flags,
    warnings: pre.warnings.map((w) => ({ code: w.code, message: w.message })),
  });
  enqueue(test.id, pre.page);
  return { testable: true, id: test.id };
}

/** What the loader page needs: the status and which checks are done. */
export async function progress(id: number) {
  const test = await getTestWithResults(id);
  if (!test) return null;
  const done = new Set(test.results.map((r) => r.testKey));
  return {
    id: test.id,
    url: test.url,
    status: test.status,
    message: test.status === 'untestable' || test.status === 'failed' ? test.message : null,
    steps: test.testKeys.map((key) => ({ key, label: testByKey(key)?.label ?? key, done: done.has(key) })),
  };
}
