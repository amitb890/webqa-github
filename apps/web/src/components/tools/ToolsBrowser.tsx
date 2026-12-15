'use client';
// /tools: group tabs, the address hash (/tools#security) and the search box. While searching, every group is
// open and only matching tools remain.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { ToolGroup } from '@webqa/config';
import Img from '@/components/ui/Img';
import './tools-index.css';

export default function ToolsBrowser({ groups }: { groups: ToolGroup[] }) {
  const [current, setCurrent] = useState(groups[0].id);
  const [q, setQ] = useState('');
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const query = q.trim().toLowerCase();
  const matches = (t: ToolGroup['tools'][number]) => !query || `${t.name} ${t.text}`.toLowerCase().includes(query);
  const found = groups.reduce((n, g) => n + g.tools.filter(matches).length, 0);

  useEffect(() => {
    const fromHash = () => {
      const id = location.hash.slice(1);
      if (groups.some((g) => g.id === id)) setCurrent(id);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [groups]);

  function choose(id: string) {
    setQ('');
    setCurrent(id);
    history.replaceState(null, '', `#${id}`);
  }

  return (
    <section className={`container-x pb-16 md:pb-24${query ? ' is-searching' : ''}`}>
      <div className="mb-3 flex justify-end">
        <label className="relative block w-full sm:w-64">
          <span className="sr-only">Search tools</span>
          <input type="search" placeholder="Search tools..." autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)}
            className="h-11 w-full rounded-lg border border-line bg-white pl-4 pr-10 text-[0.9375rem] text-ink outline-none placeholder:text-muted focus:border-brand-500" />
          <svg className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        </label>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[13.5rem_minmax(0,1fr)]">
        {/* Group tabs: a column on desktop, a row that wraps on smaller screens */}
        <div className="flex flex-wrap gap-2 lg:sticky lg:top-24 lg:flex-col" role="tablist" aria-label="Tool groups" aria-orientation="vertical">
          {groups.map((c, i) => (
            <button key={c.id} ref={(el) => { tabs.current[i] = el; }} type="button" role="tab" id={`tab-${c.id}`} aria-controls={c.id}
              aria-selected={!query && c.id === current} tabIndex={c.id === current ? 0 : -1} className="tool-tab" onClick={() => choose(c.id)}
              onKeyDown={(e) => {
                const step = ({ ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 } as Record<string, number>)[e.key];
                if (!step) return;
                e.preventDefault();
                const next = (i + step + groups.length) % groups.length;
                setCurrent(groups[next].id);
                tabs.current[next]?.focus();
              }}>
              {c.label}
              <span className="tool-tab-count">{c.tools.length}</span>
              <svg className="tool-tab-arrow" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
            </button>
          ))}
        </div>

        <div className="card min-w-0 p-6 md:p-10">
          {groups.map((c) => {
            const hits = c.tools.filter(matches);
            return (
              <section key={c.id} id={c.id} role="tabpanel" aria-labelledby={`tab-${c.id}`} className="tool-panel"
                hidden={query ? hits.length === 0 : c.id !== current}>
                <h2 className="h-sub">{c.label}</h2>
                <p className="mt-3 max-w-3xl">{c.intro}</p>
                <ul className="mt-8 grid gap-x-10 gap-y-2 md:grid-cols-2">
                  {c.tools.map((t) => (
                    <li key={t.slug} hidden={!matches(t)}>
                      <Link href={`/tools/${t.slug}`} className="tool-link">
                        <Img src={`tools/${t.icon}`} alt="" width={40} height={40} className="h-10 w-10 flex-none object-contain" />
                        <span>
                          <span className="tool-name">{t.name}</span>
                          <span className="tool-text">{t.text}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          <p className="py-10 text-center" hidden={!query || found > 0}>No tools match your search.</p>
        </div>
      </div>
    </section>
  );
}
