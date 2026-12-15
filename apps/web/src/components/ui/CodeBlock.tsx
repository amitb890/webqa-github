// A dark code sample with a copy button (the button is handled by CopyButtons, on the tool pages).
export default function CodeBlock({ code }: { code: string }) {
  return (
    <div className="code-block">
      <pre><code>{code}</code></pre>
      <button type="button" aria-label="Copy code" data-copy>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></svg>
        <span data-copy-label>Copy</span>
      </button>
    </div>
  );
}
