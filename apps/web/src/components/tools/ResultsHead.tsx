'use client';
// Heading above a tool run's results table: "Test Results" and, when the run was saved, a line with Copy link
// (the address of the saved result, /tools/<slug>/archive/<id>). Version 1 had "Saved to the test archive. Copy link";
// the archive list is for admins only now, so the wording is about the link itself.
import { useState } from 'react';

export default function ResultsHead({ saved }: { saved: string | null }) {
  const [copied, setCopied] = useState(false);
  const link = saved ? new URL(saved, window.location.origin).href : '';

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // Older browsers: copy from a hidden field
      const field = document.createElement('textarea');
      field.value = link;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      document.execCommand('copy');
      field.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="tool-results-head">
      <h2 className="h-sub">Test Results</h2>
      {saved && (
        <p>
          Your results are saved.{' '}
          <button type="button" className="tool-copy-link" onClick={copy}>{copied ? 'Link copied' : 'Copy link'}</button>
          {' '}to share them or come back to them later.
          <span className="sr-only" role="status">{copied ? 'Link copied' : ''}</span>
        </p>
      )}
    </div>
  );
}
