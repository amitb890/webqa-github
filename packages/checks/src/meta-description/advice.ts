// Meta Description: the report row's summary, action items, acceptance-criteria list and "How to fix this" window.
// Rule-based like Meta Title (no AI): examples are made from the page's own description or its first paragraph.
// Ported from the Astro site (scripts/meta-description-fix.js). Pure functions: server and browser.
import type { MetaDescriptionResult, MetaDescriptionRules } from './meta-description.ts';
import type { SiteInfo } from '../shared/site-info.ts';
import { inWords, len, type Criterion, type FixDoc, type FixNode, type Presentation } from '../shared/advice-types.ts';

export type MetaDescriptionOutput = MetaDescriptionResult & SiteInfo;

const failed = (t: MetaDescriptionOutput, id: string) => t.rules?.some((r) => r.id === id && r.status === 'fail');

/**
 * Sentences, split at . ! ? followed by a space and a capital letter, but not after an abbreviation such as "U.S.",
 * "U.K.", "e.g." or "Dr." (a single letter or a short known word before the full stop).
 */
function splitSentences(text: string): string[] {
  const out: string[] = [];
  let start = 0;
  const re = /[.!?]+(?=\s+["“'(]?\p{Lu})/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const before = text.slice(start, m.index).split(/\s+/).pop() || '';
    if (/^(\p{L}|\p{L}\.\p{L}|e\.g|i\.e|etc|vs|Mr|Mrs|Ms|Dr|St|No|Inc|Ltd|Co)$/iu.test(before.replace(/^[("“']+/, ''))) continue;
    out.push(text.slice(start, m.index + m[0].length) + ' ');
    start = m.index + m[0].length;
    while (/\s/.test(text[start] || '')) start++;
  }
  if (start < text.length) out.push(text.slice(start));
  return out;
}

/**
 * A description that fits `max`: whole sentences when they fit (and fill at least 40% of the room), otherwise whole words,
 * ending with a full stop. Never cuts a word.
 */
export function fitDescription(text: string, max: number): string {
  if (!text || len(text) <= max) return text;
  let out = '';
  for (const s of splitSentences(text)) { if (len(out + s) > max) break; out += s; }
  out = out.trim();
  if (len(out) >= max * 0.4) return out;
  const words = text.split(' ');
  while (words.length > 1 && len(words.join(' ') + '.') > max) words.pop();
  return words.join(' ').replace(/[\s,;:–—-]+$/u, '') + '.';
}

/** A starting point when there is no (usable) description: the page's first paragraph, made to fit. */
const fromPage = (t: MetaDescriptionOutput, rules: MetaDescriptionRules) =>
  t.firstParagraph ? fitDescription(t.firstParagraph, rules?.maxLength?.on ? rules.maxLength.value : 160) : null;

export function actionItems(t: MetaDescriptionOutput, rules: MetaDescriptionRules): string[] {
  if (t.status === 'pass') return [];
  const items: string[] = [];
  const max = rules?.maxLength?.value, min = rules?.minLength?.value;
  if (!t.description) {
    const start = fromPage(t, rules);
    items.push(`Add a meta description to the page's <head>: <meta name="description" content="…">${start ? `. A starting point from the page: "${start}"` : ', with one or two sentences about what the page offers.'}`);
    return items;
  }
  if (failed(t, 'max-length')) items.push(`Shorten the meta description to ${max} characters or fewer (now ${t.length}), for example: "${fitDescription(t.description, max)}"`);
  if (failed(t, 'min-length')) {
    const start = fromPage(t, rules);
    items.push(`Make the meta description at least ${min} characters long (now ${t.length})${start && len(start) >= min ? `, for example: "${start}"` : ': say what the page offers and why to click'}.`);
  }
  if (failed(t, 'not-title')) {
    const start = fromPage(t, rules);
    items.push(`Write a meta description that is different from the meta title${start ? `, for example: "${start}"` : ': describe what the page offers in one or two sentences'}.`);
  }
  for (const w of t.warnings || []) items.push(w.message);
  return items;
}

export function criteria(rules: MetaDescriptionRules | null): Criterion[] {
  const list: Criterion[] = [{ icon: 'desc', name: 'Meta description tag', value: 'Must exist and not be empty', note: 'Always checked' }];
  if (!rules) return list;
  if (rules.maxLength.on) list.push({ icon: 'max', name: 'Maximum length', value: `${rules.maxLength.value} characters` });
  if (rules.minLength.on) list.push({ icon: 'min', name: 'Minimum length', value: `${rules.minLength.value} characters` });
  if (rules.notEqualTitle) list.push({ icon: 'same', name: 'Meta title', value: 'Must be different from the meta title' });
  return list;
}

export function present(t: MetaDescriptionOutput, rules: MetaDescriptionRules): Presentation {
  return {
    status: t.status,
    message: t.message,
    found: t.description ? { label: 'Meta description content', text: t.description } : undefined,
    chips: t.description ? [{ label: 'Length', value: `${t.length} characters`, status: failed(t, 'max-length') || failed(t, 'min-length') ? 'fail' : 'pass' }] : [],
    lines: [...t.rules.map((r) => ({ status: r.status, text: r.text })), ...t.warnings.map((w) => ({ status: 'warn' as const, text: w.message }))],
    criteria: criteria(rules),
    snippet: { title: t.title, description: t.description || null, siteName: t.siteName, favicon: t.favicon },
    actions: actionItems(t, rules),
    hasFix: t.status !== 'pass',
  };
}

const block = (heading: string, ...children: FixNode[]): FixNode => ({ t: 'section', heading, children });
const quote = (text: string): FixNode => ({ t: 'quote', cls: 'cm-example', text });

export function howToFix(t: MetaDescriptionOutput, rules: MetaDescriptionRules): FixDoc {
  const heading = 'How to fix: Meta Description';
  const nodes: FixNode[] = [];
  const max = rules?.maxLength?.value, min = rules?.minLength?.value;
  const fails = (t.rules || []).filter((r) => r.status === 'fail');
  const start = fromPage(t, rules);

  if (!t.description) {
    nodes.push({ t: 'p', cls: 'cm-intro', text: t.description === null
      ? 'The page has no meta description. Search engines often show it under the title in their results; without one, they pick text from the page themselves.'
      : 'The page has a meta description tag, but there is nothing in it.' });
    nodes.push(block('Add this to the page', { t: 'code', text: `<head>\n  <meta name="description" content="${start || 'One or two sentences about what the page offers.'}">\n</head>` }));
    if (start) nodes.push({ t: 'p', cls: 'cm-help', text: 'The example uses the first paragraph of your page. Check that it reads well as a summary before you use it.' });
    return { heading, nodes };
  }

  nodes.push({ t: 'p', cls: 'cm-intro', text: fails.length
    ? `The meta description did not pass ${fails.length === 1 ? 'one rule' : `${inWords(fails.length)} rules`}. Here is how to fix ${fails.length === 1 ? 'it' : 'each one'}.`
    : 'The meta description passed your rules, but there is something to check.' });
  if (fails.length || t.warnings?.length) {
    nodes.push({ t: 'list', failed: true, items: [...fails.map((r) => r.text), ...(t.warnings || []).map((w) => w.message)] });
  }
  nodes.push(block(`Your meta description now (${t.length} characters)`, { t: 'p', cls: 'cm-title', text: t.description }));

  if (failed(t, 'max-length') && max !== undefined) {
    nodes.push(block(`Too long: ${t.length} characters, the maximum is ${max}`,
      { t: 'p', text: 'Search engines cut long descriptions in their results, so the end may not be seen.' },
      { t: 'list', items: ['Say the most important thing in the first sentence.', 'Remove repeated words and filler.', 'One or two short sentences are enough.'] },
      { t: 'p', cls: 'cm-help', text: 'For example (cut at a whole sentence or word):' },
      quote(fitDescription(t.description, max))));
  }
  if (failed(t, 'min-length') && min !== undefined) {
    nodes.push(block(`Too short: ${t.length} characters, the minimum is ${min}`,
      { t: 'p', text: 'A very short description does not tell searchers enough. Say what the page offers and why it is worth a click.' },
      ...(start && len(start) >= min ? [{ t: 'p', cls: 'cm-help', text: 'A starting point from your page:' } as FixNode, quote(start)] : [])));
  }
  if (failed(t, 'not-title')) {
    nodes.push(block('Same as the meta title',
      { t: 'p', text: 'Search engines show the title and the description together, so a description that repeats the title adds nothing. Use it to say what the page offers.' },
      ...(start ? [{ t: 'p', cls: 'cm-help', text: 'A starting point from your page:' } as FixNode, quote(start)] : [])));
  }
  for (const w of t.warnings || []) nodes.push(block('Also check', { t: 'p', text: w.message }));
  return { heading, nodes };
}

export function tableRow(t: MetaDescriptionOutput) {
  return {
    content: t.description || '',
    contentNote: t.description === null ? 'No meta description tag' : 'Empty meta description',
    length: t.description ? t.length : '',
    lengthFailed: Boolean(failed(t, 'max-length') || failed(t, 'min-length')),
    problems: [...t.rules.filter((x) => x.status === 'fail').map((x) => x.text), ...t.warnings.map((w) => w.message)],
  };
}
