'use client';
// The loader on the tool pages (/tools/<slug>) while a run is going: the same look as the analysis loader (picture, bar,
// "Show details"), plus version 1's Failed / Passed counters. It follows the real run: POST /api/tools/:check?progress=1
// reports each URL as it starts and finishes (see ToolForm). The bar creeps forward inside the current URL so a long
// page never looks stuck, and calls onComplete once it has reached 100%.
import { useEffect, useRef, useState } from 'react';
import { useLoaderPicture } from './useLoaderPicture';
import './loader.css';

export type ToolUrlState = { url: string; state: 'waiting' | 'testing' | 'done'; status?: 'pass' | 'warn' | 'fail' | 'untested' };

const RESULT_LABEL = { pass: 'Pass', warn: 'Warning', fail: 'Fail', untested: 'Not tested' } as const;

export default function ToolLoader({ urls, finished, onComplete }: { urls: ToolUrlState[]; finished: boolean; onComplete: () => void }) {
  const picture = useLoaderPicture();
  const [ready, setReady] = useState(false);
  const [pct, setPct] = useState(0);
  const [showDetails, setShowDetails] = useState(false);
  const total = urls.length || 1;
  const done = urls.filter((u) => u.state === 'done').length;
  // Read inside the timer without restarting it on every update
  const live = useRef({ done, total, finished, onComplete });
  live.current = { done, total, finished, onComplete };

  useEffect(() => {
    let p = 0;
    let timer: ReturnType<typeof setTimeout>;
    let completed = false;
    const tick = () => {
      const { done: d, total: t, finished: f } = live.current;
      const floor = (d / t) * 100;
      // While the server works, creep towards (most of) the next URL; once finished, run to 100%
      const ceiling = f ? 100 : Math.min(97, ((d + 0.85) / t) * 100);
      p = Math.max(p, floor * 0.9);
      p += Math.max(f ? 4 : 0.15, (ceiling - p) * (f ? 0.25 : 0.06));
      p = Math.min(p, ceiling);
      setPct(p);
      if (f && p >= 100) {
        if (!completed) { completed = true; setTimeout(() => live.current.onComplete(), 450); }
        return;
      }
      timer = setTimeout(tick, 180 + Math.random() * 240);
    };
    timer = setTimeout(tick, 250);
    return () => clearTimeout(timer);
  }, []);

  const passed = urls.filter((u) => u.status === 'pass').length;
  const failed = urls.filter((u) => u.status === 'fail' || u.status === 'warn').length;
  const untested = urls.filter((u) => u.status === 'untested').length;
  const testing = [...urls].reverse().find((u) => u.state === 'testing');
  const shownPct = Math.floor(pct * 10) / 10;
  const allDone = pct >= 100;
  const counters = [
    { key: 'fail', label: 'Failed', n: failed },
    { key: 'pass', label: 'Passed', n: passed },
    ...(untested ? [{ key: 'untested', label: 'Not tested', n: untested }] : []),
  ];

  return (
    <div className="card loader tool-loader" aria-busy={!allDone}>
      <div className="loader-art">
        {/* eslint-disable-next-line @next/next/no-img-element -- animated pictures, shown as they are */}
        {picture && <img src={`/loader/loader-${picture}.webp`} alt="" width={500} height={500} decoding="async" className={ready ? 'is-ready' : undefined} onLoad={() => setReady(true)} />}
      </div>
      <h2 className="loader-title">{allDone ? 'Your test is complete.' : 'We are running your test, please wait…'}</h2>
      <p className="loader-url">{urls.length === 1 ? '1 URL' : `${urls.length} URLs`} · {done} of {urls.length} tested</p>

      <div className="loader-bar" role="progressbar" aria-label="Test progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <div className="loader-meta">
        <p className="tool-loader-now">{allDone ? 'All URLs done.' : testing ? testing.url : done === urls.length ? 'Saving the results…' : 'Starting the test…'}</p>
        <p className="loader-pct">{shownPct.toFixed(1)}%</p>
      </div>

      <div className="tool-loader-counts" aria-live="polite">
        {counters.map((c) => {
          const r = 26, len = 2 * Math.PI * r;
          return (
            <div key={c.key} className={`tool-loader-count is-${c.key}`}>
              <svg viewBox="0 0 64 64" aria-hidden="true">
                <circle cx="32" cy="32" r={r} className="tl-track" />
                <circle cx="32" cy="32" r={r} className="tl-arc" strokeDasharray={`${(c.n / total) * len} ${len}`} />
              </svg>
              <strong>{c.n}</strong>
              <span>{c.label}</span>
            </div>
          );
        })}
      </div>

      <button type="button" className="loader-toggle" aria-expanded={showDetails} aria-controls="tool-loader-details" onClick={() => setShowDetails((v) => !v)}>
        {showDetails ? 'Hide details' : 'Show details'}
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      <div className="loader-details" id="tool-loader-details" hidden={!showDetails}>
        <h3>Completed URLs <span>{done}/{urls.length}</span></h3>
        <div className="loader-group tool-loader-list">
          <table>
            <thead><tr><th scope="col">URL</th><th scope="col">Status</th><th scope="col">Result</th></tr></thead>
            <tbody>
              {urls.map((u) => (
                <tr key={u.url} className={u.state === 'done' ? 'is-done' : u.state === 'testing' ? 'is-running' : 'is-waiting'}>
                  <td>{u.url}</td>
                  <td>{u.state === 'done' ? 'Done' : u.state === 'testing' ? <span className="loader-testing">Testing…</span> : 'Waiting'}</td>
                  <td>{u.status ? <span className={`loader-result is-${u.status}`}>{RESULT_LABEL[u.status]}</span> : null}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
