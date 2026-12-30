// Meta Description: the report row's summary, action items, acceptance-criteria list and "How to fix this" window.
// Rule-based like Meta Title (no AI): examples are made from the page's own description or its first paragraph.
// Ported from the Astro site (scripts/meta-description-fix.js). Pure functions: server and browser.
import type { MetaDescriptionResult, MetaDescriptionRules } from './meta-description.ts';
import type { SiteInfo } from '../shared/site-info.ts';
import { FIX_VIDEO } from '../shared/fix-help.ts';
import { inWords, len, type Criterion, type ExportData, type ExportField, type FixDoc, type FixNode, type Presentation, type RuleRow } from '../shared/advice-types.ts';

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
    rows: ruleRows(t, rules),
    summary: summaryLine(t),
  };
}

const NOT_CHECKED = 'Not checked';

/** The PDF rules table: what each rule checks (the criteria's wording) and what was found, in a few words. */
export function ruleRows(t: MetaDescriptionOutput, rules: MetaDescriptionRules): RuleRow[] {
  const check = Object.fromEntries(criteria(rules).map((c) => [c.icon, c.value]));
  const found = (id: string): string => {
    const r = t.rules.find((x) => x.id === id);
    if (!r || r.status === 'not-checked') return NOT_CHECKED;
    if (id === 'present') return r.status === 'pass' ? 'The tag exists' : t.description === null ? 'No tag' : 'The tag is empty';
    if (id === 'max-length' || id === 'min-length') return `${t.length} characters`;
    if (id === 'not-title') return !t.title ? 'No meta title' : r.status === 'pass' ? 'Different' : 'The same';
    return r.text;
  };
  const name: Record<string, [string, string]> = {
    present: ['Meta description tag', 'desc'], 'max-length': ['Maximum length', 'max'], 'min-length': ['Minimum length', 'min'],
    'not-title': ['Meta title', 'same'],
  };
  return [
    ...t.rules.map((r) => ({ rule: name[r.id]?.[0] ?? r.id, check: check[name[r.id]?.[1]] ?? '', found: found(r.id), status: r.status })),
    ...t.warnings.map((w) => ({ rule: 'Warning', check: '', found: w.message, status: 'warn' as const })),
  ];
}

/** One line for the PDF summary table: the first failed rule, else the length against its limit. */
export function summaryLine(t: MetaDescriptionOutput): string {
  const tidy = (s: string) => s.replace(/^The meta description is /, '').replace(/\.$/, '');
  const bad = t.rules.find((r) => r.status === 'fail');
  if (bad) return bad.id === 'max-length' || bad.id === 'min-length' ? `${tidy(bad.text).replace(/\. The maximum allowed is/, ', over the maximum of').replace(/\. The minimum allowed is/, ', under the minimum of')}` : bad.text.replace(/\.$/, '');
  if (t.warnings.length) return t.warnings[0].message.replace(/\.$/, '');
  const len = t.rules.find((r) => r.id === 'max-length' && r.status === 'pass') ?? t.rules.find((r) => r.id === 'min-length' && r.status === 'pass');
  return len ? tidy(len.text) : 'The page has a meta description tag';
}

const block = (heading: string, ...children: FixNode[]): FixNode => ({ t: 'section', heading, children });

export function howToFix(t: MetaDescriptionOutput, rules: MetaDescriptionRules): FixDoc {
  const heading = 'How to Fix Meta Description';
  const videoHeading = 'Learn more about meta description best practices';
  const max = rules?.maxLength?.on ? rules.maxLength.value : undefined;
  const min = rules?.minLength?.on ? rules.minLength.value : undefined;
  const fails = (t.rules || []).filter((r) => r.status === 'fail');
  const start = fromPage(t, rules);

  if (!t.description) {
    return {
      heading, video: FIX_VIDEO, videoHeading,
      lead: t.description === null ? 'This page has no meta description.' : 'This page has a meta description tag, but it is empty.',
      nodes: [
        { t: 'p', text: 'The meta description is the short text under the title in search results. Without one, search engines pick some text from the page themselves, which may not be what you want people to read.' },
        { t: 'steps', items: [
          { heading: 'Add a meta description to the page', children: [
            { t: 'p', text: start ? 'Put it inside the page\'s <head>. This example starts from the first paragraph of your page; check that it reads well as a summary.' : 'Put it inside the page\'s <head>, with one or two sentences about what the page offers.' },
            { t: 'copy', code: true, text: `<meta name="description" content="${(start || 'One or two sentences about what the page offers.').replace(/"/g, '&quot;')}">` },
          ] },
          { heading: 'Write it for people', children: [
            { t: 'list', items: [
              `${max ? `Up to ${max} characters` : 'About 120 to 160 characters'}, so it is not cut off.`,
              'Say what the page offers and why it is worth a click.',
              'A different description for every page.',
            ] },
          ] },
        ] },
      ],
    };
  }

  const nodes: FixNode[] = [];
  nodes.push(block('What we checked', { t: 'checklist', items: [
    ...(t.rules || []).map((r) => ({ text: r.text, status: r.status })),
    ...(t.warnings || []).map((w) => ({ text: w.message, status: 'warn' as const })),
  ] }));
  nodes.push({ t: 'current', label: 'Your meta description now', text: t.description });

  const steps: { heading: string; children: FixNode[] }[] = [];
  if (failed(t, 'max-length') && max !== undefined) {
    steps.push({ heading: `Shorten it to ${max} characters or fewer (${t.length - max} too many)`, children: [
      { t: 'p', text: 'Search engines cut long descriptions, so the end may not be seen.' },
      { t: 'list', items: ['Say the most important thing in the first sentence.', 'Remove repeated words and filler.', 'One or two short sentences are enough.'] },
      { t: 'p', cls: 'cm-help', text: 'For example (cut at a whole sentence or word):' },
      { t: 'copy', text: fitDescription(t.description, max) },
    ] });
  }
  if (failed(t, 'min-length') && min !== undefined) {
    steps.push({ heading: `Make it at least ${min} characters (${min - t.length} more)`, children: [
      { t: 'p', text: 'A very short description does not tell searchers enough. Say what the page offers and why it is worth a click.' },
      ...(start && len(start) >= min ? [{ t: 'p', cls: 'cm-help', text: 'A starting point from your page:' } as FixNode, { t: 'copy', text: start } as FixNode] : []),
    ] });
  }
  if (failed(t, 'not-title')) {
    steps.push({ heading: 'Make it different from the meta title', children: [
      { t: 'p', text: 'Search results show the title and the description together, so a description that repeats the title adds nothing. Use it to say what the page offers.' },
      ...(start ? [{ t: 'p', cls: 'cm-help', text: 'A starting point from your page:' } as FixNode, { t: 'copy', text: start } as FixNode] : []),
    ] });
  }
  for (const w of t.warnings || []) steps.push({ heading: 'Also check', children: [{ t: 'p', text: w.message }] });
  if (steps.length) nodes.push({ t: 'section', heading: steps.length === 1 ? 'How to fix it' : 'How to fix it, step by step', children: [{ t: 'steps', items: steps }] });
  return {
    heading, video: FIX_VIDEO, videoHeading, nodes,
    lead: fails.length
      ? `Your meta description did not pass ${fails.length === 1 ? 'one rule' : `${inWords(fails.length)} rules`}. ${fails.length === 1 ? 'Here is how to fix it.' : 'Here is how to fix each one.'}`
      : 'Your meta description passed your rules, but there is something to check.',
  };
}

/**
 * What the downloads (PDF, Excel, CSV) show for this result, as labelled columns. Only the rules the visitor ticked get
 * a column, like the tool page's table. The labels and their order never depend on the result.
 */
export function exportData(t: MetaDescriptionOutput, rules: MetaDescriptionRules): ExportData {
  const fields: ExportField[] = [{ label: 'Content', value: t.description ?? '' }];
  if (rules?.maxLength?.on || rules?.minLength?.on) {
    fields.push({ label: 'Length', value: t.description ? t.length : null, status: failed(t, 'max-length') || failed(t, 'min-length') ? 'fail' : undefined });
  }
  if (rules?.notEqualTitle) {
    const rule = t.rules.find((x) => x.id === 'not-title');
    const same = rule && rule.status !== 'not-checked' ? (rule.status === 'fail' ? 'Yes' : 'No') : null;
    fields.push({ label: 'Same as meta title', value: same, status: same === 'Yes' ? 'fail' : undefined });
  }
  return { fields };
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
