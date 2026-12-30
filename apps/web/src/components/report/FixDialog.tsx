'use client';
// The "How to fix this" window. Its content is a small document tree made by the check's advice
// (packages/checks: FixDoc, written by each test's howToFix()); this draws it with the classes in styles/casing-modal.css.
// Used on the analysis report and on the tool pages.
import { useEffect, useRef, useState } from 'react';
import type { FixDoc, FixNode, FixVideo } from '@webqa/checks';
import '@/styles/casing-modal.css';

const strip = (w: string) => w.replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu, '');

/** The text with the given words marked (casing section). */
function Marked({ text, words }: { text: string; words: string[] }) {
  const set = new Set(words);
  return (
    <p className="cm-title">
      {text.split(' ').map((token, i) => {
        const core = strip(token);
        const sep = i ? ' ' : '';
        if (!core || !set.has(core)) return <span key={i}>{sep}{token}</span>;
        const at = token.indexOf(core);
        return <span key={i}>{sep}{token.slice(0, at)}<mark>{core}</mark>{token.slice(at + core.length)}</span>;
      })}
    </p>
  );
}

/** A ready-to-use text with a Copy button. */
function Copy({ text, note, code }: { text: string; note?: string; code?: boolean }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(text); } catch {
      const r = document.createRange(); const el = document.getElementById(id); if (!el) return;
      r.selectNodeContents(el); const sel = getSelection(); sel?.removeAllRanges(); sel?.addRange(r); document.execCommand('copy'); sel?.removeAllRanges();
    }
    setDone(true); window.setTimeout(() => setDone(false), 1600);
  }
  const id = `cm-copy-${Math.abs([...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7))}`;
  return (
    <div className={`cm-copy${code ? ' is-code' : ''}`}>
      <div className="cm-copy-box">
        {code ? <pre id={id}><code>{text}</code></pre> : <p id={id}>{text}</p>}
        <button type="button" className="cm-copy-btn" onClick={copy} aria-label={done ? 'Copied' : 'Copy to clipboard'}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={done ? 'm5 12.5 4.5 4.5L19 7.5' : 'M9 9h10v10H9zM5 15V5h10'} />
          </svg>
          <span className={done ? undefined : 'sr-only'} aria-live="polite">{done ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      {note && <p className="cm-help">{note}</p>}
    </div>
  );
}

const CHECK_ICON: Record<string, string> = { pass: 'm5 12.5 4.5 4.5L19 7.5', fail: 'M7 7l10 10M17 7 7 17', warn: 'M12 7v6M12 17h.01', 'not-checked': 'M7 12h10' };

/** The video at the end of the window. It never starts by itself, and only loads when it is scrolled near. */
function Video({ v, heading }: { v: FixVideo; heading?: string }) {
  return (
    <section className="cm-section">
      {heading && <h3>{heading}</h3>}
      <div className="cm-video-frame">
        <iframe src={`https://www.youtube-nocookie.com/embed/${v.youtubeId}?rel=0`} title={v.title} loading="lazy"
          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
      </div>
    </section>
  );
}

function Node({ n }: { n: FixNode }) {
  switch (n.t) {
    case 'p': return <p className={n.cls}>{n.text}</p>;
    case 'quote': return <p className={n.cls}><q>{n.text}</q></p>;
    case 'list': return <ul className={`cm-list${n.failed ? ' cm-failed' : ''}`}>{n.items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
    case 'code': return <pre className="cm-code"><code>{n.text}</code></pre>;
    case 'marked': return <Marked text={n.text} words={n.words} />;
    case 'section':
      return (
        <section className={['cm-section', n.cls].filter(Boolean).join(' ')}>
          <h3>{n.heading}</h3>
          {n.children.map((c, i) => <Node key={i} n={c} />)}
        </section>
      );
    case 'summary':
      return (
        <dl className="cm-summary">
          {n.items.map((it) => [
            <dt key={`t-${it.term}`}>{it.term}</dt>,
            <dd key={`d-${it.term}`}>{it.result ? <b className={it.result === 'pass' ? 'cm-pass' : 'cm-fail'}>{it.value}</b> : it.value}</dd>,
          ])}
        </dl>
      );
    case 'table':
      return (
        <table className="cm-table">
          <tbody>
            <tr><th>{n.head[0]}</th><th>{n.head[1]}</th></tr>
            {n.rows.map(([a, b], i) => <tr key={i}><td>{a}</td><td><b>{b}</b></td></tr>)}
          </tbody>
        </table>
      );
    case 'after': return <p className="cm-after"><span>{n.label}</span><q>{n.text}</q></p>;
    case 'chips': return <p className="cm-chips">{n.items.map((w, i) => <span key={i}>{w}</span>)}</p>;
    case 'link': return <a href={n.href} target="_blank" rel="noopener">{n.text}</a>;
    case 'copy': return <Copy text={n.text} note={n.note} code={n.code} />;
    case 'current': return <section className="cm-section"><h3>{n.label}</h3><p className="cm-current">{n.text}</p></section>;
    case 'checklist':
      return (
        <ul className="cm-checklist">
          {n.items.map((it, i) => (
            <li key={i} className={`is-${it.status === 'not-checked' ? 'skip' : it.status}`}>
              <span className="cm-check-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d={CHECK_ICON[it.status]} /></svg>
              </span>
              <span>{it.text}</span>
              <span className="sr-only">{{ pass: 'Passed', fail: 'Failed', warn: 'Warning', 'not-checked': 'Not checked' }[it.status]}</span>
            </li>
          ))}
        </ul>
      );
    case 'steps':
      return (
        <ol className="cm-steps">
          {n.items.map((st, i) => (
            <li key={i}>
              <span className="cm-step-n" aria-hidden="true">{i + 1}</span>
              <div className="cm-step-body">
                <h4>{st.heading}</h4>
                {st.children.map((c, j) => <Node key={j} n={c} />)}
              </div>
            </li>
          ))}
        </ol>
      );
  }
}

export default function FixDialog({ doc, onClose }: { doc: FixDoc; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    d.addEventListener('close', onClose);
    return () => d.removeEventListener('close', onClose);
  }, [onClose]);
  return (
    <dialog ref={ref} className="cm" aria-labelledby="cm-heading" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
      <div className="cm-head">
        <h2 id="cm-heading">{doc.heading}</h2>
        <button type="button" className="cm-close" aria-label="Close" onClick={() => ref.current?.close()}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
      <div className="cm-body">
        {doc.lead && <p className="cm-lead">{doc.lead}</p>}
        {doc.nodes.map((n, i) => <Node key={i} n={n} />)}
        {doc.video && <Video v={doc.video} heading={doc.videoHeading} />}
      </div>
    </dialog>
  );
}
