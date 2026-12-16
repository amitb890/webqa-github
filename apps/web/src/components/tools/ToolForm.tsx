'use client';
// The tool itself on /tools/<slug>: up to 100 URLs (one per line, with line numbers), "Add Test Criteria" (the same
// rules as the homepage Test Settings panel) and Test Now. Shipped checks run through POST /api/tools/:check and
// show the results table; the other tools only check the form for now.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { defaultValues, type SettingTest, type TestSettingValues } from '@webqa/config';
import type { FixDoc } from '@webqa/checks/advice-types';
import { LIMITS, MESSAGES, parseUrlList } from '@webqa/validation';
import SettingRows from '@/components/settings/SettingRows';
import FixDialog from '@/components/report/FixDialog';
import ResultsHead from './ResultsHead';
import ToolLoader, { type ToolUrlState } from '@/components/loader/ToolLoader';
import { TABLES } from './tables';
import { renderResults, TableScripts, type ToolAnswer } from './results';
import '@/styles/test-settings.css';

/** The results box under the tool card; ToolLayout renders it. */
export const RESULTS_ID = 'tool-results';
/** Where the loader shows while a run is going (between the tool card and the results); ToolLayout renders it. */
export const LOADER_ID = 'tool-loader';
/** The heading above the results table (Test Results, Copy link); ToolLayout renders it. */
export const RESULTS_HEAD_ID = 'tool-results-head';

type Event =
  | { type: 'start' | 'done'; url: string; index: number; total: number; status?: ToolUrlState['status'] }
  | { type: 'result'; answer: ToolAnswer }
  | { type: 'error'; error: string };

/** Runs the check with ?progress=1 and calls onEvent for each line of the answer (see app/api/tools/[check]/route.ts). */
async function runWithProgress(check: string, body: unknown, onEvent: (e: Event) => void): Promise<{ ok: true; answer: ToolAnswer } | { ok: false; status: number; error: string }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10 * 60_000);
  try {
    const res = await fetch(`/api/tools/${check}?progress=1`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal, cache: 'no-store' });
    if (!res.ok || !res.body) {
      const json = await res.json().catch(() => ({}));
      return { ok: false, status: res.status, error: typeof json?.error === 'string' ? json.error : res.statusText };
    }
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (value) buffer += value;
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      for (const line of lines) {
        if (!line.trim()) continue;
        const event = JSON.parse(line) as Event;
        if (event.type === 'result') return { ok: true, answer: event.answer };
        if (event.type === 'error') return { ok: false, status: 500, error: event.error };
        onEvent(event);
      }
      if (done) return { ok: false, status: 0, error: 'offline' };
    }
  } catch {
    return { ok: false, status: 0, error: 'offline' };
  } finally {
    clearTimeout(timer);
  }
}

type Props = { criteria: SettingTest | null; check?: string };

export default function ToolForm({ criteria, check }: Props) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [note, setNote] = useState(false);
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<TestSettingValues>(() => (criteria ? defaultValues(criteria) : {}));
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [running, setRunning] = useState('');
  // The loader: one entry per URL, and the answer once the server is done (shown when the bar reaches 100%)
  const [progress, setProgress] = useState<ToolUrlState[] | null>(null);
  const [answer, setAnswer] = useState<ToolAnswer | null>(null);
  const [loaderBox, setLoaderBox] = useState<HTMLElement | null>(null);
  const [headBox, setHeadBox] = useState<HTMLElement | null>(null);
  const [shown, setShown] = useState(false); // a results table is on the page
  useEffect(() => { setLoaderBox(document.getElementById(LOADER_ID)); setHeadBox(document.getElementById(RESULTS_HEAD_ID)); }, []);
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
    setRunning(list.length === 1 ? 'Testing 1 URL.' : `Testing ${list.length} URLs.`);
    setAnswer(null);
    setProgress(list.map((url) => ({ url, state: 'waiting' })));
    const resultsBox = document.getElementById(RESULTS_ID);
    if (resultsBox) resultsBox.hidden = true; // the previous run's table makes way for the loader
    setShown(false);
    requestAnimationFrame(() => document.getElementById(LOADER_ID)?.scrollIntoView({ block: 'start', behavior: 'smooth' }));

    const res = await runWithProgress(check, { urls: list, settings: values }, (ev) => {
      if (ev.type !== 'start' && ev.type !== 'done') return;
      setProgress((p) => p && p.map((u, i) => (i === ev.index ? (ev.type === 'start' ? { ...u, state: 'testing' } : { ...u, state: 'done', status: ev.status }) : u)));
    });
    if (!res.ok) {
      setRunning('');
      setProgress(null);
      setError(res.status === 429 || res.status === 400 ? res.error : MESSAGES.offline);
      area.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    // Every URL is done: the loader runs its bar to 100%, then showResults() swaps it for the table
    setProgress((p) => p && p.map((u) => (u.state === 'done' ? u : { ...u, state: 'done' })));
    setAnswer(res.answer);
  }

  function showResults() {
    if (!answer || !check) return;
    setRunning('');
    setProgress(null);
    const box = document.getElementById(RESULTS_ID); // under the tool card (ToolLayout)
    if (!box || !renderResults(box, check, answer, setFix)) { setError(MESSAGES.offline); return; }
    setSaved(answer.archive ?? null);
    setShown(true);
    requestAnimationFrame(() => (document.getElementById(RESULTS_HEAD_ID) ?? box).scrollIntoView({ block: 'start', behavior: 'smooth' }));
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
      {shown && headBox && createPortal(<ResultsHead saved={saved} />, headBox)}
      {progress && loaderBox && createPortal(<ToolLoader urls={progress} finished={!!answer} onComplete={showResults} />, loaderBox)}
    </>
  );
}
