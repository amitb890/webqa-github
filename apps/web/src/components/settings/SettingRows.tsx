'use client';
// The rules of one test: tick boxes, number boxes, casing choices, score sliders and the HTTP status code lists.
// Used by the homepage Test Settings panel and by each tool page's "Add Test Criteria" box.
// Controlled: `values` (setting id -> value) comes in, `onChange` reports each change.
// Every test and rule comes from packages/config/src/test-settings.json.
import { testSettings, type MetricRow, type SettingPart, type SettingTest, type TestSettingValues } from '@webqa/config';

type Props = {
  test: SettingTest;
  values: TestSettingValues;
  onChange: (next: TestSettingValues) => void;
  /** Prefix for element ids, so two boxes for the same test can be on one page. */
  idPrefix?: string;
};

const num = (s: string | undefined) => parseFloat(s ?? '');

/** Where the green / amber / red parts of a score slider change, as a percentage of its width. */
function track(row: MetricRow) {
  const min = num(row.min), max = num(row.max);
  const avg = (row.bands || []).find((b) => b.label === 'Average');
  const nums = avg ? (avg.range.match(/\d+(\.\d+)?/g) || []).map(Number) : [];
  const lowerIsBetter = /less/i.test(row.compare || '');
  let [a, b] = nums.length >= 2 ? nums : [min + (max - min) / 3, min + ((max - min) * 2) / 3];
  if (!lowerIsBetter) b += 1; // "50-89" means good starts at 90
  const pct = (v: number) => Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100)).toFixed(1) + '%';
  return { a: pct(a), b: pct(b), lowerIsBetter };
}
const stepOf = (row: MetricRow) => (num(row.max) <= 1 ? '0.01' : num(row.max) <= 10 ? '0.1' : '1');
const textOf = (parts: SettingPart[]) => parts.filter((p): p is string => typeof p === 'string').join(' ');

function Help({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span className="ts-help" tabIndex={0} role="button" aria-label={`About ${label}`}>
      ?
      <span className="ts-tip" role="tooltip">{children}</span>
    </span>
  );
}

export default function SettingRows({ test: t, values, onChange, idPrefix = 'ts' }: Props) {
  const set = (id: string, value: boolean | string) => onChange({ ...values, [id]: value });
  const pickRadio = (name: string, id: string) => {
    const next = { ...values };
    for (const r of t.rows) if (r.kind === 'radio' && r.name === name) next[r.id] = r.id === id;
    onChange(next);
  };
  // "Enable Casing Checks" switches the casing choices under it on and off.
  let casingOn = true;

  return (
    <>
      {t.note && <p className="ts-note">{t.note}</p>}

      {t.http && (
        <div className="ts-http">
          <p className="ts-text">{testSettings.http.intro}</p>
          <div className="ts-http-grid">
            {testSettings.http.groups.map((hg, hi) => (
              <details key={hg.label} className="ts-http-group" open={hi === 0 || hg.codes.some((c) => testSettings.http.allowed.includes(c.code))}>
                <summary>{hg.label}<span className="ts-caret" aria-hidden="true" /></summary>
                {hg.codes.map((c) => (
                  <label key={c.code} className="ts-check">
                    <input type="checkbox" className="ts-box" name={`http_${c.code}`} defaultChecked={testSettings.http.allowed.includes(c.code)} />
                    <span>{c.code} {c.text}</span>
                  </label>
                ))}
              </details>
            ))}
          </div>
        </div>
      )}

      {t.rows.map((r, i) => {
        const id = `${idPrefix}-${t.key}-${i}`;
        if (r.kind === 'heading') return <h4 key={i} className="ts-heading">{r.text}</h4>;
        if (r.kind === 'text') return <p key={i} className="ts-text">{r.text}</p>;

        if (r.kind === 'metric' && r.min !== undefined) {
          const tr = track(r);
          const label = textOf(r.parts || []);
          const value = String(values[r.valueId] ?? r.value);
          return (
            <div key={i} className="ts-metric" data-device={r.device}>
              <div className="ts-metric-main">
                <div className="ts-metric-head">
                  <label className="ts-check">
                    <input type="checkbox" className="ts-box" id={id} name={id} checked={Boolean(values[r.id])} onChange={(e) => set(r.id, e.target.checked)} />
                    <span>{label}</span>
                  </label>
                  <Help label={label}>
                    {r.help}
                    {(r.bands || []).map((b) => (
                      <span key={b.label} className="ts-band"><i className={`ts-dot is-${b.label.toLowerCase()}`} />{b.label}: {b.range}</span>
                    ))}
                  </Help>
                </div>
                <div className="ts-slider">
                  <span>{r.min}</span>
                  <input type="range" min={r.min} max={r.max} step={stepOf(r)} value={value === '' ? r.value : value} name={`${id}-range`} aria-label={`${label} threshold`}
                    className={tr.lowerIsBetter ? 'is-lower' : 'is-higher'} style={{ '--a': tr.a, '--b': tr.b } as React.CSSProperties}
                    onChange={(e) => set(r.valueId, e.target.value)} />
                  <span>{r.max}</span>
                </div>
              </div>
              <label className="ts-value">
                <span>{r.compare}</span>
                <span className="ts-value-row">
                  <input type="number" className="ts-num" id={`${id}-val`} name={`${id}-val`} min={r.min} max={r.max} step={stepOf(r)} value={value}
                    onChange={(e) => set(r.valueId, e.target.value)} />
                  {r.unit && <span>{r.unit}</span>}
                </span>
              </label>
            </div>
          );
        }
        if (r.kind === 'metric') return null;

        const radio = r.kind === 'radio';
        const fixed = r.kind === 'check' && r.fixed;
        if (r.kind === 'check' && r.togglesCasing) casingOn = Boolean(values[r.id]);
        const disabled = fixed || (radio && !casingOn);
        const checked = fixed || Boolean(values[r.id]);
        const label = textOf(r.parts || []);
        const cls = ['ts-row', radio && 'is-radio', fixed && 'is-fixed', r.kind === 'check' && r.help && 'has-help'].filter(Boolean).join(' ');
        return (
          <div key={i} className={cls}>
            <label className="ts-check">
              <input type={radio ? 'radio' : 'checkbox'} className={radio ? 'ts-radio' : 'ts-box'} id={id}
                name={radio ? `${idPrefix}-${t.key}-${r.name}` : id} value={radio ? r.id : undefined}
                checked={checked} disabled={disabled}
                onChange={(e) => (radio ? pickRadio(r.name, r.id) : set(r.id, e.target.checked))} />
              <span>
                {(r.parts || []).map((p, pi) => typeof p === 'string'
                  ? <span key={pi}>{p} </span>
                  : <span key={pi}><input type="number" className="ts-num" name={`${id}-${p.input}`} min="0" aria-label="Value"
                      value={String(values[p.input] ?? p.value)} onChange={(e) => set(p.input, e.target.value)} />{' '}</span>)}
                {fixed && <span className="ts-fixed">{r.fixedNote || 'Always checked'}</span>}
              </span>
            </label>
            {r.kind === 'check' && r.help && (
              <Help label={label}>
                {r.help}
                {r.helpLink && <a className="ts-tip-link" href={r.helpLink.href} target="_blank" rel="noopener">{r.helpLink.text} →</a>}
              </Help>
            )}
            {r.kind === 'check' && r.textarea && (
              <textarea className="ts-textarea" name={`${id}-text`} placeholder={r.textarea.placeholder} rows={2} aria-label={r.textarea.placeholder}
                value={String(values[r.textarea.id] ?? '')} onChange={(e) => set(r.textarea!.id, e.target.value)} />
            )}
            {r.kind === 'check' && r.textInput && (
              <input type="text" className="ts-input" name={`${id}-text`} placeholder={r.textInput.placeholder || 'https://example.com/sitemap.xml'} aria-label="Sitemap address"
                value={String(values[r.textInput.id] ?? '')} onChange={(e) => set(r.textInput!.id, e.target.value)} />
            )}
          </div>
        );
      })}
    </>
  );
}
