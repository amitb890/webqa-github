// The articles under the tool pages: src/content/tools/<slug>.json ("html" is the article, "sections" the contents
// list, "faqs" the questions). Tools with a hand-written page (app/(site)/tools/<slug>/page.tsx) are left out.
import 'server-only';
import fs from 'node:fs';
import path from 'node:path';

export type ToolArticleFile = {
  slug: string;
  title: string;
  description: string;
  ogImage?: string | null;
  faqTitle?: string;
  sections: { id: string; title: string }[];
  faqs: { q: string; a: string }[];
  html: string;
};

export const HAND_WRITTEN = ['meta-title', 'mobile-friendliness'];
const DIR = path.join(process.cwd(), 'src/content/tools');

export function toolArticleSlugs(): string[] {
  return fs.readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).filter((s) => !HAND_WRITTEN.includes(s));
}
export function toolArticle(slug: string): ToolArticleFile | undefined {
  if (!/^[a-z0-9-]+$/.test(slug) || HAND_WRITTEN.includes(slug)) return undefined;
  const file = path.join(DIR, `${slug}.json`);
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as ToolArticleFile) : undefined;
}
