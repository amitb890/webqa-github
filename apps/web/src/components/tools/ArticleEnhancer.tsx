'use client';
// Behaviour for the article under a tool: Copy buttons on code samples ([data-copy]) and highlighting the
// section being read in the contents list ([data-toc]). The article is static HTML, so this works on the DOM.
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function ArticleEnhancer() {
  const path = usePathname();
  useEffect(() => {
    const onClick = async (e: MouseEvent) => {
      const btn = (e.target as Element).closest<HTMLElement>('[data-copy]');
      if (!btn) return;
      const label = btn.querySelector('[data-copy-label]');
      const code = btn.parentElement?.querySelector('code')?.textContent ?? '';
      try { await navigator.clipboard.writeText(code); if (label) label.textContent = 'Copied'; } catch { if (label) label.textContent = 'Press Ctrl+C'; }
      setTimeout(() => { if (label) label.textContent = 'Copy'; }, 1800);
    };
    document.addEventListener('click', onClick);

    const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-toc] a')];
    let watch: IntersectionObserver | undefined;
    if (links.length && 'IntersectionObserver' in window) {
      const byId = new Map(links.map((a) => [a.getAttribute('href')!.slice(1), a]));
      const seen = new Set<string>();
      const paint = () => {
        const current = [...byId.keys()].find((id) => seen.has(id));
        links.forEach((a) => a.classList.toggle('is-current', a === (current && byId.get(current))));
      };
      watch = new IntersectionObserver((entries) => {
        entries.forEach((en) => { if (en.isIntersecting) seen.add(en.target.id); else seen.delete(en.target.id); });
        paint();
      }, { rootMargin: '-90px 0px -55% 0px' });
      byId.forEach((_, id) => { const el = document.getElementById(id); if (el) watch!.observe(el); });
    }
    return () => { document.removeEventListener('click', onClick); watch?.disconnect(); };
  }, [path]);
  return null;
}
