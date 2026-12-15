'use client';
// Tabs around server-rendered markup: buttons with data-tab="x" and panels with data-panel="x" anywhere inside.
// The page renders the first tab selected and the other panels `hidden`, so the HTML already looks right
// (and every panel's text is in it for search engines). This adds clicking and the arrow keys.
import { useEffect, useRef } from 'react';

type Props = { className?: string; children: React.ReactNode } & React.HTMLAttributes<HTMLDivElement>;

export default function Tabs({ className, children, ...rest }: Props) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current!;
    const tabs = [...el.querySelectorAll<HTMLElement>('[data-tab]')];
    const panels = [...el.querySelectorAll<HTMLElement>('[data-panel]')];
    const show = (name: string, focus = false) => {
      tabs.forEach((t) => {
        const on = t.dataset.tab === name;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        if (on && focus) t.focus();
      });
      panels.forEach((p) => { p.hidden = p.dataset.panel !== name; });
    };
    const cleanups = tabs.map((t, i) => {
      const click = () => show(t.dataset.tab!);
      const key = (e: KeyboardEvent) => {
        const step = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key];
        if (!step) return;
        e.preventDefault();
        show(tabs[(i + step + tabs.length) % tabs.length].dataset.tab!, true);
      };
      t.addEventListener('click', click);
      t.addEventListener('keydown', key);
      return () => { t.removeEventListener('click', click); t.removeEventListener('keydown', key); };
    });
    return () => cleanups.forEach((c) => c());
  }, []);
  return <div ref={root} data-tabs className={['tabs-ready', className].filter(Boolean).join(' ')} {...rest}>{children}</div>;
}
