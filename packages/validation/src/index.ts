// @webqa/validation: one schema per request the server accepts, shared by the API (to check what arrives) and
// the browser (to check before sending). Limits live in LIMITS so they can be changed in one place.
import { z } from 'zod';

export const LIMITS = {
  /** Longest address accepted (same as the preflight). */
  urlLength: 2048,
  /** URLs per tool-page run. */
  toolUrls: 100,
  /** A setting value (e.g. the excluded words box). */
  settingValueLength: 2000,
  /** Settings per test. */
  settingsPerTest: 200,
  /** Rows per page in lists (Previous Tests). */
  /** "Show rows" on Previous Tests (as in the design: 10, 30, 50, 100). */
  pageSizes: [10, 30, 50, 100] as const,
  defaultPageSize: 30,
  searchLength: 200,
  /** Discovery speed: pages fetched at the same time. */
  discoverySpeed: { min: 1, max: 50, default: 5 },
} as const;

/** Messages shown to visitors. The same wording as the version 2 Astro site. */
export const MESSAGES = {
  urlRequired: 'Please enter a url to conduct a test.',
  noTestChosen: 'Please choose at least one test in Test Settings.',
  offline: 'We could not check this URL right now. Please try again in a moment.',
  tooManyUrls: `Please enter up to ${LIMITS.toolUrls} URLs for conducting the test.`,
  urlTooLong: `The URL is too long (more than ${LIMITS.urlLength} characters).`,
} as const;

/** An address as a visitor types it: trimmed, not empty, not too long. The preflight decides if it is a real, testable URL. */
export const urlInput = z.string({ error: MESSAGES.urlRequired })
  .trim()
  .min(1, MESSAGES.urlRequired)
  .max(LIMITS.urlLength, MESSAGES.urlTooLong);

/** The keys used for tests and checks: lowercase letters, numbers and dashes / underscores. */
export const key = z.string().regex(/^[a-z0-9][a-z0-9_-]{0,63}$/i, 'Unknown key.');

/** One test's settings: setting id -> tick box (true/false) or box value (text). */
export const testSettingValues = z.record(
  z.string().regex(/^[A-Za-z0-9_-]{1,80}$/),
  z.union([z.boolean(), z.string().max(LIMITS.settingValueLength), z.number().finite().transform(String)]),
).refine((o) => Object.keys(o).length <= LIMITS.settingsPerTest, 'Too many settings.');

/** Settings of all tests, keyed by test key. */
export const allSettings = z.record(key, testSettingValues);

/** POST /api/preflight */
export const preflightRequest = z.object({ url: urlInput });

/** Flags saved with a test run (what was asked, for the record). */
export const runFlags = z.record(z.string().max(80), z.union([z.boolean(), z.string().max(200), z.number()])).optional();

/** POST /api/tests: start a full test of one page. `tests` = the test keys the visitor left ticked. */
export const startTestRequest = z.object({
  url: urlInput,
  tests: z.array(key).min(1, MESSAGES.noTestChosen).max(100),
  settings: allSettings.default({}),
  source: z.enum(['home', 'footer', 'report', 'features', 'tools', 'other']).default('other'),
  flags: runFlags,
});
export type StartTestRequest = z.infer<typeof startTestRequest>;

/** POST /api/tools/:check: run one check on up to 100 URLs (tool pages). */
export const toolRunRequest = z.object({
  urls: z.array(urlInput).min(1, MESSAGES.urlRequired).max(LIMITS.toolUrls, MESSAGES.tooManyUrls),
  settings: testSettingValues.default({}),
});
export type ToolRunRequest = z.infer<typeof toolRunRequest>;

/** The tool page's textarea: one URL per line, blank lines dropped. */
export function parseUrlList(text: string): { urls: string[]; error?: string } {
  const urls = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!urls.length) return { urls, error: MESSAGES.urlRequired };
  if (urls.length > LIMITS.toolUrls) return { urls, error: MESSAGES.tooManyUrls };
  if (urls.some((u) => u.length > LIMITS.urlLength)) return { urls, error: MESSAGES.urlTooLong };
  return { urls };
}

/** Test ids are six digits or more (they continue from version 1's ids). */
export const testId = z.coerce.number().int().min(100000).max(Number.MAX_SAFE_INTEGER);

/** GET /api/tests: the Previous Tests list. */
export const listTestsQuery = z.object({
  q: z.string().trim().max(LIMITS.searchLength).default(''),
  /** '' = all tests, 'analysis' = website analyses, or a tool slug. An unknown value is treated as ''. */
  type: z.string().trim().max(60).regex(/^[a-z0-9-]*$/).catch('').default(''),
  sort: z.enum(['date', 'url', 'id']).default('date'),
  dir: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).max(100000).default(1),
  size: z.coerce.number().int().refine((n) => (LIMITS.pageSizes as readonly number[]).includes(n)).default(LIMITS.defaultPageSize),
});
export type ListTestsQuery = z.infer<typeof listTestsQuery>;

/** POST /api/discovery */
export const discoveryRequest = z.object({
  url: urlInput,
  speed: z.coerce.number().int().min(LIMITS.discoverySpeed.min).max(LIMITS.discoverySpeed.max).default(LIMITS.discoverySpeed.default),
});

/** Login and sign-up pop-ups (not connected yet; checked in the browser). */
export const loginForm = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});
export const signupForm = z.object({
  name: z.string().trim().min(1, 'Name is required').max(200),
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  password_confirmation: z.string().min(1, 'Confirm Password is required'),
}).refine((v) => v.password === v.password_confirmation, { path: ['password_confirmation'], message: 'Passwords do not match' });

/** The first message of a failed parse, for showing to a visitor. */
export const firstError = (e: z.ZodError) => e.issues[0]?.message ?? 'Invalid request.';

export { z };
