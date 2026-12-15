'use client';
// The "Test Settings" panel under the homepage test form. Only the shipped tests are offered (packages/config
// live-tests.json); the others are revealed one by one as they are built (Amit, 2026-11-14).
// "Done" saves in this browser; the Test Now form above uses what the panel shows (see test-settings-store).
import { useCallback, useEffect, useRef, useState } from 'react';
import { defaultValues, shippedGroups, testByKey } from '@webqa/config';
import SettingRows from './SettingRows';
import {
  clearSaved, defaultSnapshot, loadSaved, registerPanel, save, type SettingsSnapshot,
} from '@/lib/client/test-settings-store';
import '@/styles/test-settings.css';

const groups = shippedGroups();
const first = groups[0]?.tests[0]?.key;

const DEVICE_ICONS = {
  desktop: <><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></>,
  mobile: <><rect x="7" y="3" width="10" height="18" rx="2" /><path d="M11 18h2" /></>,
};

function GroupBox({ keys, run, label, onToggle }: { keys: string[]; run: SettingsSnapshot['run']; label: string; onToggle: (on: boolean) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const on = keys.filter((k) => run[k]).length;
  // A group box is ticked when all its tests are, and shows a dash when only some are.
  useEffect(() => { if (ref.current) ref.current.indeterminate = on > 0 && on < keys.length; }, [on, keys.length]);
  return <input ref={ref} type="checkbox" className="ts-box" aria-label={`All ${label} tests`} checked={on === keys.length} onChange={(e) => onToggle(e.target.checked)} />;
}

export default function TestSettings() {
  const [state, setState] = useState<SettingsSnapshot>(defaultSnapshot);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(first);
  const [openGroup, setOpenGroup] = useState<number | null>(0);
  const [devices, setDevices] = useState<Record<string, 'desktop' | 'mobile'>>({});
  const [savedNote, setSavedNote] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const noteTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Saved settings from an earlier visit.
  useEffect(() => { const saved = loadSaved(); if (saved) setState(saved); }, []);
  // The Test Now form reads what the panel shows.
  useEffect(() => registerPanel(() => stateRef.current), []);
  useEffect(() => () => clearTimeout(noteTimer.current), []);

  const update = useCallback((fn: (s: SettingsSnapshot) => SettingsSnapshot) => {
    setState((s) => fn(s));
    document.dispatchEvent(new Event('webqa:settings-change'));
  }, []);
  const setRun = (keys: string[], on: boolean) => update((s) => ({ ...s, run: { ...s.run, ...Object.fromEntries(keys.map((k) => [k, on])) } }));
  const allKeys = groups.flatMap((g) => g.tests.map((t) => t.key));
  const allOn = allKeys.every((k) => state.run[k]);

  function openPane(key: string) {
    setActive(key);
    // On a phone the rules sit below the long list of tests, so bring them into view.
    if (window.matchMedia('(max-width: 47.99rem)').matches) {
      requestAnimationFrame(() => root.current?.querySelector(`[data-ts-pane="${key}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
    }
  }
  function done() {
    save(state);
    setOpen(false);
    setSavedNote(true);
    clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => setSavedNote(false), 3000);
    toggle.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function cancel(key: string) {
    // Put this test's rules back to how they were last saved (or to the defaults).
    const saved = loadSaved();
    update((s) => ({ ...s, values: { ...s.values, [key]: saved?.values[key] ?? defaultValues(testByKey(key)!) } }));
  }
  function reset() {
    clearSaved();
    update(() => defaultSnapshot());
  }

  return (
    <div className="ts" ref={root}>
      <p className="ts-toggle-row">
        <button ref={toggle} type="button" className="ts-toggle" aria-expanded={open} aria-controls="ts-panel" onClick={() => setOpen((o) => !o)}>
          Test Settings
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </button>
        <span className="ts-saved-note" role="status" hidden={!savedNote}>Settings saved</span>
      </p>

      <form className="ts-panel" id="ts-panel" noValidate hidden={!open} onSubmit={(e) => e.preventDefault()}>
        <div className="ts-body">
          <div className="ts-side">
            <label className="ts-switch">
              <input type="checkbox" role="switch" name="select_all" checked={allOn} onChange={(e) => setRun(allKeys, e.target.checked)} />
              <span className="ts-switch-track" aria-hidden="true" />
              Select All
            </label>

            {groups.map((g, gi) => (
              <div className="ts-group" key={g.label}>
                <div className="ts-group-head">
                  <GroupBox keys={g.tests.map((t) => t.key)} run={state.run} label={g.label} onToggle={(on) => setRun(g.tests.map((t) => t.key), on)} />
                  <button type="button" className="ts-group-btn" aria-expanded={openGroup === gi} aria-controls={`ts-group-${gi}`}
                    onClick={() => setOpenGroup(openGroup === gi ? null : gi)}>
                    {g.label}
                    <span className="ts-plus" aria-hidden="true" />
                  </button>
                </div>
                <ul className="ts-tests" id={`ts-group-${gi}`} hidden={openGroup !== gi}>
                  {g.tests.map((t) => (
                    <li key={t.key} className={`ts-test${t.key === active ? ' is-active' : ''}`}>
                      <input type="checkbox" className="ts-box" name={`test_${t.key}`} aria-label={`Run the ${t.label} test`}
                        checked={Boolean(state.run[t.key])} onChange={(e) => setRun([t.key], e.target.checked)} />
                      <button type="button" className="ts-test-btn" aria-controls={`ts-pane-${t.key}`} onClick={() => openPane(t.key)}>
                        {t.label}
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <p className="ts-reset"><button type="button" className="btn btn-primary btn-sm" onClick={reset}>Reset to default</button></p>
          </div>

          <div className="ts-main">
            {groups.flatMap((g) => g.tests).map((t) => {
              const device = t.devices ? devices[t.key] ?? 'desktop' : undefined;
              return (
                <section key={t.key} className="ts-pane" id={`ts-pane-${t.key}`} hidden={t.key !== active} data-ts-pane={t.key} data-device={device}>
                  <header className="ts-pane-head">
                    <h3>{t.title}</h3>
                    {t.devices && (
                      <div className="ts-devices" role="group" aria-label="Device">
                        {(['desktop', 'mobile'] as const).map((d) => (
                          <button key={d} type="button" aria-pressed={device === d} onClick={() => setDevices((x) => ({ ...x, [t.key]: d }))}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{DEVICE_ICONS[d]}</svg>
                            {d === 'desktop' ? 'Desktop' : 'Mobile'}
                          </button>
                        ))}
                      </div>
                    )}
                  </header>
                  <div className="ts-box-area">
                    <SettingRows test={t} values={state.values[t.key] ?? {}} onChange={(v) => update((s) => ({ ...s, values: { ...s.values, [t.key]: v } }))} />
                    <p className="ts-actions">
                      <button type="button" className="ts-cancel" onClick={() => cancel(t.key)}>Cancel</button>
                      <button type="button" className="btn btn-primary" onClick={done}>Done</button>
                    </p>
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </form>
    </div>
  );
}
