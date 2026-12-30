// Meta Title: what the report and the tool table show for a result: the row's summary, the action items,
// the acceptance-criteria list and the "How to fix this" window. Suggestions are made from the page's own
// title, so the examples are about the visitor's page. Ported from the Astro site (scripts/meta-title-fix.js).
// Pure functions: they run on the server and in the browser.
import type { MetaTitleResult, MetaTitleRules } from './meta-title.ts';
import type { SiteInfo } from '../shared/site-info.ts';
import { rewritten, casingNodes } from '../shared/casing-advice.ts';
import { FIX_VIDEO } from '../shared/fix-help.ts';
import { inWords, len, type Criterion, type ExportData, type ExportField, type FixDoc, type FixNode, type Presentation, type RuleRow } from '../shared/advice-types.ts';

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
    rows: ruleRows(t, rules),
    summary: summaryLine(t),
  };
}

const NOT_CHECKED = 'Not checked';

/** The PDF rules table: what each rule checks (the criteria's wording) and what was found, in a few words. */
export function ruleRows(t: MetaTitleOutput, rules: MetaTitleRules): RuleRow[] {
  const check = Object.fromEntries(criteria(rules).map((c) => [c.icon, c.value]));
  const found = (id: string): string => {
    const r = t.rules.find((x) => x.id === id);
    if (!r || r.status === 'not-checked') return NOT_CHECKED;
    if (id === 'present') return r.status === 'pass' ? 'The tag exists' : t.title === null ? 'No tag' : 'The tag is empty';
    if (id === 'max-length' || id === 'min-length') return `${t.length} characters`;
    if (id === 'not-h1') return !t.h1s?.length ? 'No H1 heading' : r.status === 'pass' ? 'Different' : 'The same';
    if (id === 'casing') return t.casing ? CASING_NAME[t.casing] ?? NOT_CHECKED : NOT_CHECKED;
    return r.text;
  };
  const name: Record<string, [string, string]> = {
    present: ['Meta title tag', 'tag'], 'max-length': ['Maximum length', 'max'], 'min-length': ['Minimum length', 'min'],
    'not-h1': ['H1 heading', 'h1'], casing: ['Casing', 'case'],
  };
  return [
    ...t.rules.map((r) => ({ rule: name[r.id]?.[0] ?? r.id, check: check[name[r.id]?.[1]] ?? '', found: found(r.id), status: r.status })),
    ...t.warnings.map((w) => ({ rule: 'Warning', check: '', found: w.message, status: 'warn' as const })),
  ];
}

/** One line for the PDF summary table: the first failed rule, else the length against its limit. */
export function summaryLine(t: MetaTitleOutput): string {
  const tidy = (s: string) => s.replace(/^The meta title is /, '').replace(/\.$/, '');
  const bad = t.rules.find((r) => r.status === 'fail');
  if (bad) return bad.id === 'max-length' || bad.id === 'min-length' ? `${tidy(bad.text).replace(/\. The maximum allowed is/, ', over the maximum of').replace(/\. The minimum allowed is/, ', under the minimum of')}` : bad.text.replace(/\.$/, '');
  if (t.warnings.length) return t.warnings[0].message.replace(/\.$/, '');
  const len = t.rules.find((r) => r.id === 'max-length' && r.status === 'pass') ?? t.rules.find((r) => r.id === 'min-length' && r.status === 'pass');
  return len ? tidy(len.text) : 'The page has a meta title tag';
}

const block = (heading: string, ...children: FixNode[]): FixNode => ({ t: 'section', heading, children });

/** Every rule with its result, then warnings: the "What we checked" list at the top of the window. */
function checklist(t: MetaTitleOutput): FixNode {
  return { t: 'checklist', items: [
    ...(t.rules || []).map((r) => ({ text: r.text, status: r.status })),
    ...(t.warnings || []).map((w) => ({ text: w.message, status: 'warn' as const })),
  ] };
}

/**
 * The "How to fix this" window. Order: one line on what is wrong, what was checked, the title now, one suggested title that fixes everything it can (with Copy), then a numbered step per failed rule,
 * and a video.
 */
export function howToFix(t: MetaTitleOutput, rules: MetaTitleRules): FixDoc {
  const heading = 'How to Fix Meta Title';
  const videoHeading = 'Learn more about meta title best practices';
  const max = rules?.maxLength?.on ? rules.maxLength.value : undefined;
  const min = rules?.minLength?.on ? rules.minLength.value : undefined;
  const fails = (t.rules || []).filter((r) => r.status === 'fail');

  if (!t.title) {
    const guess = t.h1s?.[0] || t.siteName || 'A short description of the page';
    const example = t.siteName && guess !== t.siteName && !guess.toLowerCase().includes(t.siteName.toLowerCase()) ? `${guess} | ${t.siteName}` : guess;
    return {
      heading, video: FIX_VIDEO, videoHeading,
      lead: t.title === null ? 'This page has no <title> tag.' : 'This page has a <title> tag, but it is empty.',
      nodes: [
        { t: 'p', text: 'The meta title is the clickable headline in search results and the name on the browser tab. Every page needs its own.' },
        { t: 'steps', items: [
          { heading: 'Add a title to the page', children: [
            { t: 'p', text: `Put it inside the page's <head>. ${t.h1s?.[0] ? 'This example uses your H1 heading' + (t.siteName ? ' and your site name' : '') + '; check that it describes the page.' : 'Describe the page in a few words.'}` },
            { t: 'copy', code: true, text: `<title>${example}</title>` },
          ] },
          { heading: 'Keep it short and specific', children: [
            { t: 'list', items: [
              `${max ? `Up to ${max} characters` : 'About 50 to 60 characters'}, so search engines show all of it.`,
              'Most important words first; the site name, if you use it, at the end.',
              'A different title for every page.',
            ] },
          ] },
        ] },
      ],
    };
  }

  const nodes: FixNode[] = [];
  nodes.push(block('What we checked', checklist(t)));
  nodes.push({ t: 'current', label: 'Your meta title now', text: t.title });

  const all = suggestedTitle(t, rules);
  if (all) {
    nodes.push(block('Suggested meta title', { t: 'copy', text: all }));
  }

  const steps: { heading: string; children: FixNode[] }[] = [];
  if (failed(t, 'max-length') && max !== undefined) {
    steps.push({ heading: `Shorten it to ${max} characters or fewer (${t.length - max} too many)`, children: [
      { t: 'p', text: 'Search engines cut long titles, so the end of yours may not be seen.' },
      { t: 'list', items: ['Put the most important words first.', 'Remove filler words and words that repeat.', 'If the title ends with the site name, shorten it or drop it.'] },
      { t: 'p', cls: 'cm-help', text: 'For example:' },
      { t: 'copy', text: shorten(casingFixed(t) ?? t.title, max) },
    ] });
  }
  if (failed(t, 'min-length') && min !== undefined) {
    const longer = withSiteName(t.title, t.siteName, max ?? null);
    steps.push({ heading: `Make it at least ${min} characters (${min - t.length} more)`, children: [
      { t: 'p', text: 'A very short title does not tell searchers enough. Add what the page offers, a key detail or the site name.' },
      ...(longer && len(longer) >= min ? [{ t: 'p', cls: 'cm-help', text: 'For example:' } as FixNode, { t: 'copy', text: longer } as FixNode] : []),
    ] });
  }
  if (failed(t, 'not-h1')) {
    const h1 = t.h1s?.find((h) => h.toLowerCase().trim() === t.title!.toLowerCase().trim()) || t.h1s?.[0] || '';
    const other = withSiteName(t.title, t.siteName, max ?? null);
    steps.push({ heading: 'Make it different from the H1 heading', children: [
      { t: 'p', text: `The meta title and the H1 heading both say "${h1}". The H1 is the heading people see on the page; the title is what they see in search results before they click. Use the title to add something: the site name, a benefit or a key detail.` },
      ...(other ? [{ t: 'p', cls: 'cm-help', text: 'For example:' } as FixNode, { t: 'copy', text: other } as FixNode] : []),
    ] });
  }
  if (failed(t, 'casing') && t.casingDetail) {
    steps.push({ heading: 'Fix the casing', children: casingNodes(t.title, t.casingDetail) });
  }
  for (const w of t.warnings || []) steps.push({ heading: 'Also check', children: [{ t: 'p', text: w.message }] });
  if (steps.length) nodes.push({ t: 'section', heading: steps.length === 1 ? 'How to fix it' : 'How to fix it, step by step', children: [{ t: 'steps', items: steps }] });
  return {
    heading, video: FIX_VIDEO, videoHeading, nodes,
    lead: fails.length
      ? `Your meta title did not pass ${fails.length === 1 ? 'one rule' : `${inWords(fails.length)} rules`}. ${fails.length === 1 ? 'Here is how to fix it.' : 'Here is how to fix each one.'}`
      : 'Your meta title passed your rules, but there is something to check.',
  };
}

/**
 * What the downloads (PDF, Excel, CSV) show for this result, as labelled columns. Only the rules the visitor ticked get
 * a column, like the tool page's table. The labels and their order never depend on the result.
 */
export function exportData(t: MetaTitleOutput, rules: MetaTitleRules): ExportData {
  const h1Rule = t.rules.find((x) => x.id === 'not-h1');
  const fields: ExportField[] = [{ label: 'Content', value: t.title ?? '' }];
  if (rules?.maxLength?.on || rules?.minLength?.on) {
    fields.push({ label: 'Length', value: t.title ? t.length : null, status: failed(t, 'max-length') || failed(t, 'min-length') ? 'fail' : undefined });
  }
  if (rules?.notEqualH1) {
    const same = h1Rule && h1Rule.status !== 'not-checked' ? (h1Rule.status === 'fail' ? 'Yes' : 'No') : null;
    fields.push({ label: 'Title equal to H1', value: same, status: same === 'Yes' ? 'fail' : undefined });
  }
  if (rules?.casing?.on) {
    fields.push({ label: 'Casing', value: t.title && t.casing ? CASING_NAME[t.casing] ?? null : null, status: failed(t, 'casing') ? 'fail' : undefined });
  }
  return { fields };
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
