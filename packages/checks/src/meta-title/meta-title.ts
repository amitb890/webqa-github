// The Meta Title test. Spec (approved by Amit 2026-11-14): ./README.md
//
//   const r = metaTitle(page, rulesFromSettings(settings));   // page = from checkTestable() (../preflight)
//   r.status  -> 'pass' | 'warn' | 'fail'
//
// Reads page.html only; never fetches. Same code for the analysis page (one URL) and the tool page (up to 100 URLs).
import { readableHtml, allElements, fragmentText, decodeEntities, cleanText, visibleLength } from '../shared/html.ts';
import { checkCasing, CASING_LABEL, type CasingName } from '../shared/casing.ts';

export type CasingMode = 'either' | 'title' | 'sentence';

export type MetaTitleRules = {
  maxLength: { on: boolean; value: number };
  minLength: { on: boolean; value: number };
  notEqualH1: boolean;
  casing: { on: boolean; mode: CasingMode };
  excludedWords: { on: boolean; words: string };
};

/** The defaults. Must match the Meta Title entry in packages/config/src/test-settings.json (a test checks this). */
export const DEFAULT_RULES: MetaTitleRules = {
  maxLength: { on: true, value: 65 },
  minLength: { on: false, value: 10 },
  notEqualH1: true,
  casing: { on: true, mode: 'either' },
  excludedWords: { on: false, words: '' },
};

/**
 * Rules from the website's saved settings, keyed by the setting ids in test-settings.json
 * (max_title_length, max_title_length_val, …). Missing values fall back to the defaults.
 * "meta_title" (must have a title) is ignored: it is always checked.
 */
export function rulesFromSettings(s: Record<string, unknown> = {}): MetaTitleRules {
  const bool = (k: string, d: boolean) => (s[k] === undefined ? d : s[k] === true || s[k] === 'true' || s[k] === 1 || s[k] === '1' || s[k] === 'on');
  const num = (k: string, d: number) => { const n = Number(s[k]); return s[k] === undefined || s[k] === '' || !Number.isFinite(n) || n < 0 ? d : Math.floor(n); };
  const mode: CasingMode =
    bool('title_casing_camel', false) || s.radioTitleCasing === 'title_casing_camel' ? 'title'
    : bool('title_casing_sentence', false) || s.radioTitleCasing === 'title_casing_sentence' ? 'sentence'
    : 'either';
  return {
    maxLength: { on: bool('max_title_length', DEFAULT_RULES.maxLength.on), value: num('max_title_length_val', DEFAULT_RULES.maxLength.value) },
    minLength: { on: bool('min_title_length', DEFAULT_RULES.minLength.on), value: num('min_title_length_val', DEFAULT_RULES.minLength.value) },
    notEqualH1: bool('is_title_equal_h1', DEFAULT_RULES.notEqualH1),
    casing: { on: bool('enableTitleCasingChecks', DEFAULT_RULES.casing.on), mode },
    excludedWords: { on: bool('is_excluded_words', DEFAULT_RULES.excludedWords.on), words: typeof s.excluded_words === 'string' ? s.excluded_words : '' },
  };
}

export type RuleId = 'present' | 'max-length' | 'min-length' | 'not-h1' | 'casing';
export type RuleResult = { id: RuleId; status: 'pass' | 'fail' | 'not-checked'; text: string; detail?: string };

/** Everything the "See details" window for casing needs (website: src/scripts/casing-modal.js). */
export type CasingDetail = {
  mode: CasingMode; // the rule chosen
  detected: CasingName;
  titleCaseBreakers: string[]; // words to change for title case
  sentenceCaseBreakers: string[]; // words to change for sentence case
  skippedWords: string[]; // words not checked (excluded, acronyms, digits, inner capitals)
  excludedWords: string; // the visitor's list, as typed ("" when the setting is off)
  passed: boolean;
};

export type MetaTitleResult = {
  status: 'pass' | 'warn' | 'fail';
  message: string;
  title: string | null; // cleaned title; null when there is no <title>
  length: number;
  casing: CasingName | null; // null when there is no title
  titleCount: number;
  h1s: string[];
  rules: RuleResult[]; // one per enabled rule, in settings-panel order
  casingDetail: CasingDetail | null; // when the casing rule ran
  warnings: { code: 'several-titles'; message: string }[];
  actions: string[]; // what to fix, one per failed rule
};

/** Same text, ignoring capitals, extra spaces and punctuation at the ends. */
const comparable = (t: string) => cleanText(t).toLowerCase().replace(/^[\p{P}\p{S}\s]+|[\p{P}\p{S}\s]+$/gu, '');

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const inWords = (n: number) => ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? String(n);

export function metaTitle(page: { html: string }, rules: MetaTitleRules = DEFAULT_RULES): MetaTitleResult {
  const html = readableHtml(page.html);
  const rawTitles = allElements(html, 'title');
  const h1s = allElements(html, 'h1').map(fragmentText).filter(Boolean);
  const titleCount = rawTitles.length;
  const title = titleCount ? cleanText(decodeEntities(rawTitles[0].replace(/<[^>]*>/g, ''))) : null;

  const out: RuleResult[] = [];
  const actions: string[] = [];
  const warnings: MetaTitleResult['warnings'] = [];

  // Always checked: the page has a title, and it is not empty (agreed with Amit 2026-11-14).
  if (title === null || title === '') {
    const missing = title === null;
    out.push({ id: 'present', status: 'fail', text: missing ? 'The page has no meta title tag.' : 'The meta title tag is empty.' });
    actions.push(missing ? "Add a <title> tag with a short description of the page to the page's <head>." : "Write a short description of the page in its <title> tag.");
    const notChecked = 'not checked (no meta title)';
    if (rules.maxLength.on) out.push({ id: 'max-length', status: 'not-checked', text: `Maximum length: ${notChecked}.` });
    if (rules.minLength.on) out.push({ id: 'min-length', status: 'not-checked', text: `Minimum length: ${notChecked}.` });
    if (rules.notEqualH1) out.push({ id: 'not-h1', status: 'not-checked', text: `Different from the H1 heading: ${notChecked}.` });
    if (rules.casing.on) out.push({ id: 'casing', status: 'not-checked', text: `Casing: ${notChecked}.` });
    return {
      status: 'fail',
      message: missing ? 'Your page has no meta title tag.' : "Your page's meta title tag is empty.",
      title, length: 0, casing: null, titleCount, h1s, rules: out, casingDetail: null, warnings, actions,
    };
  }

  out.push({ id: 'present', status: 'pass', text: 'The page has a meta title tag.' });
  const length = visibleLength(title);

  if (rules.maxLength.on) {
    const max = rules.maxLength.value;
    if (length > max) {
      out.push({ id: 'max-length', status: 'fail', text: `The meta title is ${plural(length, 'character')} long. The maximum allowed is ${max}.` });
      actions.push(`Shorten the meta title to ${max} characters or fewer (now ${length}). Search engines cut long titles in results.`);
    } else out.push({ id: 'max-length', status: 'pass', text: `The meta title is ${plural(length, 'character')} long, within the maximum of ${max}.` });
  }

  if (rules.minLength.on) {
    const min = rules.minLength.value;
    if (length < min) {
      out.push({ id: 'min-length', status: 'fail', text: `The meta title is ${plural(length, 'character')} long. The minimum allowed is ${min}.` });
      actions.push(`Lengthen the meta title to at least ${min} characters (now ${length}).`);
    } else out.push({ id: 'min-length', status: 'pass', text: `The meta title is ${plural(length, 'character')} long, above the minimum of ${min}.` });
  }

  if (rules.notEqualH1) {
    const same = h1s.find((h) => comparable(h) === comparable(title));
    if (!h1s.length) out.push({ id: 'not-h1', status: 'pass', text: 'The page has no H1 heading to compare with.' });
    else if (same !== undefined) {
      out.push({ id: 'not-h1', status: 'fail', text: `The meta title is the same as the H1 heading: "${same}".` });
      actions.push('Write a meta title that is different from the H1 heading.');
    } else out.push({ id: 'not-h1', status: 'pass', text: h1s.length === 1 ? 'The meta title is different from the H1 heading.' : 'The meta title is different from every H1 heading.' });
  }

  const c = checkCasing(title, rules.excludedWords.on ? rules.excludedWords.words : '');
  let casingDetail: CasingDetail | null = null;
  if (rules.casing.on) {
    const mode = rules.casing.mode;
    if (c.detected === 'not-applicable') {
      out.push({ id: 'casing', status: 'pass', text: 'Casing: not applicable (no words to check).' });
    } else {
      const ok = mode === 'title' ? c.isTitleCase : mode === 'sentence' ? c.isSentenceCase : c.isTitleCase || c.isSentenceCase;
      const now = CASING_LABEL[c.detected].toLowerCase();
      if (ok) out.push({ id: 'casing', status: 'pass', text: `Casing: ${now}.` });
      else {
        const breakers = mode === 'sentence' ? c.sentenceCaseBreakers : c.titleCaseBreakers;
        const words = `Words to change: ${breakers.map((w) => `"${w}"`).join(', ')}.`;
        if (mode === 'title') {
          out.push({ id: 'casing', status: 'fail', text: `Casing: ${now}. The rule is title case.`, detail: words });
          actions.push('Write the meta title in title case, e.g. "Handmade Leather Bags and Wallets".');
        } else if (mode === 'sentence') {
          out.push({ id: 'casing', status: 'fail', text: `Casing: ${now}. The rule is sentence case.`, detail: words });
          actions.push('Write the meta title in sentence case, e.g. "Handmade leather bags and wallets".');
        } else {
          out.push({
            id: 'casing', status: 'fail', text: 'Casing: neither title case nor sentence case.',
            detail: `For title case, change: ${c.titleCaseBreakers.map((w) => `"${w}"`).join(', ')}. For sentence case, change: ${c.sentenceCaseBreakers.map((w) => `"${w}"`).join(', ')}.`,
          });
          actions.push('Write the meta title in title case ("Handmade Leather Bags and Wallets") or sentence case ("Handmade leather bags and wallets").');
        }
      }
    }
  }

  if (rules.casing.on) {
    casingDetail = {
      mode: rules.casing.mode, detected: c.detected,
      titleCaseBreakers: c.titleCaseBreakers, sentenceCaseBreakers: c.sentenceCaseBreakers, skippedWords: c.skippedWords,
      excludedWords: rules.excludedWords.on ? rules.excludedWords.words : '',
      passed: out.find((r) => r.id === 'casing')?.status === 'pass',
    };
  }

  if (titleCount > 1) {
    warnings.push({ code: 'several-titles', message: `Your page has ${titleCount} meta title tags. Search engines use the first one; remove the others.` });
  }

  const failed = out.filter((r) => r.status === 'fail').length;
  const status = failed ? 'fail' : warnings.length ? 'warn' : 'pass';
  const message =
    status === 'fail' ? `Your page has a meta title tag, but it did not pass ${inWords(failed)} of the rules chosen for this test.`
    : status === 'warn' ? 'Your page has a meta title tag and it passed all the rules chosen for this test, but there is something to check.'
    : 'Your page has a meta title tag and it passed all the rules chosen for this test.';

  return { status, message, title, length, casing: c.detected, titleCount, h1s, rules: out, casingDetail, warnings, actions };
}
