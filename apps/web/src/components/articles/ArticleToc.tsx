'use client';
// The contents list beside an article: marks the section being read.
import { useEffect, useRef } from 'react';

export default function ArticleToc({ sections }: { sections: { id: string; title: string }[] }) {
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const links = [...(nav.current?.querySelectorAll('a') ?? [])];
    const heads = links.map((a) => document.getElementById(a.hash.slice(1))).filter((h): h is HTMLElement => !!h);
    const mark = () => {
      let current = heads[0];
      for (const h of heads) if (h.getBoundingClientRect().top < 140) current = h;
      links.forEach((a) => a.setAttribute('aria-current', String(a.hash === `#${current?.id}`)));
    };
    addEventListener('scroll', mark, { passive: true });
    mark();
    return () => removeEventListener('scroll', mark);
  }, [sections]);
  return (
    <nav className="art-toc" aria-label="In this article" ref={nav}>
      <p>In this article</p>
      {sections.map((s) => <a key={s.id} href={`#${s.id}`}>{s.title}</a>)}
    </nav>
  );
}
