// robots.txt for URL discovery: Sitemap lines, Allow / Disallow and Crawl-delay. Spec: ./README.md, step 2.
// Matching follows Google's rules: the group for our name if there is one, else "*"; the longest matching rule
// wins, Allow wins a tie; "*" matches anything and "$" ends the pattern.

export type Rule = { allow: boolean; pattern: string; re: RegExp };
export type Robots = { rules: Rule[]; sitemaps: string[]; crawlDelay: number | null };

export const NO_RULES: Robots = { rules: [], sitemaps: [], crawlDelay: null };

function toRegExp(pattern: string): RegExp {
  const anchored = pattern.endsWith('$');
  const body = (anchored ? pattern.slice(0, -1) : pattern)
    .split('*')
    .map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp('^' + body + (anchored ? '$' : ''));
}

/** Parses robots.txt. `agent` is our product name as it would appear in a User-agent line. */
export function parseRobots(text: string, agent = 'webqa'): Robots {
  const sitemaps: string[] = [];
  type Group = { agents: string[]; rules: Rule[]; delay: number | null };
  const groups: Group[] = [];
  let current: Group | null = null;
  let lastWasAgent = false;

  for (const raw of text.replace(/^﻿/, '').split(/\r\n|\r|\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (key === 'sitemap') { if (value) sitemaps.push(value); continue; }
    if (key === 'user-agent') {
      if (!lastWasAgent || !current) { current = { agents: [], rules: [], delay: null }; groups.push(current); }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (!current) continue;
    if ((key === 'allow' || key === 'disallow') && value) {
      current.rules.push({ allow: key === 'allow', pattern: value, re: toRegExp(value) });
    } else if (key === 'crawl-delay') {
      const n = Number(value);
      if (Number.isFinite(n) && n > 0) current.delay = n;
    }
  }

  const name = agent.toLowerCase();
  let chosen = groups.filter((g) => g.agents.some((a) => a === name));
  if (!chosen.length) chosen = groups.filter((g) => g.agents.includes('*'));
  const delays = chosen.map((g) => g.delay).filter((d): d is number => d !== null);
  return { rules: chosen.flatMap((g) => g.rules), sitemaps, crawlDelay: delays.length ? Math.max(...delays) : null };
}

/** Is this URL allowed? Matched on path + query. /robots.txt itself is always allowed. */
export function isAllowed(robots: Robots, url: URL): boolean {
  if (!robots.rules.length) return true;
  const path = url.pathname + url.search;
  if (url.pathname === '/robots.txt') return true;
  let best: Rule | null = null;
  for (const r of robots.rules) {
    if (!r.re.test(path)) continue;
    if (!best || r.pattern.length > best.pattern.length || (r.pattern.length === best.pattern.length && r.allow && !best.allow)) best = r;
  }
  return !best || best.allow;
}
