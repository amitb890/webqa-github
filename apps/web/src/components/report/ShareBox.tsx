'use client';
// Share test URL: the address of this report, a Copy button, and links that open WhatsApp, X, LinkedIn or an
// email with the address filled in. The WhatsApp, X and LinkedIn marks are the official logos (Simple Icons).
import { useEffect, useState } from 'react';

const TEXT = 'Webqa test report';
const enc = encodeURIComponent;
/**
 * LinkedIn's post composer with the text (and the link in it) filled in. Not /sharing/share-offsite/?url=: that one
 * gives LinkedIn only the address, LinkedIn then has to read the page itself, and when it cannot (a password-protected
 * test site, localhost, a slow page) it shows an empty window and nothing is shared.
 */
export const linkedIn = (text: string) => `https://www.linkedin.com/feed/?shareActive=true&text=${enc(text)}`;
const SHARES = [
  { id: 'whatsapp', label: 'Share on WhatsApp', color: '#25d366', logo: true, href: (u: string) => `https://wa.me/?text=${enc(`${TEXT}: ${u}`)}`,
    d: 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z' },
  { id: 'x', label: 'Share on X', color: '#000000', logo: true, href: (u: string) => `https://x.com/intent/post?text=${enc(TEXT)}&url=${enc(u)}`,
    d: 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z' },
  { id: 'linkedin', label: 'Share on LinkedIn', color: '#0a66c2', logo: true, href: (u: string) => linkedIn(`${TEXT}: ${u}`),
    d: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z' },
  { id: 'email', label: 'Share by email', color: '#1e5fc2', logo: false, href: (u: string) => `mailto:?subject=${enc(TEXT)}&body=${enc(u)}`,
    d: 'M3.5 6.5h17v11h-17zM3.5 7.5l8.5 6 8.5-6' },
];

export default function ShareBox({ url: initial }: { url: string }) {
  // Built for the public site on the server; the address the page is really on (e.g. localhost) after loading.
  const [url, setUrl] = useState(initial);
  const [label, setLabel] = useState('Copy');
  useEffect(() => { setUrl(location.origin + location.pathname); }, []);

  async function copy(field: HTMLInputElement | null) {
    try {
      await navigator.clipboard.writeText(url);
      setLabel('Copied');
    } catch {
      field?.select(); // clipboard blocked: leave the address selected for Ctrl/Cmd + C
      setLabel(/Mac|iPhone|iPad/.test(navigator.userAgent) ? 'Press ⌘C' : 'Press Ctrl+C');
    }
    setTimeout(() => setLabel('Copy'), 2000);
  }

  return (
    <div className="rp-share">
      <h2>Share test URL</h2>
      <div className="rp-share-row">
        <div className="rp-share-link">
          <input type="text" readOnly value={url} aria-label="Address of this test report" onFocus={(e) => e.currentTarget.select()} />
          <button type="button" className={label === 'Copied' ? 'is-done' : undefined}
            onClick={(e) => copy((e.currentTarget.previousElementSibling as HTMLInputElement) ?? null)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></svg>
            <span>{label}</span>
          </button>
        </div>
        <div className="rp-share-list">
          {SHARES.map((s) => (
            <a key={s.id} href={s.href(url)} target={s.id === 'email' ? undefined : '_blank'} rel="noopener" aria-label={s.label} data-tip={s.label} style={{ '--c': s.color } as React.CSSProperties}>
              {s.logo
                ? <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={s.d} /></svg>
                : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={s.d} /></svg>}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
