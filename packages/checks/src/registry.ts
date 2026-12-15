// Every check the system can run, keyed by its name. Adding a test:
//   1. a folder here with the check (pure function of the fetched page and the rules), its README spec and its tests,
//   2. an advice.ts with present() / howToFix() / actionItems(),
//   3. one entry below,
//   4. the test key -> check name line in packages/config/src/live-tests.json when it is ready to ship.
// Nothing else needs to change: the API, the job runner, the analysis page and the tool page read this list.
import type { FetchedPage } from './preflight/preflight.ts';
import type { FixDoc, Presentation } from './shared/advice-types.ts';
import { siteInfo } from './shared/site-info.ts';
import { metaTitle, rulesFromSettings as metaTitleRules, DEFAULT_RULES as META_TITLE_DEFAULTS, type MetaTitleRules } from './meta-title/meta-title.ts';
import { metaDescription, rulesFromSettings as metaDescriptionRules, DEFAULT_RULES as META_DESCRIPTION_DEFAULTS, type MetaDescriptionRules } from './meta-description/meta-description.ts';
import * as titleAdvice from './meta-title/advice.ts';
import * as descriptionAdvice from './meta-description/advice.ts';

export type CheckDefinition<Rules = unknown, Output extends { status: 'pass' | 'warn' | 'fail' } = any> = {
  name: string;
  /** Turns the saved settings (setting id -> value) into the check's rules. Unknown or bad values fall back to defaults. */
  rulesFromSettings: (settings: Record<string, unknown>) => Rules;
  defaultRules: Rules;
  /** Runs the check on a page that was already fetched (by the preflight). Pure: no network. */
  run: (page: Pick<FetchedPage, 'html' | 'finalUrl'>, rules: Rules) => Output;
  /** What the report row shows. Computed when the report is shown, so wording changes reach old reports too. */
  present: (output: Output, rules: Rules) => Presentation;
  howToFix: (output: Output, rules: Rules) => FixDoc;
};

const define = <R, O extends { status: 'pass' | 'warn' | 'fail' }>(d: CheckDefinition<R, O>) => d;

export const CHECKS = {
  'meta-title': define<MetaTitleRules, titleAdvice.MetaTitleOutput>({
    name: 'meta-title',
    rulesFromSettings: metaTitleRules,
    defaultRules: META_TITLE_DEFAULTS,
    // The preview on the analysis page also needs the description and the site name and icon.
    run: (page, rules) => ({ ...metaTitle(page, rules), description: metaDescription(page).description ?? '', ...siteInfo(page.html, page.finalUrl) }),
    present: titleAdvice.present,
    howToFix: titleAdvice.howToFix,
  }),
  'meta-description': define<MetaDescriptionRules, descriptionAdvice.MetaDescriptionOutput>({
    name: 'meta-description',
    rulesFromSettings: metaDescriptionRules,
    defaultRules: META_DESCRIPTION_DEFAULTS,
    run: (page, rules) => ({ ...metaDescription(page, rules), ...siteInfo(page.html, page.finalUrl) }),
    present: descriptionAdvice.present,
    howToFix: descriptionAdvice.howToFix,
  }),
} satisfies Record<string, CheckDefinition<any, any>>;

export type CheckName = keyof typeof CHECKS;
export const isCheckName = (name: string): name is CheckName => Object.hasOwn(CHECKS, name);
export const getCheck = (name: string): CheckDefinition | undefined => (isCheckName(name) ? (CHECKS[name] as CheckDefinition) : undefined);
