'use client';
// Google search preview for Meta Title and Meta Description: site icon and name, breadcrumb address, title,
// description. Drawn at Google's own size (720 px wide) and scaled to the column, so the title is cut exactly
// where Google cuts it. Styled after Google's results page in styles/google-snippet.css; update both if
// Google changes its design. "Hide" is remembered in this browser.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { STORAGE } from '@/lib/site';
import '@/styles/google-snippet.css';

type Props = { title: string | null; description: string | null; siteName?: string; favicon?: string; pageUrl: string };

/** Google shows the address as "https://www.example.com › news › articles". */
function breadcrumb(href: string) {
  const url = new URL(href);
  const parts = url.pathname.split('/').filter(Boolean).map((p) => { try { return decodeURIComponent(p); } catch { return p; } });
  return [url.origin, ...parts.slice(0, 3)].join(' › ') + (parts.length > 3 ? ' › …' : '');
}

export default function GoogleSnippet({ title, description, siteName, favicon, pageUrl }: Props) {
  const [hidden, setHidden] = useState(false);
  const [favMissing, setFavMissing] = useState(!favicon);
  const frame = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);

  useEffect(() => { try { setHidden(localStorage.getItem(STORAGE.hideGooglePreview) === '1'); } catch { /* ignore */ } }, []);

  useLayoutEffect(() => {
    const f = frame.current, p = page.current;
    if (!f || !p) return;
    const fit = () => {
      if (!f.clientWidth) return; // row closed: done when it opens (the observer fires again)
      const scale = Math.min(1, f.clientWidth / 720);
      p.style.setProperty('--gs-scale', String(scale));
      f.style.height = `${p.offsetHeight * scale}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(f);
    return () => ro.disconnect();
  }, [hidden]);

  if (!title && !description) return null;
  let url: URL;
  try { url = new URL(pageUrl); } catch { return null; }
  const toggle = () => {
    setHidden((h) => {
      try { localStorage.setItem(STORAGE.hideGooglePreview, h ? '0' : '1'); } catch { /* ignore */ }
      return !h;
    });
  };

  return (
    <section className={`gs${hidden ? ' is-hidden' : ''}`}>
      <div className="gs-head">
        <p className="gs-label">This is how the page will appear in Google search.</p>
        <button type="button" className="gs-toggle" aria-expanded={!hidden} onClick={toggle}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A9.6 9.6 0 0 1 12 5c5 0 9 4.5 10 7-.4.9-1.1 2-2 3M6.6 6.6C4.4 8 2.8 10.1 2 12c1 2.5 5 7 10 7 1.8 0 3.4-.6 4.8-1.4" /></svg>
          <span>{hidden ? 'Show Google preview' : 'Hide'}</span>
        </button>
      </div>
      <div className="gs-frame" ref={frame}>
        <div className="gs-page" ref={page}>
          <div className="gs-bar" aria-hidden="true">
            <span className="gs-logo"><b>G</b><b>o</b><b>o</b><b>g</b><b>l</b><b>e</b></span>
            <span className="gs-box">
              <svg className="gs-mic" viewBox="0 0 24 24"><path fill="#4285f4" d="M12 15c1.66 0 3-1.31 3-2.97V5.97C15 4.31 13.66 3 12 3S9 4.31 9 5.97v6.06C9 13.69 10.34 15 12 15z" /><path fill="#34a853" d="M11 18.08h2V21h-2z" /><path fill="#fbbc04" d="M7.05 16.87c-1.27-1.33-2.05-2.83-2.05-4.87h2c0 1.45.56 2.42 1.47 3.38z" /><path fill="#ea4335" d="M12 16.93c-1.59 0-2.93-.45-3.95-1.55l-1.41 1.42C8.04 18.29 9.86 19 12 19c3.87 0 7-3.13 7-7h-2c0 2.76-2.24 4.93-5 4.93z" /></svg>
              <svg className="gs-lens" viewBox="0 0 24 24"><path fill="#4285f4" d="M12 15.6a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2z" /><path fill="#ea4335" d="M15.8 5.5H18c.83 0 1.5.67 1.5 1.5v2.2h2V7c0-1.93-1.57-3.5-3.5-3.5h-2.2z" /><path fill="#34a853" d="M8.2 18.5H6c-.83 0-1.5-.67-1.5-1.5v-2.2h-2V17c0 1.93 1.57 3.5 3.5 3.5h2.2z" /><path fill="#fbbc04" d="M4.5 9.2V7c0-.83.67-1.5 1.5-1.5h2.2v-2H6C4.07 3.5 2.5 5.07 2.5 7v2.2z" /><circle cx="18" cy="18" r="2" fill="#4285f4" /></svg>
            </span>
          </div>
          <div className="gs-result">
            <div className="gs-site">
              <span className={`gs-fav${favMissing ? ' is-missing' : ''}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- another site's icon, shown as it is */}
                {favicon && <img alt="" width={18} height={18} loading="lazy" referrerPolicy="no-referrer" src={favicon} onError={() => setFavMissing(true)} />}
              </span>
              <span className="gs-site-text">
                <span className="gs-name">{siteName || url.hostname.replace(/^www\./, '')}</span>
                <span className="gs-url"><span>{breadcrumb(url.href)}</span><span className="gs-dots" aria-hidden="true"><i /><i /><i /></span></span>
              </span>
            </div>
            {/* No meta title: Google shows something else; the address stands in. */}
            <a className="gs-title" target="_blank" rel="nofollow ugc noopener" href={url.href}>{title || url.hostname}</a>
            <p className={`gs-desc${description ? '' : ' is-empty'}`}>{description || 'No meta description: Google will choose text from the page.'}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
