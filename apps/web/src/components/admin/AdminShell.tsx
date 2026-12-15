'use client';
// Shell for every signed-in admin page: red warning banner, sidebar (menu, theme switch), title bar, shared pop-up
// and toast. Each page draws its own title bar and content with <AdminPage> (title, breadcrumb, actions).
import { createContext, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Img from '@/components/ui/Img';
import { mountAdmin, mountAdminTables } from './admin-ui';

const NAV = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/tests', label: 'Tests' },
  { href: '/admin/users', label: 'Users' },
  { href: '/admin/articles', label: 'Articles' },
  { href: '/admin/support', label: 'Support' },
];

const MenuContext = createContext<{ open: boolean; toggle: () => void }>({ open: false, toggle: () => {} });

/** The menu button at the start of the title bar (phones and tablets). */
export function AdminMenuButton() {
  const { open, toggle } = useContext(MenuContext);
  return (
    <button type="button" className="admin-menu-btn" aria-controls="admin-side" aria-expanded={open} aria-label="Open menu" onClick={toggle}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
    </button>
  );
}

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const path = usePathname() ?? '/admin';
  const [menu, setMenu] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const isCurrent = (href: string) => (href === '/admin' ? path === '/admin' : path === href || path.startsWith(href + '/'));

  useEffect(() => setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'), []);
  useEffect(() => { setMenu(false); const stop = mountAdmin(); mountAdminTables(); return stop; }, [path]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(false); };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, []);

  function applyTheme(t: 'light' | 'dark') {
    if (t === 'dark') document.documentElement.dataset.theme = 'dark';
    else delete document.documentElement.dataset.theme;
    setTheme(t);
    try { localStorage.setItem('webqa-admin-theme', t); } catch { /* private mode */ }
  }

  return (
    <>
      <div className="admin-banner" role="note">You are logged in to Webqa admin, make changes with caution.</div>
      <div className="admin-shell">
        <aside className={`admin-side${menu ? ' is-open' : ''}`} id="admin-side" aria-label="Admin menu">
          <Link href="/admin" className="admin-brand">
            <Img src="webQA_logo.png" alt="WebQA" width={103} height={20} eager className="admin-logo" />
          </Link>
          <nav className="admin-nav">
            {NAV.map((n) => <Link key={n.href} href={n.href} aria-current={isCurrent(n.href) ? 'page' : undefined}>{n.label}</Link>)}
          </nav>
          <div className="admin-side-foot">
            <div className="admin-me">
              <span className="admin-avatar" aria-hidden="true">WA</span>
              <span className="font-medium text-ink">Webqa admin</span>
            </div>
            <nav className="admin-nav"><Link href="/admin/logged-out">Log out</Link></nav>
            <div className="theme-switch" role="group" aria-label="Theme">
              <button type="button" aria-pressed={theme === 'light'} onClick={() => applyTheme('light')}>Light</button>
              <button type="button" aria-pressed={theme === 'dark'} onClick={() => applyTheme('dark')}>Dark</button>
            </div>
          </div>
        </aside>
        <div className={`admin-scrim${menu ? ' is-open' : ''}`} onClick={() => setMenu(false)} />

        <div className="admin-main">
          <MenuContext value={{ open: menu, toggle: () => setMenu(!menu) }}>{children}</MenuContext>
          <footer className="admin-foot">Webqa admin · version 2 preview</footer>
        </div>
      </div>

      {/* Shared pop-up, filled by admin-ui.ts (URL lists, error logs). */}
      <dialog className="admin-dialog" id="admin-dialog" aria-labelledby="admin-dialog-title">
        <div className="admin-dialog-head">
          <h2 id="admin-dialog-title" />
          <button type="button" className="admin-dialog-close" data-dialog-close aria-label="Close">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
        <div className="admin-dialog-body" id="admin-dialog-body" />
        <div className="admin-dialog-foot"><button type="button" className="btn btn-light btn-sm" data-dialog-close>Close</button></div>
      </dialog>
      <div className="admin-toast" id="admin-toast" role="status" aria-live="polite" hidden />
    </>
  );
}
