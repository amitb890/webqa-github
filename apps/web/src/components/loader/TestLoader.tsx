'use client';
// The test loader on /analysis-report?id=<test id>. Follows the test's real progress (GET /api/tests/:id) and
// opens the report when every check is done. The bar moves at least LOADER.minMs, so a fast test still reads
// as work being done; it waits at 95% while the server is still working.
// Opened without a test id, it shows a note and a button to go back to the homepage.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/client/api';
import { LOADER_PICTURES, useLoaderPicture } from './useLoaderPicture';
import './loader.css';

/** The loader's timing and pictures. public/loader/loader-1.webp … loader-15.webp are version 1's loader GIFs. */
export const LOADER = { pictures: LOADER_PICTURES, minMs: 2500, perStepMs: 1200, pollMs: 800 };

type Step = { key: string; label: string; group: string; done: boolean; result: 'pass' | 'warn' | 'fail' | null };
type Progress = { status: string; url: string; message: string | null; steps: Step[] };

const RESULT_LABEL = { pass: 'Pass', warn: 'Warning', fail: 'Fail' } as const;

/** "Meta Title" -> "meta title", but short forms such as CSS, JS and HTTP keep their capitals. */
const lower = (name: string) => name.split(' ').map((w) => (/^[A-Z0-9]{2,}s?$/.test(w) ? w : w.toLowerCase())).join(' ');

export default function TestLoader({ stepLabels }: { stepLabels: string[] }) {
  const id = useSearchParams().get('id');
  const picture = useLoaderPicture();
  const [ready, setReady] = useState(false);
  const [pct, setPct] = useState(0);
  const [info, setInfo] = useState<Progress | null>(null);
  const [error, setError] = useState('');
  const finished = useRef(false);
  // "Show details": the tests by category with their results, as on version 1's loader. Closed by default.
  const [showDetails, setShowDetails] = useState(false);
  // Categories the visitor opened or closed themselves; others follow the test that is running.
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!id) return;
    let stop = false;
    const start = performance.now();
    let serverDone = false;
    let steps = stepLabels.length || 1;
    const minMs = Math.max(LOADER.minMs, steps * LOADER.perStepMs);

    const poll = async () => {
      while (!stop && !serverDone) {
        const res = await api<Progress>(`/api/tests/${id}`, { timeoutMs: 15_000 });
        if (stop) return;
        if (res.ok) {
          setInfo(res.data);
          steps = res.data.steps.length || steps;
          if (!['queued', 'running'].includes(res.data.status)) serverDone = true;
          if (res.data.status === 'untestable' || res.data.status === 'failed') { setError(res.data.message ?? 'This page could not be tested.'); return; }
        } else if (res.status === 404) { setError('We could not find this test.'); return; }
        if (!serverDone) await new Promise((r) => setTimeout(r, LOADER.pollMs));
      }
    };
    // Uneven steps, so it reads like real work and not a steady animation.
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (stop) return;
      const t = Math.min(1, (performance.now() - start) / minMs);
      const p = serverDone ? t * 100 : Math.min(95, t * 100);
      setPct(Math.round(p));
      if (serverDone && t >= 1) {
        finished.current = true;
        // replace(): Back from the report goes to the page the test was started on, not the loader.
        setTimeout(() => window.location.replace(`/analysis-report/w/${id}`), 600);
        return;
      }
      timer = setTimeout(tick, 250 + Math.random() * 650);
    };
    poll();
    timer = setTimeout(tick, 400);
    return () => { stop = true; clearTimeout(timer); };
  }, [id, stepLabels.length]);

  const labels = info?.steps.map((s) => s.label) ?? stepLabels;
  const done = pct >= 100;

  // A test counts as finished on screen only once the bar has reached it, so the list and the bar agree
  // (the server is often done long before the bar).
  const steps = info?.steps ?? [];
  const reached = done ? steps.length : Math.floor((pct / 100) * steps.length);
  const shown = steps.map((s, i) => ({ ...s, finished: s.done && s.result !== null && i < reached }));
  const current = shown.find((s) => !s.finished);
  const groups = [...new Set(shown.map((s) => s.group))].map((g) => {
    const tests = shown.filter((s) => s.group === g);
    return {
      name: g, tests,
      passed: tests.filter((t) => t.finished && t.result === 'pass').length,
      failed: tests.filter((t) => t.finished && t.result !== 'pass').length,
    };
  });
  const completed = shown.filter((s) => s.finished).length;
  const stepText = !id ? '' : done ? 'All checks done.' : pct === 0 ? 'Starting the test…'
    : `Checking ${lower(labels[Math.min(labels.length - 1, Math.floor((pct / 100) * labels.length))] ?? '')}…`;

  return (
    <div className="card loader">
      <div className="loader-art">
        {/* eslint-disable-next-line @next/next/no-img-element -- animated pictures, shown as they are */}
        {picture && <img src={`/loader/loader-${picture}.webp`} alt="" width={500} height={500} decoding="async" className={ready ? 'is-ready' : undefined} onLoad={() => setReady(true)} />}
      </div>
      <h1 className="loader-title">{error ? 'This page could not be tested.' : done ? 'Your test is complete.' : 'We are running your test, please wait…'}</h1>
      <p className="loader-url">{info?.url ?? (id ? '' : 'https://www.example.com')}</p>

      {!error && (
        <>
          <div className="loader-bar" role="progressbar" aria-label="Test progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <span style={{ width: `${pct}%` }} />
          </div>
          <div className="loader-meta">
            <p aria-live="polite">{stepText}</p>
            <p className="loader-pct">{pct}%</p>
          </div>

          {steps.length > 0 && (
            <>
              <button type="button" className="loader-toggle" aria-expanded={showDetails} aria-controls="loader-details" onClick={() => setShowDetails((v) => !v)}>
                {showDetails ? 'Hide details' : 'Show details'}
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
              </button>
              <div className="loader-details" id="loader-details" hidden={!showDetails}>
                <h2>Completed tests <span>{completed}/{steps.length}</span></h2>
                {groups.map((g) => {
                  const open = openGroups[g.name] ?? (current ? current.group === g.name : false);
                  return (
                    <details key={g.name} className="loader-group" open={open}
                      onToggle={(e) => { const o = e.currentTarget.open; if (o !== open) setOpenGroups((m) => ({ ...m, [g.name]: o })); }}>
                      <summary>
                        <span className="loader-group-name">{g.name}</span>
                        <span className="loader-count is-pass">{g.passed} passed</span>
                        <span className="loader-count is-fail">{g.failed} failed</span>
                        <svg className="loader-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
                      </summary>
                      <table>
                        <thead><tr><th scope="col">Test</th><th scope="col">Status</th><th scope="col">Result</th></tr></thead>
                        <tbody>
                          {g.tests.map((t) => (
                            <tr key={t.key} className={t.finished ? 'is-done' : t === current ? 'is-running' : 'is-waiting'}>
                              <td>{t.label}</td>
                              <td>{t.finished ? 'Done' : t === current ? <span className="loader-testing">Testing…</span> : 'Waiting'}</td>
                              <td>{t.finished && t.result ? <span className={`loader-result is-${t.result}`}>{RESULT_LABEL[t.result]}</span> : null}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </details>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}

      {(error || !id) && (
        <div className="loader-done">
          <p>{error || 'No test was started, so there is no report to open. Start a test from the homepage to see the report after the loader.'}</p>
          <Link href="/" className="btn btn-outline">Test a page</Link>
        </div>
      )}
      <noscript><p className="loader-done">Please turn on JavaScript to run a test.</p></noscript>
    </div>
  );
}
