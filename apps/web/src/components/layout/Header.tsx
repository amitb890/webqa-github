// Site header: logo, Features and Tools menus (open on hover and keyboard focus, no JavaScript), page links,
// Login / Sign up, and a mobile menu (a native <details>).
import Link from 'next/link';
import { allTools } from '@webqa/config';
import Img from '@/components/ui/Img';
import NavLink from './NavLink';
import { features, featureIcons, menuTools, LOGIN_URL, SIGNUP_URL } from '@/lib/site';
import './header.css';

const toolIcon = Object.fromEntries(allTools.map((t) => [`/tools/${t.slug}`, t.icon]));

function FeatureIcon({ href, small }: { href: string; small?: boolean }) {
  return (
    <span className={`feature-icon${small ? ' is-sm' : ' mt-0.5'}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={featureIcons[href]} /></svg>
    </span>
  );
}

export default function Header() {
  return (
    <header className="site-header sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur">
      <div className="container-x flex h-16 items-center gap-6">
        <Link href="/" className="shrink-0" aria-label="WebQA home">
          <Img src="webQA_logo.png" alt="WebQA" width={123} height={24} eager />
        </Link>

        <nav className="hidden flex-1 items-center gap-1 lg:flex" aria-label="Main">
          <div className="group relative">
            <NavLink href="/features" match="prefix" aria-haspopup="true">Features <span className="nav-caret" aria-hidden="true" /></NavLink>
            <div className="nav-menu w-[34rem] grid-cols-2">
              {features.map((f) => (
                <Link key={f.href} href={f.href} className="flex items-start gap-3.5 rounded-xl p-3 hover:bg-brand-50">
                  <FeatureIcon href={f.href} />
                  <span>
                    <span className="block font-medium text-ink">{f.label}</span>
                    <span className="block text-sm leading-snug text-muted">{f.text}</span>
                  </span>
                </Link>
              ))}
              <Link href="/features" className="link-arrow col-span-2 px-3 pb-1 pt-2 text-sm">All features</Link>
            </div>
          </div>
          <div className="group relative">
            <Link href="/tools" className="nav-link" aria-haspopup="true">Tools <span className="nav-caret" aria-hidden="true" /></Link>
            <div className="nav-menu w-[26rem] grid-cols-2">
              {menuTools.map((t) => (
                <Link key={t.href} href={t.href} className="flex items-center gap-3.5 rounded-lg px-3 py-2 text-ink hover:bg-brand-50">
                  {toolIcon[t.href] && <Img src={`tools/${toolIcon[t.href]}`} alt="" width={24} height={24} eager className="tool-icon" />}
                  {t.label}
                </Link>
              ))}
              <Link href="/tools" className="link-arrow col-span-2 px-3 pb-1 pt-2 text-sm">All tools</Link>
            </div>
          </div>
          <NavLink href="/about">About</NavLink>
          <NavLink href="/articles" match="section">Articles</NavLink>
          <NavLink href="/support" match="section">Support</NavLink>
        </nav>

        <div className="ml-auto hidden items-center gap-2 lg:flex">
          <a href={LOGIN_URL} className="nav-link">Login</a>
          <a href={SIGNUP_URL} className="btn btn-primary btn-sm">Sign up free</a>
        </div>

        <details className="mobile-nav ml-auto lg:hidden">
          <summary className="flex h-11 w-11 items-center justify-center rounded-lg text-ink hover:bg-brand-50" aria-label="Menu">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </summary>
          <nav className="absolute inset-x-0 top-16 max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-line bg-white px-5 pb-6 pt-2 shadow-card" aria-label="Mobile">
            <p className="mobile-label">Features</p>
            {features.map((f) => (
              <Link key={f.href} href={f.href} className="mobile-link has-icon"><FeatureIcon href={f.href} small />{f.label}</Link>
            ))}
            <Link href="/features" className="mobile-link">All features</Link>
            <p className="mobile-label">Tools</p>
            {menuTools.map((t) => (
              <Link key={t.href} href={t.href} className="mobile-link has-icon">
                {toolIcon[t.href] && <Img src={`tools/${toolIcon[t.href]}`} alt="" width={24} height={24} eager className="tool-icon is-sm" />}
                {t.label}
              </Link>
            ))}
            <Link href="/tools" className="mobile-link">All tools</Link>
            <p className="mobile-label">Company</p>
            <Link href="/about" className="mobile-link">About</Link>
            <Link href="/articles" className="mobile-link">Articles</Link>
            <Link href="/support" className="mobile-link">Support</Link>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <a href={LOGIN_URL} className="btn btn-outline">Login</a>
              <a href={SIGNUP_URL} className="btn btn-primary">Sign up free</a>
            </div>
          </nav>
        </details>
      </div>
    </header>
  );
}
