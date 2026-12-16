// Registers the embedded fonts (assets.generated.ts) with the PDF renderer, once per process.
import { Font } from '@react-pdf/renderer';
import { EMBEDDED_FONTS, FONT_FAMILIES } from './assets.generated.ts';

/** Use as `fontFamily`. The first family that has a character's glyph draws it: Latin, then Latin Extended, Cyrillic, Greek, Vietnamese, Arabic. */
export const FONT_STACK: string[] = [...FONT_FAMILIES];

const g = globalThis as unknown as { __webqaPdfFonts?: boolean };

export function registerFonts() {
  if (g.__webqaPdfFonts) return;
  g.__webqaPdfFonts = true;
  for (const family of new Set(EMBEDDED_FONTS.map((f) => f.family))) {
    Font.register({
      family,
      fonts: EMBEDDED_FONTS.filter((f) => f.family === family).map((f) => ({ src: f.src, fontWeight: f.weight })),
    });
  }
  // No hyphenation of ordinary words. A long unbroken string (a URL) may wrap after / ? & = # _ - . , ; : |, and a very long
  // run with none of those (a token, a hash) every 28 characters. A part with `hyphen: null` breaks WITHOUT adding a "-",
  // so a wrapped URL still reads as the same URL. (The renderer's types only list strings, hence the cast.)
  Font.registerHyphenationCallback(((word: string) => {
    if (word.length <= 18) return [word];
    const parts = word.split(/(?<=[/?&=#_\-.,;:|])(?=[^/?&=#_\-.,;:|])/).flatMap((p) => p.match(/[^]{1,28}/g) ?? [p]);
    return parts.length < 2 ? [word] : parts.map((string) => ({ string, hyphen: null }));
  }) as unknown as (word: string) => string[]);
}
