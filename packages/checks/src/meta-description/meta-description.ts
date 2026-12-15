// The Meta Description test. Spec (approved by Amit 2026-11-14, answers in its section 9): ./README.md
//
//   const r = metaDescription(page, rulesFromSettings(settings));   // page = from checkTestable() (../preflight)
//
// Reads page.html only; never fetches. Same code for the analysis page and the tool page. Wording follows Meta Title.
import { readableHtml, allElements, decodeEntities, cleanText, visibleLength, metaTags, firstParagraph } from '../shared/html.ts';

export type MetaDescriptionRules = {
  maxLength: { on: boolean; value: number };
  minLength: { on: boolean; value: number };
  notEqualTitle: boolean;
};

/** The defaults. Must match the Meta Description entry in packages/config/src/test-settings.json (a test checks this). */
export const DEFAULT_RULES: MetaDescriptionRules = {
  maxLength: { on: true, value: 160 },
  minLength: { on: false, value: 50 },
  notEqualTitle: false,
};

/** Rules from the website's setting ids (max_desc_length, …). "meta_desc" (must have one) is always checked. */
export function rulesFromSettings(s: Record<string, unknown> = {}): MetaDescriptionRules {
  const bool = (k: string, d: boolean) => (s[k] === undefined ? d : s[k] === true || s[k] === 'true' || s[k] === 1 || s[k] === '1' || s[k] === 'on');
  const num = (k: string, d: number) => { const n = Number(s[k]); return s[k] === undefined || s[k] === '' || !Number.isFinite(n) || n < 0 ? d : Math.floor(n); };
  return {
    maxLength: { on: bool('max_desc_length', DEFAULT_RULES.maxLength.on), value: num('max_desc_length_val', DEFAULT_RULES.maxLength.value) },
    minLength: { on: bool('min_desc_length', DEFAULT_RULES.minLength.on), value: num('min_desc_length_val', DEFAULT_RULES.minLength.value) },
    notEqualTitle: bool('is_desc_equal_title', DEFAULT_RULES.notEqualTitle),
  };
}

export type RuleId = 'present' | 'max-length' | 'min-length' | 'not-title';
export type RuleResult = { id: RuleId; status: 'pass' | 'fail' | 'not-checked'; text: string };

export type MetaDescriptionResult = {
  status: 'pass' | 'warn' | 'fail';
  message: string;
  description: string | null; // cleaned; null when there is no tag
  length: number;
  tagCount: number;
  title: string | null; // the page's meta title (for the preview and the "same as title" rule)
  firstParagraph: string | null; // a starting point for "How to fix this"
  rules: RuleResult[];
  warnings: { code: 'several-descriptions'; message: string }[];
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const inWords = (n: number) => ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? String(n);
const comparable = (t: string) => cleanText(t).toLowerCase().replace(/^[\p{P}\p{S}\s]+|[\p{P}\p{S}\s]+$/gu, '');

export function metaDescription(page: { html: string }, rules: MetaDescriptionRules = DEFAULT_RULES): MetaDescriptionResult {
  const tags = metaTags(page.html, 'description');
  const tagCount = tags.length;
  const description = tagCount ? tags[0].content ?? '' : null;
  const rawTitle = allElements(readableHtml(page.html), 'title')[0];
  const title = rawTitle !== undefined ? cleanText(decodeEntities(rawTitle.replace(/<[^>]*>/g, ''))) || null : null;
  const intro = firstParagraph(page.html);
  const out: RuleResult[] = [];
  const warnings: MetaDescriptionResult['warnings'] = [];

  // Always checked (agreed with Amit 2026-11-14): the tag exists and is not empty.
  if (description === null || description === '') {
    const missing = description === null;
    out.push({ id: 'present', status: 'fail', text: missing ? 'The page has no meta description tag.' : 'The meta description tag is empty.' });
    const notChecked = 'not checked (no meta description)';
    if (rules.maxLength.on) out.push({ id: 'max-length', status: 'not-checked', text: `Maximum length: ${notChecked}.` });
    if (rules.minLength.on) out.push({ id: 'min-length', status: 'not-checked', text: `Minimum length: ${notChecked}.` });
    if (rules.notEqualTitle) out.push({ id: 'not-title', status: 'not-checked', text: `Different from the meta title: ${notChecked}.` });
    return {
      status: 'fail', message: missing ? 'Your page has no meta description tag.' : "Your page's meta description tag is empty.",
      description, length: 0, tagCount, title, firstParagraph: intro, rules: out, warnings,
    };
  }

  out.push({ id: 'present', status: 'pass', text: 'The page has a meta description tag.' });
  const length = visibleLength(description);

  if (rules.maxLength.on) {
    const max = rules.maxLength.value;
    out.push(length > max
      ? { id: 'max-length', status: 'fail', text: `The meta description is ${plural(length, 'character')} long. The maximum allowed is ${max}.` }
      : { id: 'max-length', status: 'pass', text: `The meta description is ${plural(length, 'character')} long, within the maximum of ${max}.` });
  }
  if (rules.minLength.on) {
    const min = rules.minLength.value;
    out.push(length < min
      ? { id: 'min-length', status: 'fail', text: `The meta description is ${plural(length, 'character')} long. The minimum allowed is ${min}.` }
      : { id: 'min-length', status: 'pass', text: `The meta description is ${plural(length, 'character')} long, above the minimum of ${min}.` });
  }
  if (rules.notEqualTitle) {
    if (!title) out.push({ id: 'not-title', status: 'pass', text: 'The page has no meta title to compare with.' });
    else if (comparable(title) === comparable(description)) out.push({ id: 'not-title', status: 'fail', text: 'The meta description is the same as the meta title.' });
    else out.push({ id: 'not-title', status: 'pass', text: 'The meta description is different from the meta title.' });
  }

  if (tagCount > 1) warnings.push({ code: 'several-descriptions', message: `Your page has ${tagCount} meta description tags. Search engines use the first one; remove the others.` });

  const failed = out.filter((r) => r.status === 'fail').length;
  const status = failed ? 'fail' : warnings.length ? 'warn' : 'pass';
  const message =
    status === 'fail' ? `Your page has a meta description tag, but it did not pass ${inWords(failed)} of the rules chosen for this test.`
    : status === 'warn' ? 'Your page has a meta description tag and it passed all the rules chosen for this test, but there is something to check.'
    : 'Your page has a meta description tag and it passed all the rules chosen for this test.';
  return { status, message, description, length, tagCount, title, firstParagraph: intro, rules: out, warnings };
}
