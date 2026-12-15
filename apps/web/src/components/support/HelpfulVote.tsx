'use client';
// "How helpful is this article?" TODO backend: store the vote. For now it only says thanks.
import { useState } from 'react';

const votes = [
  { v: 'no', label: 'Not helpful', d: 'M8 16.5c1-1.3 2.4-2 4-2s3 .7 4 2' },
  { v: 'ok', label: 'Satisfactory', d: 'M8.5 15.5h7' },
  { v: 'yes', label: 'Very helpful', d: 'M8 14c1 1.5 2.4 2.3 4 2.3s3-.8 4-2.3' },
];

export default function HelpfulVote() {
  const [vote, setVote] = useState<string | null>(null);
  return (
    <div className="sp-helpful">
      <p>How helpful is this article?</p>
      <div className="sp-votes">
        {votes.map((x) => (
          <button key={x.v} type="button" aria-pressed={vote === x.v} onClick={() => setVote(x.v)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5" /><path d="M9 9.5h.01M15 9.5h.01" strokeWidth="2.2" /><path d={x.d} /></svg>
            {x.label}
          </button>
        ))}
      </div>
      <p className="sp-thanks" hidden={!vote}>Thanks for your feedback.</p>
    </div>
  );
}
