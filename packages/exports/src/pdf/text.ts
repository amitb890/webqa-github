// Text going into the PDF. Titles, descriptions and URLs come from other people's websites, so they can hold anything:
// emoji, scripts the PDF fonts do not have, control characters, a 2,000-character URL. These helpers keep the layout intact.
// (Excel and CSV files keep every character; only the PDF is limited to the fonts it carries.)

/** Emoji and the invisible joiners that build them. The PDF fonts have no emoji; showing "?" for each would look like a bug. */
const EMOJI = /[\p{Extended_Pictographic}\p{Regional_Indicator}\u{FE0E}\u{FE0F}\u{200D}\u{20E3}\u{1F3FB}-\u{1F3FF}\u{E0020}-\u{E007F}]/gu;
/** Control characters and direction marks (the bidi algorithm does its own work). Tabs and line breaks become spaces / stay. */
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF\u00AD]/g;
/** What the embedded fonts can draw (see scripts/build-assets.ts). Anything else is shown as "?". */
const UNSUPPORTED = /[^\n\u0020-\u007E\u00A0-\u024F\u0300-\u036F\u0370-\u03FF\u0400-\u045F\u0490\u0491\u04B0\u04B1\u0600-\u06FF\u0750-\u077F\u1E00-\u1EFF\u2000-\u206F\u20A0-\u20BF\u2116\u2122\u2212\u2215]+/gu;

/** Safe text for the PDF: no emoji or control characters, unsupported scripts shown as one "?" per run, at most `max` characters. */
export function pdfText(value: string | number | null | undefined, max = 1500): string {
  let s = String(value ?? '').normalize('NFC').replace(/[\t\r]/g, ' ').replace(EMOJI, '').replace(CONTROL, '');
  s = s.replace(UNSUPPORTED, '?').replace(/ {2,}/g, ' ').trim();
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s;
}

/**
 * A long unbroken string (a URL) for the PDF. The renderer wraps it after / ? & = # - _ and dots (the hyphenation callback in
 * fonts.ts; a zero-width space is NOT a break there). Kept as a function so every URL goes through one place.
 */
export const breakable = (s: string) => pdfText(s, 2100);

/** "https://www.example.com/path" -> "example.com/path": a URL for a tight place, without the scheme and www. */
export const shortUrl = (url: string, max = 70) => {
  const s = url.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
};

/** True when the text holds Arabic or Hebrew letters: the PDF lays such text out right to left. */
export const isRtl = (s: string) => /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/.test(s);
