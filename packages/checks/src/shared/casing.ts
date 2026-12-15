// Title case and sentence case, as agreed with Amit on 2026-11-14 (spec: ../meta-title/README.md, section 4).
// Explained for visitors in the support article /support/title-case-and-sentence-case: keep the two in step.
// Shared so the Open Graph title and Twitter title tests can use the same rules later.

/** Short joining words that may stay lowercase in title case, unless they are the first word. */
export const JOINING_WORDS = new Set(['a', 'an', 'the', 'and', 'or', 'but', 'nor', 'of', 'in', 'on', 'at', 'to', 'for', 'by', 'with', 'from', 'as', 'vs', 'via']);

/** Separators that start a new part of a title; in sentence case each part is a sentence of its own. */
const PART_SEPARATOR = / (?:\||-|–|—) |: /;

export type CasingName = 'title' | 'sentence' | 'neither' | 'not-applicable';

export type CasingResult = {
  detected: CasingName; // what the title is written in
  isTitleCase: boolean | null; // null = no words to check
  isSentenceCase: boolean | null;
  titleCaseBreakers: string[]; // words that break title case (punctuation at their edges removed)
  sentenceCaseBreakers: string[];
  checkedWords: number;
  skippedWords: string[]; // words the check did not look at (excluded, acronyms, digits, inner capitals, no capitals)
};

const hasCase = (s: string) => s.toUpperCase() !== s.toLowerCase();
const isUpper = (ch: string) => hasCase(ch) && ch === ch.toUpperCase();
const hasUpper = (s: string) => [...s].some(isUpper);

/** "Excluded, words ,Example Store" -> {"excluded", "words", "example", "store"} */
export function parseExcludedWords(text: string): Set<string> {
  return new Set(
    (text ?? '').split(',').flatMap((seg) => seg.trim().split(/\s+/)).map((w) => w.trim().toLowerCase()).filter(Boolean),
  );
}

type Word = { raw: string; core: string; first: boolean }; // first = the first real word of the text (symbols aside)

/** The words the casing check looks at, with punctuation at their edges removed; skipped words left out. */
function checkableWords(text: string, excluded: Set<string>, skipped: string[] = []): Word[] {
  const out: Word[] = [];
  let position = 0;
  for (const raw of text.split(' ')) {
    const core = raw.replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu, '');
    if (!core) continue; // a symbol or separator on its own: | - – — : & + / •
    const first = position++ === 0; // counted before skipping, so "SEO tips" does not make "tips" the first word
    if (!hasCase(core)) { skipped.push(core); continue; } // no capital letters exist in this script (e.g. Japanese, Arabic)
    if (excluded.has(core.toLowerCase())) { skipped.push(core); continue; } // the visitor's excluded words
    if (/\d/.test(core)) { skipped.push(core); continue; } // 2026, 10x, H1
    const letters = [...core].filter(hasCase);
    if (letters.length >= 2 && letters.every(isUpper)) { skipped.push(core); continue; } // SEO, USA, HTML
    if (innerCapital(core)) { skipped.push(core); continue; } // iPhone, eBay, WordPress, McDonald
    out.push({ raw, core, first });
  }
  return out;
}

/**
 * Capitals that are neither the first letter nor right after a hyphen: "iPhone", "WordPress", "McDonald".
 * Such words are written the way the brand writes them, so the casing check skips them.
 * ("Long-Term" has a capital after a hyphen; that is not an inner capital.)
 */
function innerCapital(word: string): boolean {
  const chars = [...word];
  const first = chars.findIndex(hasCase);
  return chars.some((ch, i) => i !== first && isUpper(ch) && chars[i - 1] !== '-');
}

/**
 * Starts with a capital and has no other capitals, except right after a hyphen.
 * "Bags", "Long-term" and "Long-Term" yes; "bags" no.
 */
const capitalised = (w: string) => isUpper([...w].filter(hasCase)[0]);
const lowercase = (w: string) => !hasUpper(w);

export function checkCasing(title: string, excludedWords = ''): CasingResult {
  const excluded = parseExcludedWords(excludedWords);

  // Title case: every checked word capitalised; joining words may be lowercase unless first.
  const skipped: string[] = [];
  const words = checkableWords(title, excluded, skipped);
  const titleCaseBreakers: string[] = [];
  words.forEach((w) => {
    const ok = capitalised(w.core) || (!w.first && JOINING_WORDS.has(w.core.toLowerCase()) && lowercase(w.core));
    if (!ok) titleCaseBreakers.push(w.core);
  });

  // Sentence case: per part, the first word capitalised, the others lowercase. When the first word is skipped
  // ("SEO tips", "2026 guide"), the next words are simply lowercase.
  const sentenceCaseBreakers: string[] = [];
  for (const part of title.split(PART_SEPARATOR)) {
    checkableWords(part, excluded).forEach((w) => {
      const ok = w.first ? capitalised(w.core) : lowercase(w.core);
      if (!ok) sentenceCaseBreakers.push(w.core);
    });
  }

  const checked = words.length;
  const isTitleCase = checked ? titleCaseBreakers.length === 0 : null;
  const isSentenceCase = checked ? sentenceCaseBreakers.length === 0 : null;
  const detected: CasingName = !checked ? 'not-applicable' : isTitleCase ? 'title' : isSentenceCase ? 'sentence' : 'neither';
  return { detected, isTitleCase, isSentenceCase, titleCaseBreakers: unique(titleCaseBreakers), sentenceCaseBreakers: unique(sentenceCaseBreakers), checkedWords: checked, skippedWords: unique(skipped) };
}

const unique = (list: string[]) => [...new Set(list)];

export const CASING_LABEL: Record<CasingName, string> = {
  title: 'Title case',
  sentence: 'Sentence case',
  neither: 'Neither title case nor sentence case',
  'not-applicable': 'Not applicable',
};
