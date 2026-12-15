'use client';
// The "How to fix this" window. Its content is a small document tree made by the check's advice
// (packages/checks: FixDoc); this draws it with the classes in styles/casing-modal.css.
import { useEffect, useRef } from 'react';
import type { FixDoc, FixNode } from '@webqa/checks';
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
      <div className="cm-body">{doc.nodes.map((n, i) => <Node key={i} n={n} />)}</div>
    </dialog>
  );
}
