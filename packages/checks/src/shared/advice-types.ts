// The shapes shared by every check's advice (what the report and the tool tables show next to a result).
// Pure data: no DOM, no Node APIs, so the same code runs on the server and in the browser.

export type Status = 'pass' | 'warn' | 'fail';
export type RuleStatus = 'pass' | 'fail' | 'not-checked';

/**
 * The "How to fix this" window, as a small document tree. The website renders each node with fixed classes
 * (apps/web: components/report/FixDialog.tsx), so the wording lives here and the look lives in CSS.
 */
export type FixNode =
  | { t: 'p'; text: string; cls?: 'cm-intro' | 'cm-help' | 'cm-ok' | 'cm-title' }
  /** A quoted example: <p class="cm-example|cm-suggest-text"><q>text</q></p>. */
  | { t: 'quote'; text: string; cls: 'cm-example' | 'cm-suggest-text' }
  | { t: 'list'; items: string[]; failed?: boolean }
  | { t: 'code'; text: string }
  /** The text with some words highlighted. */
  | { t: 'marked'; text: string; words: string[] }
  | { t: 'section'; heading: string; children: FixNode[]; cls?: 'cm-suggest' | 'cm-note' }
  | { t: 'summary'; items: { term: string; value: string; result?: 'pass' | 'fail' }[] }
  | { t: 'table'; head: [string, string]; rows: [string, string][] }
  | { t: 'after'; label: string; text: string }
  | { t: 'chips'; items: string[] }
  | { t: 'link'; href: string; text: string };

export type FixDoc = { heading: string; nodes: FixNode[] };

/** One line of the "Chosen acceptance criteria" panel. `icon` picks a small picture. */
export type Criterion = { icon: 'tag' | 'max' | 'min' | 'h1' | 'case' | 'skip' | 'desc' | 'same'; name: string; value: string; note?: string; off?: boolean };

export type Chip = { label: string; value: string; status: 'pass' | 'fail' };

/** Everything a report row shows for one check's result. */
export type Presentation = {
  status: Status;
  message: string;
  found?: { label: string; text: string };
  chips: Chip[];
  /** "Test results" panel: one line per rule, then warnings. */
  lines: { status: RuleStatus | 'warn'; text: string }[];
  criteria: Criterion[];
  /** Google search preview. */
  snippet?: { title: string | null; description: string | null; siteName?: string; favicon?: string };
  /** Action items (one bullet each). Empty when the check passed. */
  actions: string[];
  /** A "How to fix this" window exists. */
  hasFix: boolean;
};

export const inWords = (n: number) => ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? String(n);

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
/** Length as a reader counts it (an emoji or an accented letter is one). */
export const len = (s: string) => [...segmenter.segment(s)].length;
