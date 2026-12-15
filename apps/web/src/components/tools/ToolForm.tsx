'use client';
// The tool itself on /tools/<slug>: up to 100 URLs (one per line, with line numbers), "Add Test Criteria" (the same
// rules as the homepage Test Settings panel) and Test Now. Shipped checks run through POST /api/tools/:check and
// show the results table; the other tools only check the form for now.
import { useRef, useState } from 'react';
import Link from 'next/link';
import { defaultValues, type SettingTest, type TestSettingValues } from '@webqa/config';
import type { FixDoc } from '@webqa/checks/advice-types';
import { LIMITS, MESSAGES, parseUrlList } from '@webqa/validation';
import SettingRows from '@/components/settings/SettingRows';
import FixDialog from '@/components/report/FixDialog';
import { api } from '@/lib/client/api';
import { TABLES } from './tables';
import { renderResults, TableScripts, type ToolAnswer } from './results';
import '@/styles/test-settings.css';

/** The results box under the tool card; ToolLayout renders it. */
export const RESULTS_ID = 'tool-results';

type Props = { criteria: SettingTest | null; check?: string };

export default function ToolForm({ criteria, check }: Props) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [note, setNote] = useState(false);
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<TestSettingValues>(() => (criteria ? defaultValues(criteria) : {}));
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [running, setRunning] = useState('');
  const [fix, setFix] = useState<FixDoc | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const nums = useRef<HTMLDivElement>(null);
  const table = check ? TABLES[check] : undefined;

  const lineCount = text.split('\n').length;
  const follow = () => { if (nums.current && area.current) nums.current.style.transform = `translateY(${-area.current.scrollTop}px)`; };

  function onInput(value: string) {
    setText(value);
    setNote(false);
    // Warn as soon as the list goes over the limit, and clear the message once it is back under.
    const count = value.split('\n').filter((l) => l.trim()).length;
    if (count > LIMITS.toolUrls) setError(MESSAGES.tooManyUrls);
    else if (value.trim() || error === MESSAGES.tooManyUrls) setError('');
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setNote(false);
    const { urls, error: problem } = parseUrlList(text);
    if (problem) { setError(problem); area.current?.focus(); return; }
    setError('');
    if (!check || !table) { setNote(true); return; }
    if (running) return;

    const list = [...new Set(urls)]; // the same URL twice is tested once
    setSaved(null);
    setRunning(list.length === 1 ? 'Testing 1 URL. This usually takes a few seconds.' : `Testing ${list.length} URLs. This can take a minute or two for long lists.`);
    const res = await api<ToolAnswer>(`/api/tools/${check}`, { method: 'POST', body: { urls: list, settings: values }, timeoutMs: 10 * 60_000 });
    setRunning('');
    if (!res.ok) { setError(res.status === 429 || res.status === 400 ? res.error : MESSAGES.offline); return; }

    const box = document.getElementById(RESULTS_ID); // under the tool card (ToolLayout)
    if (!box || !renderResults(box, check, res.data, setFix)) { setError(MESSAGES.offline); return; }
    setSaved(res.data.archive ?? null);
    box.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  return (
    <>
      <form className="mt-7" noValidate onSubmit={submit}>
        <label className="sr-only" htmlFor="tool-urls">URLs to test</label>
        <div className="tool-box">
          <div className="tool-lines" aria-hidden="true"><div ref={nums}>{Array.from({ length: lineCount }, (_, i) => i + 1).join('\n')}</div></div>
          <textarea ref={area} id="tool-urls" name="urls" rows={6} wrap="off" spellCheck={false} autoCapitalize="off" autoComplete="off"
            placeholder={`Enter up to ${LIMITS.toolUrls} URLs, one URL per line`} aria-describedby="tool-urls-error" aria-invalid={error ? true : undefined}
            className="tool-urls" value={text} onChange={(e) => { onInput(e.target.value); follow(); }} onScroll={follow} />
        </div>
        <p id="tool-urls-error" className="form-error" role="alert" hidden={!error}>{error}</p>
        <p className="tool-note" role="status" hidden={!note}>The test tool is not connected yet. It will run once the new backend is in place.</p>
        <p className="tool-running" role="status" hidden={!running}>{running}</p>
        {saved && <p className="tool-saved" role="status">Saved to <Link href="/test-archive">Previous Tests</Link>. <Link href={saved}>Link to this result</Link></p>}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          {criteria ? (
            <button type="button" className="ts-toggle !px-0" aria-expanded={open} aria-controls="tool-criteria" onClick={() => setOpen(!open)}>
              Add Test Criteria
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
            </button>
          ) : <span />}
          <button type="submit" className="btn btn-primary min-w-36" disabled={!!running}>{running ? 'Testing…' : 'Test Now'}</button>
        </div>

        {criteria && (
          <div className="ts-pane mt-4" id="tool-criteria" hidden={!open} data-device={criteria.devices ? device : undefined}>
            {criteria.devices && (
              <div className="ts-devices mb-3 justify-end" role="group" aria-label="Device">
                {(['desktop', 'mobile'] as const).map((d) => (
                  <button key={d} type="button" aria-pressed={device === d} onClick={() => setDevice(d)}>{d === 'desktop' ? 'Desktop' : 'Mobile'}</button>
                ))}
              </div>
            )}
            <div className="ts-box-area">
              <SettingRows test={criteria} values={values} onChange={setValues} idPrefix="tool" />
            </div>
          </div>
        )}
      </form>

      {/* Only used after Test Now, so the table loads late. */}
      {table && <TableScripts />}
      {fix && <FixDialog doc={fix} onClose={() => setFix(null)} />}
    </>
  );
}
