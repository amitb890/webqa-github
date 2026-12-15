// The casing part of the Meta Title "How to fix this" window: explains, word by word, what to change for
// title case or sentence case. Ported from the version 2 Astro site (scripts/casing-modal.js).
// `detail` is the test's casingDetail (../meta-title/meta-title.ts).
import type { CasingDetail } from '../meta-title/meta-title.ts';
import type { FixNode } from './advice-types.ts';

const MODE: Record<string, string> = { either: 'Title case or sentence case', title: 'Title case', sentence: 'Sentence case' };
const DETECTED: Record<string, string> = {
  title: 'title case', sentence: 'sentence case', neither: 'neither title case nor sentence case', 'not-applicable': 'not checked (no words to check)',
};
const strip = (w: string) => w.replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu, '');
const capital = (w: string) => w.charAt(0).toLocaleUpperCase() + w.slice(1).toLocaleLowerCase();

/**
 * The fix for one word. Title case: a capital first letter ("plan" -> "Plan").
 * Sentence case: a word with a capital loses it ("Putin" -> "putin"); a first word without one gets it.
 */
export const fixFor = (word: string, mode: 'title' | 'sentence') =>
  mode === 'title' ? capital(word) : /\p{Lu}/u.test(word) ? word.toLocaleLowerCase() : capital(word);

/** The title rewritten with every suggested change. */
export function rewritten(title: string, words: string[], mode: 'title' | 'sentence'): string {
  const set = new Set(words);
  return title.split(' ').map((token) => {
    const core = strip(token);
    return core && set.has(core) ? token.replace(core, fixFor(core, mode)) : token;
  }).join(' ');
}

function section(title: string, words: string[], mode: 'title' | 'sentence'): FixNode {
  const heading = mode === 'title' ? 'To pass title case' : 'To pass sentence case';
  if (!words.length) {
    return { t: 'section', heading, children: [{ t: 'p', cls: 'cm-ok', text: `The meta title already follows ${mode === 'title' ? 'title' : 'sentence'} case.` }] };
  }
  return {
    t: 'section', heading, children: [
      { t: 'p', cls: 'cm-help', text: mode === 'title'
        ? 'Each main word starts with a capital letter. Short joining words (a, and, of, the, to…) may stay lowercase.'
        : 'Only the first word of the title, and of each part after | - or :, starts with a capital letter.' },
      { t: 'marked', text: title, words },
      { t: 'table', head: ['Word', 'Change to'], rows: words.map((w) => [w, fixFor(w, mode)]) },
      { t: 'after', label: 'The meta title would then read: ', text: rewritten(title, words, mode) },
    ],
  };
}

/** The casing explanation: summary, the words to change for each casing that applies, skipped words, names note. */
export function casingNodes(title: string, detail: CasingDetail): FixNode[] {
  const nodes: FixNode[] = [{
    t: 'summary', items: [
      { term: 'Rule chosen', value: MODE[detail.mode] || detail.mode },
      { term: 'The meta title is in', value: DETECTED[detail.detected] || detail.detected },
      { term: 'Result', value: detail.passed ? 'Passed' : 'Failed', result: detail.passed ? 'pass' : 'fail' },
    ],
  }];
  if (detail.mode === 'title' || detail.mode === 'either') nodes.push(section(title, detail.titleCaseBreakers, 'title'));
  if (detail.mode === 'sentence' || detail.mode === 'either') nodes.push(section(title, detail.sentenceCaseBreakers, 'sentence'));
  if (detail.mode === 'either' && !detail.passed) nodes.push({ t: 'p', cls: 'cm-help', text: 'Your rule accepts either one, so making either set of changes is enough.' });

  if (detail.skippedWords?.length) {
    nodes.push({
      t: 'section', heading: 'Words not checked', children: [
        { t: 'p', cls: 'cm-help', text: 'Abbreviations in capitals (SEO), words with numbers (2026), words with a capital inside (iPhone) and your excluded words are skipped.' },
        { t: 'chips', items: detail.skippedWords },
      ],
    });
  }
  const names: FixNode[] = [
    { t: 'p', text: 'Names of people, places and brands keep their capital letters in any casing. If a word in the list above is a name, do not change it: add it to “Exclude specific words from casing checks” in the test settings, and the casing check will skip it.' },
  ];
  if (detail.excludedWords) names.push({ t: 'p', cls: 'cm-help', text: `Your excluded words: ${detail.excludedWords}` });
  names.push({ t: 'link', href: '/support/title-case-and-sentence-case', text: 'How Webqa checks title case and sentence case →' });
  nodes.push({ t: 'section', cls: 'cm-note', heading: 'Names and brands', children: names });
  return nodes;
}
