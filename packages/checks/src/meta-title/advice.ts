// Meta Title: what the report and the tool table show for a result: the row's summary, the action items,
// the acceptance-criteria list and the "How to fix this" window. Suggestions are made from the page's own
// title, so the examples are about the visitor's page. Ported from the Astro site (scripts/meta-title-fix.js).
// Pure functions: they run on the server and in the browser.
import type { MetaTitleResult, MetaTitleRules } from './meta-title.ts';
import type { SiteInfo } from '../shared/site-info.ts';
import { rewritten, casingNodes } from '../shared/casing-advice.ts';
import { inWords, len, type Criterion, type FixDoc, type FixNode, type Presentation } from '../shared/advice-types.ts';

/** What the meta-title check stores: the test's result, the page's description (for the preview) and its site info. */
export type MetaTitleOutput = MetaTitleResult & SiteInfo & { description: string };

const JOINING = /^(a|an|the|and|or|but|nor|of|in|on|at|to|for|by|with|from|as|vs|via)$/i;
const SEPARATOR = /( (?:\||-|–|—) |: )/;
const failed = (t: MetaTitleOutput, id: string) => t.rules?.some((r) => r.id === id && r.status === 'fail');
const CASING_NAME: Record<string, string> = { title: 'Title case', sentence: 'Sentence case', neither: 'Neither', 'not-applicable': 'Not applicable' };

/**
 * The title with the casing fixed: the casing the rule asks for. For "either", title case: it only adds capitals, so it
 * never lowercases a name ("Putin", "China"), which a sentence-case example would.
 */
export function casingFixed(t: MetaTitleOutput): string | null {
  const d = t.casingDetail;
  if (!d || d.passed || !t.title) return t.title;
  const mode = d.mode === 'either' ? 'title' : d.mode;
  return rewritten(t.title, mode === 'title' ? d.titleCaseBreakers : d.sentenceCaseBreakers, mode);
}

/** A shorter title: first drop trailing parts after | - – — :, then whole words from the end. Never cut a word. */
export function shorten(title: string, max: number): string {
  if (len(title) <= max) return title;
  let parts = title.split(SEPARATOR);
  while (parts.length > 1 && len(parts.join('')) > max) parts = parts.slice(0, -2);
  // Dropping whole parts can leave too little ("BBC News"): then cut the full title at whole words instead.
  const base = len(parts.join('')) >= max * 0.6 ? parts.join('') : title;
  const words = base.split(' ');
  while (words.length > 1 && len(words.join(' ')) > max) words.pop();
  while (words.length > 1 && (JOINING.test(words[words.length - 1]) || /^[\p{P}\p{S}]+$/u.test(words[words.length - 1]))) words.pop();
  return words.join(' ').replace(/[\s,;:|\-–—]+$/u, '');
}

/** "<title> | <site name>", made to fit `max` by shortening the first part. Null when it cannot fit. */
function withSiteName(title: string, site: string | undefined, max: number | null): string | null {
  if (!site || title.toLowerCase().includes(site.toLowerCase())) return null;
  const tail = ` | ${site}`;
  const room = max ? max - len(tail) : Infinity;
  if (room < 10) return null;
  return shorten(title, room) + tail;
}

/** One suggested title that fixes everything it can: casing, then H1 / minimum length (site name), then length. */
export function suggestedTitle(t: MetaTitleOutput, rules: MetaTitleRules): string | null {
  if (!t.title) return null;
  const max = rules?.maxLength?.on ? rules.maxLength.value : null;
  let s = casingFixed(t) ?? t.title;
  if (failed(t, 'not-h1') || failed(t, 'min-length')) s = withSiteName(s, t.siteName, max) ?? s;
  if (max) s = shorten(s, max);
  return s === t.title ? null : s;
}

/** Action items, one bullet per failed rule or warning, with an example made from this page's title. */
export function actionItems(t: MetaTitleOutput, rules: MetaTitleRules): string[] {
  if (t.status === 'pass') return [];
  const items: string[] = [];
  if (!t.title) {
    const guess = t.h1s?.[0] || t.siteName;
    items.push(t.title === null
      ? `Add a <title> tag to the page's <head>${guess ? `, for example: <title>${guess}</title>` : '.'}`
      : `Write a short description of the page in its <title> tag${guess ? `, for example: "${guess}"` : '.'}`);
    return items;
  }
  const max = rules?.maxLength?.value, min = rules?.minLength?.value;
  if (failed(t, 'max-length')) items.push(`Shorten the meta title to ${max} characters or fewer (now ${t.length}), for example: "${shorten(casingFixed(t) ?? t.title, max)}".`);
  if (failed(t, 'min-length')) {
    const longer = withSiteName(t.title, t.siteName, rules?.maxLength?.on ? max : null);
    items.push(`Make the meta title at least ${min} characters long (now ${t.length})${longer && len(longer) >= min ? `, for example: "${longer}"` : ': say what the page is about in a few more words'}.`);
  }
  if (failed(t, 'not-h1')) {
    const other = withSiteName(t.title, t.siteName, rules?.maxLength?.on ? max : null);
    items.push(`Make the meta title different from the H1 heading${other ? `, for example: "${other}"` : ': add a benefit or the site name'}.`);
  }
  if (failed(t, 'casing') && t.casingDetail) {
    const d = t.casingDetail;
    const which = d.mode === 'title' ? 'title case' : d.mode === 'sentence' ? 'sentence case' : 'title case or sentence case';
    items.push(`Write the meta title in ${which}, for example: "${casingFixed(t)}".${d.mode === 'sentence' ? ' Keep the capitals of names (people, places, brands).' : ''}`);
  }
  for (const w of t.warnings || []) items.push(w.message);
  const all = suggestedTitle(t, rules);
  if (items.length > 1 && all) items.push(`All of the above together: "${all}".`);
  return items;
}

/** The rules the test ran with, in words, for the "Chosen acceptance criteria" panel. */
export function criteria(rules: MetaTitleRules | null): Criterion[] {
  const list: Criterion[] = [{ icon: 'tag', name: 'Meta title tag', value: 'Must exist and not be empty', note: 'Always checked' }];
  if (!rules) return list;
  if (rules.maxLength.on) list.push({ icon: 'max', name: 'Maximum length', value: `${rules.maxLength.value} characters` });
  if (rules.minLength.on) list.push({ icon: 'min', name: 'Minimum length', value: `${rules.minLength.value} characters` });
  if (rules.notEqualH1) list.push({ icon: 'h1', name: 'H1 heading', value: 'Must be different from the H1 heading' });
  if (rules.casing.on) list.push({ icon: 'case', name: 'Casing', value: { either: 'Title case or sentence case', title: 'Title case', sentence: 'Sentence case' }[rules.casing.mode] });
  else list.push({ icon: 'case', name: 'Casing', value: 'Not checked', off: true });
  if (rules.casing.on && rules.excludedWords.on && rules.excludedWords.words.trim()) list.push({ icon: 'skip', name: 'Skipped by the casing check', value: rules.excludedWords.words });
  return list;
}

/** Everything the analysis page shows for this result. */
export function present(t: MetaTitleOutput, rules: MetaTitleRules): Presentation {
  const casingName = t.casing ? CASING_NAME[t.casing] : undefined;
  return {
    status: t.status,
    message: t.message,
    found: t.title ? { label: 'Title tag content', text: t.title } : undefined,
    chips: t.title ? [
      { label: 'Length', value: `${t.length} characters`, status: failed(t, 'max-length') || failed(t, 'min-length') ? 'fail' : 'pass' },
      ...(casingName ? [{ label: 'Casing', value: casingName, status: failed(t, 'casing') ? 'fail' as const : 'pass' as const }] : []),
    ] : [],
    lines: [...t.rules.map((r) => ({ status: r.status, text: r.text })), ...t.warnings.map((w) => ({ status: 'warn' as const, text: w.message }))],
    criteria: criteria(rules),
    snippet: { title: t.title, description: t.description || null, siteName: t.siteName, favicon: t.favicon },
    actions: actionItems(t, rules),
    hasFix: t.status !== 'pass',
  };
}

const block = (heading: string, ...children: FixNode[]): FixNode => ({ t: 'section', heading, children });

/** The "How to fix this" window: a suggested title, then one part per failed rule (and warnings). */
export function howToFix(t: MetaTitleOutput, rules: MetaTitleRules): FixDoc {
  const heading = 'How to fix: Meta Title';
  const nodes: FixNode[] = [];
  const max = rules?.maxLength?.value, min = rules?.minLength?.value;
  const fails = (t.rules || []).filter((r) => r.status === 'fail');

  if (!t.title) {
    const guess = t.h1s?.[0] || t.siteName || 'A short description of the page';
    nodes.push({ t: 'p', text: t.title === null
      ? 'The page has no <title> tag. Search engines and browsers use it as the page\'s name, so every page needs one.'
      : 'The page has a <title> tag, but there is nothing in it.' });
    nodes.push(block('Add this to the page', { t: 'code', text: `<head>\n  <title>${guess}</title>\n</head>` }));
    return { heading, nodes };
  }

  nodes.push({ t: 'p', cls: 'cm-intro', text: fails.length
    ? `The meta title did not pass ${fails.length === 1 ? 'one rule' : `${inWords(fails.length)} rules`}. Here is how to fix ${fails.length === 1 ? 'it' : 'each one'}.`
    : 'The meta title passed your rules, but there is something to check.' });
  // The failed rules (and warnings), as bullets, right under that line.
  if (fails.length || t.warnings?.length) {
    nodes.push({ t: 'list', failed: true, items: [...fails.map((r) => r.text), ...(t.warnings || []).map((w) => w.message)] });
  }
  nodes.push(block(`Your meta title now (${t.length} characters)`, { t: 'p', cls: 'cm-title', text: t.title }));

  const all = suggestedTitle(t, rules);
  if (all) {
    nodes.push({
      t: 'section', cls: 'cm-suggest', heading: 'Suggested meta title', children: [
        { t: 'quote', cls: 'cm-suggest-text', text: all },
        { t: 'p', cls: 'cm-help', text: `${len(all)} characters. Made from your current title: check that it still describes the page before you use it.` },
      ],
    });
  }

  if (failed(t, 'max-length') && max !== undefined) {
    nodes.push(block(`Too long: ${t.length} characters, the maximum is ${max}`,
      { t: 'p', text: 'Search engines cut long titles in their results, so the end of your title may not be seen.' },
      { t: 'list', items: ['Put the most important words first.', 'Remove filler words and repeated words.', 'If the title ends with the site name, shorten or drop it.'] },
      { t: 'p', cls: 'cm-help', text: 'For example:' },
      { t: 'quote', cls: 'cm-example', text: shorten(casingFixed(t) ?? t.title, max) }));
  }
  if (failed(t, 'min-length') && min !== undefined) {
    const longer = withSiteName(t.title, t.siteName, rules?.maxLength?.on ? max ?? null : null);
    nodes.push(block(`Too short: ${t.length} characters, the minimum is ${min}`,
      { t: 'p', text: 'A very short title does not tell searchers enough about the page. Say what the page is about in a few more words.' },
      ...(longer && len(longer) >= min ? [{ t: 'p', cls: 'cm-help', text: 'For example:' } as FixNode, { t: 'quote', cls: 'cm-example', text: longer } as FixNode] : [])));
  }
  if (failed(t, 'not-h1')) {
    const title = t.title;
    const h1 = t.h1s?.find((h) => h.toLowerCase().trim() === title.toLowerCase().trim()) || t.h1s?.[0] || '';
    const other = withSiteName(title, t.siteName, rules?.maxLength?.on ? max ?? null : null);
    nodes.push(block('Same as the H1 heading',
      { t: 'p', text: `The meta title and the H1 heading both say "${h1}". The meta title is shown in search results and on the browser tab; the H1 is the heading on the page. Use the title to add something: the site name, a benefit or a key detail.` },
      ...(other ? [{ t: 'p', cls: 'cm-help', text: 'For example:' } as FixNode, { t: 'quote', cls: 'cm-example', text: other } as FixNode] : [])));
  }
  if (failed(t, 'casing') && t.casingDetail) {
    nodes.push({ t: 'section', heading: 'Casing', children: [] }, ...casingNodes(t.title, t.casingDetail));
  }
  for (const w of t.warnings || []) nodes.push(block('Also check', { t: 'p', text: w.message }));
  return { heading, nodes };
}

/** The values the tool page's results table shows for one URL. */
export function tableRow(t: MetaTitleOutput) {
  const h1Rule = t.rules.find((x) => x.id === 'not-h1');
  return {
    content: t.title || '',
    contentNote: t.title === null ? 'No meta title tag' : 'Empty meta title',
    length: t.title ? t.length : '',
    lengthFailed: Boolean(failed(t, 'max-length') || failed(t, 'min-length')),
    titleEqualsH1: h1Rule && h1Rule.status !== 'not-checked' ? (h1Rule.status === 'fail' ? 'Yes' : 'No') : '',
    casing: t.title && t.casing ? CASING_NAME[t.casing] || '' : '',
    casingFailed: Boolean(failed(t, 'casing')),
    problems: [...t.rules.filter((x) => x.status === 'fail').map((x) => x.text), ...t.warnings.map((w) => w.message)],
  };
}
