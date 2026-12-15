'use client';
// All tools, grouped. A closed list on phones, always open on desktop.
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import type { ToolGroup } from '@webqa/config';

export default function ToolMenu({ groups, slug, current }: { groups: ToolGroup[]; slug: string; current: string }) {
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 64rem)');
    const fit = () => { if (menu.current) menu.current.open = wide.matches; };
    fit();
    wide.addEventListener('change', fit);
    return () => wide.removeEventListener('change', fit);
  }, []);
  return (
    <details className="tm card" open ref={menu}>
      <summary className="tm-summary">All tools <span className="tm-plus" aria-hidden="true" /></summary>
      <nav aria-label="All tools">
        {groups.map((c) => (
          <details key={c.id} className="tm-group" name="tool-groups" open={c.id === current}>
            <summary>{c.label}<span className="tm-plus" aria-hidden="true" /></summary>
            <ul>
              {c.tools.map((t) => (
                <li key={t.slug}>
                  <Link href={`/tools/${t.slug}`} aria-current={t.slug === slug ? 'page' : undefined}>
                    {t.menu || t.name}
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </nav>
    </details>
  );
}
