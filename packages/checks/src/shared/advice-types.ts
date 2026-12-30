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
  | { t: 'section'; heading: string; children: FixNode[]; cls?: 'cm-note' }
  | { t: 'summary'; items: { term: string; value: string; result?: 'pass' | 'fail' }[] }
  | { t: 'table'; head: [string, string]; rows: [string, string][] }
  | { t: 'after'; label: string; text: string }
  | { t: 'chips'; items: string[] }
  | { t: 'link'; href: string; text: string }
  /** Every rule of the test with its result (pass / fail / warning / not checked). */
  | { t: 'checklist'; items: { text: string; status: 'pass' | 'fail' | 'warn' | 'not-checked' }[] }
  /** The page's current text, plain: nothing marked or measured ("What we checked" already gives the length). */
  | { t: 'current'; label: string; text: string }
  /** A ready-to-use text with a Copy button. `note` is a short line under it. */
  | { t: 'copy'; text: string; note?: string; code?: boolean }
  /** Numbered steps, one per thing to fix. */
  | { t: 'steps'; items: { heading: string; children: FixNode[] }[] };

/**
 * The "How to fix this" window. `lead` is one short line under the heading (what is wrong, in a sentence).
 * `video` is a YouTube video, shown at the end of the window under `videoHeading` (shared/fix-help.ts: one place to swap it).
 */
export type FixDoc = { heading: string; lead?: string; nodes: FixNode[]; video?: FixVideo; videoHeading?: string };
export type FixVideo = { youtubeId: string; title: string };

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
  /**
   * The PDF report's rules table (Design/pdf-report): one row per rule with what it checks and a short "what we found",
   * then one row per warning. Optional: a check without it gets a table built from `lines`.
   */
  rows?: RuleRow[];
  /** One short line for the PDF summary table, e.g. "54 characters long, within the maximum of 65". Falls back to `message`. */
  summary?: string;
};

/** One row of the PDF report's rules table: "Maximum length | 65 characters | 54 characters | Pass". */
export type RuleRow = { rule: string; check: string; found: string; status: RuleStatus | 'warn' };

/**
 * What a check found, in a form the downloads (PDF, Excel, CSV) can use. Every check describes its own findings here,
 * and @webqa/exports turns them into columns, cells and layout, so a new test appears in all three files without
 * touching the export code. See packages/exports/README.md.
 *
 * `label` is a column heading in the tool tables and the Excel / CSV files, so keep it short ("Length", "Casing") and keep
 * the same labels, in the same order, for every result of a check (use `null` for "not applicable").
 */
export type ExportField = {
  label: string;
  /** The finding. `null` or '' = nothing to show for this page (it shows as an empty cell). Numbers stay numbers in Excel. */
  value: string | number | null;
  /** Colours the value: 'fail' when this finding is what made the check fail (e.g. a title that is too long). */
  status?: 'pass' | 'fail';
};

/**
 * A list-shaped finding (e.g. every image on the page, every broken link): a small table with its own columns. Shown as a
 * table in the PDF and on its own sheet in Excel. Keep it to what a person would read; hundreds of rows are fine.
 */
export type ExportTable = {
  title: string;
  columns: string[];
  rows: (string | number | null)[][];
};

export type ExportData = { fields: ExportField[]; tables?: ExportTable[] };

export const inWords = (n: number) => ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? String(n);

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
/** Length as a reader counts it (an emoji or an accented letter is one). */
export const len = (s: string) => [...segmenter.segment(s)].length;
