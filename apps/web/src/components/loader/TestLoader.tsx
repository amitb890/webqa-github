'use client';
// The test loader on /analysis-report?id=<test id>. Follows the test's real progress (GET /api/tests/:id) and
// opens the report when every check is done. The bar moves at least LOADER.minMs, so a fast test still reads
// as work being done; it waits at 95% while the server is still working.
// Opened without a test id, it shows a note and a button to go back to the homepage.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/client/api';
import { STORAGE } from '@/lib/site';
import './loader.css';

/** The loader's timing and pictures. public/loader/loader-1.webp … loader-15.webp are version 1's loader GIFs. */
export const LOADER = { pictures: 15, minMs: 2500, perStepMs: 1200, pollMs: 800 };

type Progress = { status: string; url: string; message: string | null; steps: { key: string; label: string; done: boolean }[] };

/** "Meta Title" -> "meta title", but short forms such as CSS, JS and HTTP keep their capitals. */
const lower = (name: string) => name.split(' ').map((w) => (/^[A-Z0-9]{2,}s?$/.test(w) ? w : w.toLowerCase())).join(' ');

export default function TestLoader({ stepLabels }: { stepLabels: string[] }) {
  const id = useSearchParams().get('id');
  const [picture, setPicture] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [pct, setPct] = useState(0);
  const [info, setInfo] = useState<Progress | null>(null);
  const [error, setError] = useState('');
  const finished = useRef(false);

  // A random picture for each test, never the same one twice in a row.
  useEffect(() => {
    let last = 0;
    try { last = Number(localStorage.getItem(STORAGE.loaderPicture)); } catch { /* ignore */ }
    let n: number;
    do { n = 1 + Math.floor(Math.random() * LOADER.pictures); } while (LOADER.pictures > 1 && n === last);
    try { localStorage.setItem(STORAGE.loaderPicture, String(n)); } catch { /* ignore */ }
    setPicture(n);
  }, []);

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
