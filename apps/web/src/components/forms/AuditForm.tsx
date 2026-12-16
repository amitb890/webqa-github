'use client';
// "Test Now" form (homepage hero, footer, "Run another test" on a report).
// On submit the server checks the URL first (preflight: 404, server errors, not a web page, login, blocked...).
// If it cannot be tested, the server's message shows under the form and no test is created. If it can, the
// server saves the test (new six-digit id), starts it, and the loader page follows its progress.
import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MESSAGES } from '@webqa/validation';
import { api } from '@/lib/client/api';
import { chosenTests, currentSettings, rememberLast } from '@/lib/client/test-settings-store';

type Variant = 'hero' | 'compact';
type Props = {
  /** id of the text box (labels and error messages point at it). */
  inputId: string;
  placeholder?: string;
  variant?: Variant;
  /** Which form started the test (saved with it). */
  source: 'home' | 'footer' | 'report' | 'features' | 'other';
  className?: string;
};

type StartResponse = { testable: true; id: number } | { testable: false; message: string };

const FORM_CLASS: Record<Variant, string> = {
  hero: 'audit-form flex items-center gap-2 rounded-full border border-line bg-white p-2 shadow-card md:p-2.5 focus-within:border-brand-500',
  compact: 'audit-form flex items-center gap-2 rounded-full border border-line bg-page p-1.5 focus-within:border-brand-500',
};
const INPUT_CLASS: Record<Variant, string> = {
  hero: 'min-w-0 flex-1 bg-transparent px-4 text-ink md:px-7 md:text-[1.0625rem] outline-none placeholder:text-muted',
  compact: 'min-w-0 flex-1 bg-transparent px-3 text-[0.9375rem] text-ink outline-none placeholder:text-muted',
};

export default function AuditForm({ inputId, placeholder = 'Enter your website url..', variant = 'compact', source, className }: Props) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const errorId = `${inputId}-error`;
  const formId = useId();

  // Ticking a test again in Test Settings clears the "choose at least one test" message.
  useEffect(() => {
    const onChange = () => setError((e) => (e === MESSAGES.noTestChosen ? '' : e));
    document.addEventListener('webqa:settings-change', onChange);
    return () => document.removeEventListener('webqa:settings-change', onChange);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const url = input.current?.value.trim() ?? '';
    if (!url) { setError(MESSAGES.urlRequired); input.current?.focus(); return; }
    const settings = currentSettings();
    const tests = chosenTests(settings);
    if (!tests.length) { setError(MESSAGES.noTestChosen); return; }
    setError('');
    setBusy(true);
    rememberLast(settings);
    const res = await api<StartResponse>('/api/tests', { body: { url, tests, settings: settings.values, source } });
    if (!res.ok) {
      setBusy(false);
      setError(res.status === 0 || res.status >= 500 ? MESSAGES.offline : res.error);
      return;
    }
    if (!res.data.testable) {
      setBusy(false);
      setError(res.data.message);
      input.current?.focus();
      return;
    }
    // Agreed with Amit: only testable URLs get a test id and appear in Previous Tests.
    router.push(`/analysis-report?id=${res.data.id}`);
  }

  return (
    <div className={className}>
      <form id={formId} className={`${FORM_CLASS[variant]}${error ? ' has-error' : ''}`} noValidate aria-busy={busy} onSubmit={submit}>
        <label className="sr-only" htmlFor={inputId}>Website URL</label>
        <input
          ref={input}
          id={inputId}
          name="url"
          type="text"
          inputMode="url"
          autoComplete="url"
          placeholder={placeholder}
          aria-describedby={errorId}
          aria-invalid={error ? 'true' : 'false'}
          className={INPUT_CLASS[variant]}
          onInput={(e) => { if (e.currentTarget.value.trim() && error) setError(''); }}
        />
        <button className={variant === 'hero' ? 'btn btn-primary md:min-h-12 md:px-7 md:text-[1.0625rem]' : 'btn btn-primary btn-sm'} type="submit" disabled={busy}>
          {busy ? 'Checking…' : 'Test Now'}
        </button>
      </form>
      <p id={errorId} className={`form-error ${variant === 'hero' ? 'px-6 text-left' : 'px-4'}`} role="alert" hidden={!error}>{error}</p>
    </div>
  );
}
