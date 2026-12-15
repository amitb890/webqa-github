/** A URL slug: lower case, accents removed, anything else becomes a single hyphen. "Café SEO!" → "cafe-seo". */
export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
