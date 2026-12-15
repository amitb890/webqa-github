import 'server-only';
// SAMPLE DATA for the admin section (/admin). Nothing here is real: domains and email addresses
// are made up. Replace these exports with database queries once the version 2 backend exists.
// No customer data from version 1 may be copied into this file.
// articles.json holds the 11 articles on https://webqa.co/articles/ (title, address, tags, excerpt;
// dates are made up) plus one sample draft. Article bodies are not imported yet.
import { toolGroups } from '@webqa/config';
import articles from '@/content/admin/articles.json';

// Small seeded random generator, so the sample rows are the same on every build.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
const pick = <T,>(r: () => number, list: T[]) => list[Math.floor(r() * list.length)];

const TODAY = new Date('2026-11-14T18:00:00Z');
const pad = (n: number) => String(n).padStart(2, '0');
export const isoDate = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const isoDateTime = (d: Date) => `${isoDate(d)} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;

const domains = [
  'https://www.northwind-dental.com', 'https://brightpath-studio.io', 'http://harbourcafe.net',
  'https://www.greenleaf-gardens.co.uk', 'https://acme-logistics.com', 'https://pixelorchard.app',
  'https://www.blueriver-legal.com', 'https://sunrise-yoga.de', 'https://www.meridian-hotels.com',
  'https://quickcart-shop.netlify.app', 'https://www.lumen-optics.fr', 'https://tidewater-surf.com.au',
];
const paths = ['/', '/about', '/services', '/blog/seo-basics', '/contact', '/pricing', '/products/blue-chair', '/blog/2026/10/launch'];

export const toolNames = toolGroups.flatMap((g) => g.tools.map((t) => t.name));

export type User = {
  id: number;
  email: string;
  signup: string;
  plan: string;
  projects: number;
  tests: number;
  lastLogin: string;
  status: 'active' | 'deleted' | 'unverified';
};

export type TestRow = {
  id: number;
  date: string; // YYYY-MM-DD HH:MM (UTC)
  day: string; // YYYY-MM-DD
  urls: string[];
  type: 'Bulk Tool' | 'Webpage Analysis' | 'Web App Audit';
  origin: 'Website' | 'Web app';
  source: string;
  result: 'success' | 'failed';
  cached: string | null;
  errorLog: string | null;
  user: string | null;
};

const errors = [
  'Timeout after 30 s while loading the page (net::ERR_TIMED_OUT).',
  'HTTP 403 Forbidden: the site blocked the Webqa crawler.',
  'DNS lookup failed: the domain does not resolve.',
  'SSL certificate error: the certificate has expired.',
];

export const users: User[] = (() => {
  const r = rng(7);
  const first = ['alex', 'sam', 'jordan', 'maria', 'li', 'omar', 'priya', 'noah', 'emma', 'yuki', 'lucas', 'fatima', 'ravi', 'chloe', 'mateo'];
  const hosts = ['example.com', 'example.org', 'example.net', 'mail.example.com', 'studio.example'];
  const plans = ['Free', 'Free', 'Free', 'Pro', 'Agency'];
  return Array.from({ length: 64 }, (_, i) => {
    const d = new Date(TODAY.getTime() - Math.floor(i * 2.6 * 86400000 + r() * 86400000));
    const name = `${pick(r, first)}${i % 3 === 0 ? '.' + pick(r, first) : ''}${i % 4 === 1 ? Math.floor(r() * 90 + 10) : ''}`;
    return {
      id: i + 1,
      email: `${name}@${pick(r, hosts)}`,
      signup: isoDate(d),
      plan: pick(r, plans),
      projects: Math.floor(r() * 6),
      tests: Math.floor(r() * 140),
      lastLogin: isoDate(new Date(d.getTime() + Math.floor(r() * (TODAY.getTime() - d.getTime())))),
      status: i === 13 || i === 41 ? 'deleted' : i === 27 ? 'unverified' : 'active',
    };
  });
})();

export const tests: TestRow[] = (() => {
  const r = rng(42);
  const rows: TestRow[] = [];
  let t = TODAY.getTime();
  for (let i = 0; i < 186; i++) {
    t -= Math.floor(r() * 4 * 3600000 + 600000);
    const d = new Date(t);
    const kind = r();
    const base = pick(r, domains);
    let type: TestRow['type'];
    let source: string;
    let origin: TestRow['origin'];
    let urls: string[];
    if (kind < 0.5) {
      type = 'Bulk Tool';
      origin = 'Website';
      source = `Tools / ${pick(r, toolNames)}`;
      const n = r() < 0.35 ? Math.floor(r() * 6) + 2 : 1;
      urls = Array.from({ length: n }, (_, k) => base + (k === 0 ? '/' : paths[1 + ((k + i) % (paths.length - 1))]));
    } else if (kind < 0.8) {
      type = 'Webpage Analysis';
      origin = 'Website';
      source = 'Analysis page';
      urls = [base + pick(r, paths)];
    } else {
      type = 'Web App Audit';
      origin = 'Web app';
      source = `Project / ${pick(r, ['Full crawl', 'Re-run: Meta Title', 'Re-run: Images', 'Scheduled crawl'])}`;
      urls = [base + '/'];
    }
    const failed = r() < 0.14;
    const user = origin === 'Web app' || r() < 0.3 ? pick(r, users).email : null;
    rows.push({
      id: 10000 - i,
      date: isoDateTime(d),
      day: isoDate(d),
      urls,
      type,
      origin,
      source,
      result: failed ? 'failed' : 'success',
      cached: type === 'Bulk Tool' ? null : '#',
      errorLog: failed ? pick(r, errors) : null,
      user,
    });
  }
  return rows;
})();

export type Article = (typeof articles)[number];
export { articles };
export { slugify } from './slugify';
export const categories = [...new Set(articles.map((a) => a.category))].sort();

// Dashboard figures, worked out from the sample rows above.
const daysAgo = (n: number) => isoDate(new Date(TODAY.getTime() - n * 86400000));
export const today = isoDate(TODAY);
export const stats = {
  totalTests: tests.length,
  testsToday: tests.filter((t) => t.day === today).length,
  tests7: tests.filter((t) => t.day > daysAgo(7)).length,
  failed: tests.filter((t) => t.result === 'failed').length,
  totalUsers: users.filter((u) => u.status !== 'deleted').length,
  signups30: users.filter((u) => u.signup > daysAgo(30)).length,
  paidUsers: users.filter((u) => u.plan !== 'Free' && u.status === 'active').length,
  published: articles.filter((a) => a.status === 'published').length,
  drafts: articles.filter((a) => a.status === 'draft').length,
};
export const testsPerDay = Array.from({ length: 14 }, (_, i) => {
  const day = daysAgo(13 - i);
  const rows = tests.filter((t) => t.day === day);
  return { day, total: rows.length, failed: rows.filter((t) => t.result === 'failed').length };
});
