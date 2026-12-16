// @webqa/config: the single source of truth for tests, their rules and defaults, and the tools catalogue.
//
//   test-settings.json    every test (39), grouped, with its rules and default values (from the live site's panel)
//   live-tests.json       which tests are built and shipped (revealed one at a time)
//   tools.json            the four tool groups and their 39 tool pages
//   test-definitions.json the "?" tooltip text per test on the analysis page
//
// Change a label, a rule or a default in the JSON; everything that shows or runs tests reads it from here.
import settingsJson from './test-settings.json' with { type: 'json' };
import liveJson from './live-tests.json' with { type: 'json' };
import toolsJson from './tools.json' with { type: 'json' };
import definitionsJson from './test-definitions.json' with { type: 'json' };
import type {
  SettingGroup, SettingRow, SettingTest, TestSettingValues, TestSettingsData, Tool, ToolGroup,
} from './types.ts';

export type * from './types.ts';
export { HEALTH_BANDS, healthBand, type HealthBand } from './health.ts';

export const testSettings = settingsJson as unknown as TestSettingsData;
export const toolGroups = toolsJson as unknown as ToolGroup[];
export const testDefinitions: Record<string, string> = Object.fromEntries(
  Object.entries(definitionsJson as Record<string, string>).filter(([k]) => !k.startsWith('_')),
);

// ---- Shipped tests ------------------------------------------------------------------------------

/** Test key -> check name, for the tests that are built and shipped. */
export const LIVE_TESTS: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(liveJson as Record<string, string>).filter(([k]) => !k.startsWith('/')),
);
export const isShipped = (key: string) => key in LIVE_TESTS;
/** The check that runs a test key, e.g. 'title' -> 'meta-title'. */
export const checkNameFor = (key: string): string | undefined => LIVE_TESTS[key];
/** The test key a check runs for, e.g. 'meta-title' -> 'title'. */
export const testKeyForCheck = (check: string): string | undefined =>
  Object.keys(LIVE_TESTS).find((k) => LIVE_TESTS[k] === check);

// ---- Tests and groups ---------------------------------------------------------------------------

export const allTests: SettingTest[] = testSettings.groups.flatMap((g) => g.tests);
export const testByKey = (key: string): SettingTest | undefined => allTests.find((t) => t.key === key);

/** "Best Practices" -> "best-practices". Used as the category id on the analysis page. */
export const groupId = (label: string) => label.toLowerCase().replace(/\s+/g, '-');

/** The groups with only the shipped tests in them; empty groups are left out. */
export function shippedGroups(): SettingGroup[] {
  return testSettings.groups
    .map((g) => ({ ...g, tests: g.tests.filter((t) => isShipped(t.key)) }))
    .filter((g) => g.tests.length > 0);
}
/** Shipped tests in settings-panel order. */
export const shippedTests = (): SettingTest[] => shippedGroups().flatMap((g) => g.tests);

// ---- Default setting values ---------------------------------------------------------------------

/**
 * The default values of one test's rules, keyed by setting id, exactly as the settings form sends them:
 * tick boxes and radios -> true/false, number and text boxes -> string.
 */
export function defaultValues(test: SettingTest): TestSettingValues {
  const out: TestSettingValues = {};
  for (const row of test.rows) addRowDefaults(row, out);
  return out;
}

function addRowDefaults(row: SettingRow, out: TestSettingValues) {
  if (row.kind === 'heading' || row.kind === 'text') return;
  out[row.id] = row.kind === 'check' && row.fixed ? true : row.checked;
  if (row.kind === 'metric') { out[row.valueId] = row.value; return; }
  for (const p of row.parts) if (typeof p !== 'string') out[p.input] = p.value;
  if (row.kind === 'check') {
    if (row.textarea) out[row.textarea.id] = '';
    if (row.textInput) out[row.textInput.id] = '';
  }
}

/** Every setting id a test accepts (used to drop unknown keys sent by a browser). */
export function settingIds(test: SettingTest): Set<string> {
  const ids = new Set(Object.keys(defaultValues(test)));
  for (const row of test.rows) if (row.kind === 'radio') ids.add(row.name);
  return ids;
}

// ---- Tools --------------------------------------------------------------------------------------

export const allTools: Tool[] = toolGroups.flatMap((g) => g.tools);
export const toolBySlug = (slug: string): Tool | undefined => allTools.find((t) => t.slug === slug);
export const toolGroupOf = (slug: string): ToolGroup | undefined => toolGroups.find((g) => g.tools.some((t) => t.slug === slug));
/** The tool page of a test key, e.g. 'title' -> the Meta Title tool. */
export const toolForTest = (key: string): Tool | undefined => allTools.find((t) => t.setting === key);
