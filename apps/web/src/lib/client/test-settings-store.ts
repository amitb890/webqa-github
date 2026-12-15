// The visitor's test settings in the browser: which tests to run and each test's rules.
//   - The homepage Test Settings panel registers itself, so a Test Now form uses what the panel shows right now.
//   - "Done" in the panel saves to localStorage (STORAGE.settings).
//   - Every test started remembers the settings it used (STORAGE.lastSettings), so forms on pages without
//     the panel (footer, "Run another test") use the same rules.
// TODO accounts: save per user / project on the server instead.
'use client';
import { defaultValues, shippedTests, type TestSettingValues } from '@webqa/config';
import { STORAGE } from '@/lib/site';

export type SettingsSnapshot = {
  /** Test key -> ticked (run it) or not. */
  run: Record<string, boolean>;
  /** Test key -> setting id -> value. */
  values: Record<string, TestSettingValues>;
};

export function defaultSnapshot(): SettingsSnapshot {
  const run: SettingsSnapshot['run'] = {};
  const values: SettingsSnapshot['values'] = {};
  for (const t of shippedTests()) { run[t.key] = t.checked; values[t.key] = defaultValues(t); }
  return { run, values };
}

/** A saved snapshot merged over the defaults: unknown tests and settings are dropped, missing ones get defaults. */
function merge(saved: unknown): SettingsSnapshot | null {
  if (!saved || typeof saved !== 'object' || (saved as { v?: number }).v !== 2) return null;
  const s = saved as Partial<SettingsSnapshot>;
  const out = defaultSnapshot();
  for (const key of Object.keys(out.run)) {
    if (typeof s.run?.[key] === 'boolean') out.run[key] = s.run[key];
    const v = s.values?.[key];
    if (v && typeof v === 'object') {
      for (const id of Object.keys(out.values[key])) {
        const x = (v as TestSettingValues)[id];
        if (typeof x === typeof out.values[key][id]) out.values[key][id] = x;
      }
    }
  }
  return out;
}

const read = (key: string) => { try { return merge(JSON.parse(localStorage.getItem(key) || 'null')); } catch { return null; } };
const write = (key: string, s: SettingsSnapshot) => { try { localStorage.setItem(key, JSON.stringify({ v: 2, ...s })); } catch { /* private mode */ } };

export const loadSaved = () => read(STORAGE.settings);
export const save = (s: SettingsSnapshot) => write(STORAGE.settings, s);
export const clearSaved = () => { try { localStorage.removeItem(STORAGE.settings); } catch { /* ignore */ } };
export const rememberLast = (s: SettingsSnapshot) => write(STORAGE.lastSettings, s);

let panel: (() => SettingsSnapshot) | null = null;
/** The Test Settings panel calls this when it appears; the returned function unregisters it. */
export function registerPanel(get: () => SettingsSnapshot) {
  panel = get;
  return () => { if (panel === get) panel = null; };
}

/** The settings a Test Now form should use now: the panel on the page, else the last used, else the saved, else the defaults. */
export function currentSettings(): SettingsSnapshot {
  return panel?.() ?? read(STORAGE.lastSettings) ?? loadSaved() ?? defaultSnapshot();
}

/** The keys of the tests that will run. */
export const chosenTests = (s: SettingsSnapshot) => Object.keys(s.run).filter((k) => s.run[k]);
