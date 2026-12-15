'use client';
// Category bar under the title on every article page, with a search box. `current` is 'home' on /articles, or
// the category's slug. The search filters the small index of articles passed in (no server call).
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { ArticleIndexEntry, Category } from '@/lib/articles';

export default function ArticlesNav({ current, categories, index }: { current?: string; categories: Category[]; index: ArticleIndexEntry[] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const bar = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);

  // On small screens the bar scrolls sideways: bring the current category into view.
  useEffect(() => {
    const cur = bar.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (cur && bar.current) bar.current.scrollLeft = cur.offsetLeft - (bar.current.clientWidth - cur.offsetWidth) / 2;
  }, [current]);
  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); toggle.current?.focus(); } };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [open]);

  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = words.length ? index.filter((a) => words.every((w) => `${a.t} ${a.c} ${a.g} ${a.e}`.toLowerCase().includes(w))).slice(0, 8) : [];

  return (
    <>
      <nav className="art-nav" aria-label="Article categories">
        <div className="container-x art-nav-inner" ref={bar}>
          <Link href="/articles" className="is-icon" aria-label="All articles" aria-current={current === 'home' ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3.2 3 10.4V20a1 1 0 0 0 1 1h5.5v-6h5v6H20a1 1 0 0 0 1-1v-9.6z" /></svg>
          </Link>
          {categories.map((c) => (
            <Link key={c.slug} href={`/articles/${c.slug}`} aria-current={current === c.slug ? 'page' : undefined}>{c.name}</Link>
          ))}
          <button ref={toggle} type="button" className="is-icon" aria-label="Search articles" aria-expanded={open} aria-controls="art-search" onClick={() => setOpen(!open)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          </button>
        </div>
      </nav>
      <div className="art-search" id="art-search" hidden={!open}>
        <div className="container-x">
          <div className="art-search-box" role="search">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <label className="sr-only" htmlFor="art-q">Search articles</label>
            <input ref={input} id="art-q" type="search" placeholder="Search articles" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="art-results" aria-live="polite">
            {words.length > 0 && !hits.length && <p>No articles found.</p>}
            {hits.map((a) => <Link key={a.u} href={a.u}>{a.t}<small>{a.c}</small></Link>)}
          </div>
        </div>
      </div>
    </>
  );
}
