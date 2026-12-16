// Starting tests and reading their progress. Used by the API routes.
import 'server-only';
import { checkTestable } from '@webqa/checks/preflight';
import { isShipped, settingIds, testByKey, testSettings, type TestSettingValues } from '@webqa/config';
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
    // The page that is tested is the one the URL ends up on after redirects (http://problogger.net is tested,
    // saved and shown as https://problogger.com/); what the visitor typed is kept beside it.
    url: pre.page.finalUrl,
    requestedUrl: pre.page.requestedUrl,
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

/** The settings-panel group a test key is in ("SEO", "Performance", ...). */
const groupOf = (key: string) => testSettings.groups.find((g) => g.tests.some((t) => t.key === key))?.label ?? 'Other';

/**
 * What the loader page needs: the status, and for each check its category, whether it is done and its result
 * ("Show details" on the loader). A check that crashed ('error') counts as a warning there, as on the report.
 */
export async function progress(id: number) {
  const test = await getTestWithResults(id);
  if (!test) return null;
  const done = new Set(test.results.map((r) => r.testKey));
  const result = new Map(test.results.map((r) => [r.testKey, r.status === 'error' ? 'warn' : r.status]));
  return {
    id: test.id,
    url: test.url,
    status: test.status,
    message: test.status === 'untestable' || test.status === 'failed' ? test.message : null,
    steps: test.testKeys.map((key) => ({ key, label: testByKey(key)?.label ?? key, group: groupOf(key), done: done.has(key), result: result.get(key) ?? null })),
  };
}
