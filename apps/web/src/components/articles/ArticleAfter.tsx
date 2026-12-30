'use client';
// Under an article: share links, Copy link, and "Was this post helpful?".
// TODO backend: send the vote to the server. For now it only says thanks.
import { useState } from 'react';
import { linkedIn } from '../report/ShareBox';

const enc = encodeURIComponent;

export default function ArticleAfter({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const [vote, setVote] = useState<'yes' | 'no' | null>(null);
  const share = [
    { label: 'Share on X', href: `https://twitter.com/intent/tweet?url=${enc(url)}&text=${enc(title)}`, d: 'M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.2-8.3L1.8 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.3 4.7H5.5z' },
    { label: 'Share on LinkedIn', href: linkedIn(`${title} ${url}`), d: 'M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5M3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.2c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4z' },
    { label: 'Share on Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`, d: 'M14 8.5V6.8c0-.8.2-1.3 1.4-1.3H17V2.2c-.3 0-1.3-.2-2.5-.2-2.5 0-4.2 1.5-4.2 4.3v2.2H7.5V12h2.8v10H14V12h2.8l.4-3.5z' },
  ];
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch { /* clipboard blocked */ }
  }
  return (
    <div className="art-after mt-14">
      <div>
        <h2>Share this article</h2>
        <div className="art-share">
          {share.map((s) => (
            <a key={s.label} href={s.href} target="_blank" rel="noopener" aria-label={s.label}>
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={s.d} /></svg>
            </a>
          ))}
          <button type="button" aria-label="Copy link" onClick={copy}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></svg>
          </button>
        </div>
        <p className="art-thanks" hidden={!copied}>Link copied.</p>
      </div>
      <div>
        <h2>Was this post helpful?</h2>
        <div className="art-helpful">
          <button type="button" aria-pressed={vote === 'yes'} onClick={() => setVote('yes')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 10v11H3V10zM7 10l4-8a3 3 0 0 1 3 3v4h5.5a2 2 0 0 1 2 2.3l-1.4 8a2 2 0 0 1-2 1.7H7" /></svg>
            Yes
          </button>
          <button type="button" aria-pressed={vote === 'no'} onClick={() => setVote('no')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17 14V3h4v11zM17 14l-4 8a3 3 0 0 1-3-3v-4H4.5a2 2 0 0 1-2-2.3l1.4-8a2 2 0 0 1 2-1.7H17" /></svg>
            Not really
          </button>
        </div>
        <p className="art-thanks" hidden={!vote}>Thanks for letting us know.</p>
      </div>
    </div>
  );
}
