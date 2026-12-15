'use client';
// The analysis page: the result of one test (summary, health score, categories, rows, action items).
// The data is built on the server (lib/report.ts); this handles the view: animations, tabs, filters,
// the sticky bar, tooltips, sharing and the "How to fix this" window.
// Design: Design/version-1/website/analysis/analysis-1.png (and -2, -3: the same screen).
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReportData, ReportRow } from '@/lib/report';
import type { Status } from '@webqa/checks';
import AuditForm from '@/components/forms/AuditForm';
import LocalDate from '@/components/ui/LocalDate';
import FixDialog from './FixDialog';
import GoogleSnippet from './GoogleSnippet';
import HealthGauge from './HealthGauge';
import ShareBox from './ShareBox';
import { useAnimateOnce } from './useAnimateOnce';
import { cut, pad2 } from '@/lib/format';
import '@/styles/report.css';

const STATUS_LABEL: Record<Status, string> = { pass: 'Pass', warn: 'Warning', fail: 'Fail' };
type View = 'all' | 'passed' | 'failed';
const EMPTY_TEXT: Record<View, string> = { passed: 'No test passed in this category.', failed: 'Every test in this category passed.', all: '' };
/** The URL in the sticky bar is cut after 60 characters (Amit, 2026-11-14): a URL can be any length. */
const BAR_URL_MAX = 60;

const GROUP_ICON: Record<string, string> = {
  seo: 'M4 5h16v11H4zM9 20h6M12 16v4M8 9h8M8 12h5',
  performance: 'M4 17a8 8 0 1 1 16 0M12 17l4-6',
  'best-practices': 'M9 12l2 2 4-4M12 3l8 3v6c0 4.5-3.2 7.6-8 9-4.8-1.4-8-4.5-8-9V6z',
  security: 'M6 11V8a6 6 0 0 1 12 0v3M5 11h14v9H5zM12 15v2',
};
/** Small pictures for the "Chosen acceptance criteria" panel (24 x 24 line icons). */
const CRIT_ICON: Record<string, string> = {
  tag: 'M4 7V4h16v3M9 20h6M12 4v16',
  max: 'M3 12h14M13 8l4 4-4 4M21 5v14',
  min: 'M21 12H7M11 8l-4 4 4 4M3 5v14',
  h1: 'M4 6v12M12 6v12M4 12h8M17 10l3-2v10',
  case: 'M3 18l4-12 4 12M4.5 14h5M14 18v-5.5a2.5 2.5 0 0 1 5 0V18M14 15h5',
  skip: 'M5 5l14 14M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18',
  desc: 'M4 6h16M4 10h16M4 14h10M4 18h7',
  same: 'M8 8h11v11H8zM5 16V5h11',
};
const DOWNLOADS = [
  { type: 'PDF', label: 'Download PDF', color: '#e0403a' },
  { type: 'XLSX', label: 'Download XLSX', color: '#3fa860' },
  { type: 'CSV', label: 'Download CSV', color: '#3fa860' },
] as const;

function StatusIcon({ status }: { status: Status }) {
  return (
    <span className={`rt-icon is-${status}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        {status === 'pass' && <path d="m8 12.5 2.7 2.7L16 9.8" />}
        {status === 'fail' && <path d="m9 9 6 6M15 9l-6 6" />}
        {status === 'warn' && <path d="M12 7.5v5.5M12 16.3v.2" />}
      </svg>
    </span>
  );
}

/** The "?" next to a name: opens on hover and focus (CSS); a click or tap pins it open. */
function Tip({ id, label, pinned, onPin, children }: { id: string; label: string; pinned: boolean; onPin: (id: string | null) => void; children: React.ReactNode }) {
  return (
    <span className={`rt-tip${pinned ? ' is-open' : ''}`}
      onClick={(e) => {
        if ((e.target as Element).closest('a')) return; // "Learn more" is a normal link
        e.preventDefault();
        e.stopPropagation(); // it must not open or close the row it sits in
        if ((e.target as Element).closest('button')) onPin(pinned ? null : id);
      }}>
      <button type="button" className="rt-help" aria-label={label} aria-describedby={`tip-${id}`} aria-expanded={pinned}>?</button>
      <span className="rt-tip-box" role="tooltip" id={`tip-${id}`}>{children}</span>
    </span>
  );
}

function Row({ row, open, hidden, onToggle, onFix, pinned, onPin, pageUrl }: {
  row: ReportRow; open: boolean; hidden: boolean; onToggle: (open: boolean) => void; onFix: () => void;
  pinned: string | null; onPin: (id: string | null) => void; pageUrl: string;
}) {
  const p = row.presentation;
  return (
    <details className="rt" data-status={row.status} id={`test-${row.key}`} open={open} hidden={hidden}
      onToggle={(e) => { if (e.currentTarget.open !== open) onToggle(e.currentTarget.open); }}>
      <summary>
        <StatusIcon status={row.status} />
        <span className="rt-name">{row.label}</span>
        {row.definition && (
          <Tip id={row.key} label={`What is ${row.label}?`} pinned={pinned === row.key} onPin={onPin}>
            <strong>{row.label}</strong>
            {row.definition}
            {row.slug && <a href={`/tools/${row.slug}`}>Learn more</a>}
          </Tip>
        )}
        {row.fix && row.status !== 'pass' && (
          <button type="button" className="rt-fix" onClick={(e) => { e.preventDefault(); e.stopPropagation(); onFix(); }}>How to fix this</button>
        )}
        <span className={`rt-badge is-${row.status}`}>{STATUS_LABEL[row.status]}</span>
        <svg className="rt-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </summary>
      <div className={`rt-body${row.snippet ? ' has-side' : ''}`}>
        <div className="rt-main">
          <p className="rt-message">{p.message}</p>
          {p.found && (
            <>
              <div className="rt-found"><h3>{p.found.label}</h3><p>{p.found.text}</p></div>
              <p className="rt-chips">{p.chips.map((c) => <span key={c.label}>{c.label} <b className={`is-${c.status}`}>{c.value}</b></span>)}</p>
            </>
          )}
        </div>
        {row.snippet && p.snippet && <GoogleSnippet {...p.snippet} pageUrl={pageUrl} />}
        {(p.lines.length > 0 || p.criteria.length > 0) && (
          <div className="rt-panels">
            <section className="rt-panel">
              <h3>Test results</h3>
              <ul className="rt-rules">
                {p.lines.map((l, i) => (
                  <li key={i} className={`is-${l.status === 'not-checked' ? 'skip' : l.status}`}>
                    <span className="rt-dot" />
                    <span className="rt-rule-text">{l.text}</span>
                    <span className="sr-only">{l.status === 'not-checked' ? 'Not checked' : STATUS_LABEL[l.status]}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section className="rt-panel is-criteria">
              <h3 className="rt-crit-title">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 11l3 3 8-8M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9" /></svg>
                Chosen acceptance criteria
              </h3>
              <ul className="rt-crit">
                {p.criteria.map((c) => (
                  <li key={c.name} className={`is-${c.icon}${c.off ? ' is-off' : ''}`}>
                    <span className="rt-crit-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={CRIT_ICON[c.icon] ?? CRIT_ICON.tag} /></svg>
                    </span>
                    <span className="rt-crit-text">
                      <span className="rt-crit-name">{c.name}{c.note && <em>{c.note}</em>}</span>
                      <span className="rt-crit-value">{c.value}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </div>
    </details>
  );
}

export default function ReportView({ data, shareUrl }: { data: ReportData; shareUrl: string }) {
  const { groups, counts, score, actions } = data;
  const allRows = groups.flatMap((g) => g.rows);
  const [tab, setTab] = useState(0);
  const [view, setView] = useState<View>('all');
  const [open, setOpen] = useState<Set<string>>(() => new Set(groups[0]?.rows[0] ? [groups[0].rows[0].key] : []));
  const [expanded, setExpanded] = useState(false);
  const [pinned, setPinned] = useState<string | null>(null);
  const [fixKey, setFixKey] = useState<string | null>(null);
  const [exportNote, setExportNote] = useState(false);
  const [stuck, setStuck] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Passed / Failed bar: the green part grows to its share and both numbers count up when first seen.
  const barP = useAnimateOnce(resultRef, 1400);
  const passedShare = counts.total ? (counts.pass / counts.total) * 100 : 0;

  // The bar (view controls + category tabs) sticks under the site header: tell the CSS how tall the header and
  // the bar are, and mark the bar while it is stuck (for its shadow).
  const headerHeight = () => (document.querySelector('.site-header') as HTMLElement | null)?.offsetHeight ?? 0;
  const isStuck = useCallback(() => !!bar.current && bar.current.getBoundingClientRect().top <= headerHeight() + 1, []);
  useEffect(() => {
    const measure = () => {
      root.current?.style.setProperty('--rp-top', `${headerHeight()}px`);
      root.current?.style.setProperty('--rp-bar', `${bar.current?.offsetHeight ?? 0}px`);
    };
    const onScroll = () => setStuck(isStuck());
    measure();
    onScroll();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('resize', measure); window.removeEventListener('scroll', onScroll); };
  }, [isStuck]);

  // Pinned tooltips close on any other click and on Escape.
  useEffect(() => {
    const close = () => setPinned(null);
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setPinned(null);
      const a = document.activeElement as HTMLElement | null;
      if (a?.closest('.rt-tip')) a.blur();
    };
    document.addEventListener('click', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('click', close); document.removeEventListener('keydown', esc); };
  }, []);

  const scrollToPanel = (i: number) => requestAnimationFrame(() => panelRefs.current[i]?.scrollIntoView({ block: 'start' }));

  function selectTab(i: number, focus = false) {
    // When the bar is stuck, the reader is part-way down a list: start the new one from its top.
    const wasStuck = isStuck();
    setTab(i);
    if (focus) tabRefs.current[i]?.focus();
    if (wasStuck) scrollToPanel(i);
    tabRefs.current[i]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function changeView(next: View, scroll = false) {
    const wasStuck = isStuck();
    setView(next);
    if (scroll || wasStuck) scrollToPanel(tab);
  }
  function toggleExpand() {
    const next = !expanded;
    setExpanded(next);
    setOpen(next ? new Set(allRows.map((r) => r.key)) : new Set());
  }
  function jump(key: string) {
    const gi = groups.findIndex((g) => g.rows.some((r) => r.key === key));
    const row = allRows.find((r) => r.key === key)!;
    if ((view === 'failed' && row.status === 'pass') || (view === 'passed' && row.status !== 'pass')) setView('all');
    setTab(gi);
    setOpen((s) => new Set(s).add(key));
    requestAnimationFrame(() => document.getElementById(`test-${key}`)?.scrollIntoView({ block: 'center' }));
  }
  const hiddenRow = (r: ReportRow) => (view === 'failed' && r.status === 'pass') || (view === 'passed' && r.status !== 'pass');
  const fixRow = fixKey ? allRows.find((r) => r.key === fixKey) : undefined;
  const closeFix = useCallback(() => setFixKey(null), []);

  return (
    <div className="container-x js-tabs" ref={root}>
      <div className="rp-top">
        <div className="card rp-summary">
          <p className="rp-eyebrow">Report generated <LocalDate iso={data.createdAt} /></p>
          <h1 className="rp-url">
            <a href={data.url} target="_blank" rel="nofollow ugc noopener">
              <span>{data.url}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>
            </a>
          </h1>

          <div className="rp-result" ref={resultRef}>
            <p className="rp-result-labels"><span>Passed</span><span>Failed</span></p>
            {/* Each side is a button: it shows only the passed tests, or only the ones that did not pass. A second click shows all. */}
            <div className="rp-result-bar" role="group" aria-label={`${counts.pass} tests passed, ${counts.notPassed} tests failed, out of ${counts.total}`}>
              <button type="button" className="is-passed" style={{ width: `${(passedShare * barP).toFixed(1)}%` }} aria-pressed={view === 'passed'}
                aria-label={`Show only the ${counts.pass} passed tests`} title="Show only passed tests" onClick={() => changeView(view === 'passed' ? 'all' : 'passed', true)}>
                {Math.round(counts.pass * barP)}
              </button>
              <button type="button" className="is-failed" aria-pressed={view === 'failed'}
                aria-label={`Show only the ${counts.notPassed} failed tests`} title="Show only failed tests" onClick={() => changeView(view === 'failed' ? 'all' : 'failed', true)}>
                {Math.round(counts.notPassed * barP)}
              </button>
            </div>
          </div>

          <div className="rp-foot">
            <div className="rp-downloads">
              <h2>Download</h2>
              <div className="rp-download-list">
                {DOWNLOADS.map((d) => (
                  <button key={d.type} type="button" data-tip={d.label} aria-label={d.label} onClick={() => setExportNote(true)}>
                    <svg viewBox="0 0 32 36" aria-hidden="true">
                      <path d="M5 1h15l8 8v24a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2z" fill={d.type === 'PDF' ? d.color : '#e9eef0'} />
                      <path d="M20 1l8 8h-6a2 2 0 0 1-2-2z" fill="#000" opacity="0.18" />
                      {d.type === 'XLSX' && <path d="M8 8h10v9H8zM8 12.5h10M13 8v9" fill="none" stroke={d.color} strokeWidth="1.6" />}
                      {d.type === 'CSV' && <path d="M8 9h9M8 12.5h9M8 16h6" fill="none" stroke={d.color} strokeWidth="1.6" strokeLinecap="round" />}
                      {d.type !== 'PDF' && <rect x="0" y="20" width="32" height="12" rx="2" fill={d.color} />}
                      <text x="16" y={d.type === 'PDF' ? 27 : 29.5} textAnchor="middle">{d.type}</text>
                    </svg>
                  </button>
                ))}
              </div>
              {/* TODO: PDF / XLSX / CSV exports of a report. */}
              <p className="rp-export-note" role="status" hidden={!exportNote}>Downloads are not connected yet.</p>
            </div>
            <ShareBox url={shareUrl} />
          </div>
        </div>

        <div className="card rp-health">
          <h2>
            Health Score
            <Tip id="health" label="What is the health score?" pinned={pinned === 'health'} onPin={setPinned}>
              <strong>Health Score</strong>
              The health score is the share of tests this page passed, from 0 to 100. Below 25 is Poor, 25 to 49 is Average, 50 to 74 is Good, and 75 or more is Best.
              <a href="/support/how-webqa-calculates-the-health-score">How we calculate the health score</a>
            </Tip>
          </h2>
          <HealthGauge score={score} />
        </div>
      </div>

      {/* Category tabs + view controls: this whole bar sticks under the site header */}
      <div className={`rp-bar${stuck ? ' is-stuck' : ''}`} ref={bar}>
        <div className="rp-controls">
          {/* The tested URL: shown on the left only while the bar is stuck (the summary card is out of view). */}
          <a className="rp-bar-url" href={data.url} target="_blank" rel="nofollow ugc noopener" title={data.url} aria-label={`Open ${data.url} in a new tab`}>
            <span>{cut(data.url, BAR_URL_MAX)}</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>
          </a>
          <label className="rp-switch">
            <input type="checkbox" checked={view === 'failed'} onChange={(e) => changeView(e.target.checked ? 'failed' : 'all')} />
            <span aria-hidden="true" />
            Hide passed tests
          </label>
          <button type="button" className="rp-expand" aria-pressed={expanded} onClick={toggleExpand}>{expanded ? 'Collapse all' : 'Expand all'}</button>
        </div>

        <div className="rp-tabs" role="tablist" aria-label="Test categories">
          {groups.map((g, i) => (
            <button key={g.id} ref={(el) => { tabRefs.current[i] = el; }} type="button" role="tab" id={`tab-${g.id}`} aria-controls={`panel-${g.id}`}
              aria-selected={i === tab} tabIndex={i === tab ? 0 : -1} onClick={() => selectTab(i)}
              onKeyDown={(e) => {
                const step = ({ ArrowRight: 1, ArrowLeft: -1 } as Record<string, number>)[e.key];
                if (step) { e.preventDefault(); selectTab((i + step + groups.length) % groups.length, true); }
              }}>
              <span className="rp-tab-text"><small>{pad2(g.passed)}/{pad2(g.rows.length)} passed</small>{g.label}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={GROUP_ICON[g.id]} /></svg>
            </button>
          ))}
        </div>
      </div>

      {groups.map((g, gi) => {
        const visible = g.rows.filter((r) => !hiddenRow(r)).length;
        return (
          <div key={g.id} ref={(el) => { panelRefs.current[gi] = el; }} className="card rp-panel" role="tabpanel" id={`panel-${g.id}`} aria-labelledby={`tab-${g.id}`} hidden={gi !== tab}>
            <h2 className="rp-panel-title">{g.label}</h2>
            {g.rows.map((r) => (
              <Row key={r.key} row={r} open={open.has(r.key)} hidden={hiddenRow(r)} pageUrl={data.finalUrl}
                onToggle={(o) => setOpen((s) => { const n = new Set(s); if (o) n.add(r.key); else n.delete(r.key); return n; })}
                onFix={() => setFixKey(r.key)} pinned={pinned} onPin={setPinned} />
            ))}
            <p className="rp-empty" hidden={visible > 0}>{EMPTY_TEXT[view]}</p>
          </div>
        );
      })}

      {/* Action items: open when the page loads; the heading closes and opens it. */}
      <details className="card rp-actions" open>
        <summary>
          <h2>Action Items</h2>
          <span className="rp-actions-count">{actions.length}</span>
          <span className="rp-actions-toggle" aria-hidden="true" />
          <svg className="rt-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </summary>
        <ol>
          {actions.map((a, i) => (
            <li key={a.key}>
              <span className="rp-action-n">{i + 1}</span>
              <span className="rp-action-text">
                <a href={`#test-${a.key}`} onClick={(e) => { e.preventDefault(); jump(a.key); }}>{a.label}</a>
                <ul className="rp-action-list">{a.items.map((x, j) => <li key={j}>{x}</li>)}</ul>
              </span>
              <span className={`rt-badge is-${a.status}`}>{STATUS_LABEL[a.status]}</span>
            </li>
          ))}
        </ol>
        <p className="rp-actions-none" hidden={actions.length > 0}>Nothing to fix: every test on this page passed.</p>
      </details>

      <div className="card rp-again">
        <div className="rp-again-copy">
          <h2>Run another test</h2>
          <p>Test another page, or test this one again after you have fixed the action items.</p>
        </div>
        <AuditForm inputId="again-url" source="report" className="rp-again-form" />
      </div>

      {fixRow?.fix && <FixDialog doc={fixRow.fix} onClose={closeFix} />}
    </div>
  );
}
