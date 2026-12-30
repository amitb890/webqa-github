// The PDF's building blocks: status icons, pills, the health dial, stat tiles, the card of one test result, the page header
// and footer. The two documents (analysis.tsx, tool.tsx) are made of these, so a change here changes both.
import type { ReactNode } from 'react';
import { Circle, Image, Link, Path, Polygon, Svg, Text, View } from '@react-pdf/renderer';
import { HEALTH_BANDS, healthBand } from '@webqa/config';
import type { ExportCheck, ResultStatus, RuleLineStatus } from '../model.ts';
import { COLOR, FONT_SIZE, PAGE, STATUS } from './theme.ts';
import { FONT_STACK } from './fonts.ts';
import { LOGO_PNG } from './assets.generated.ts';
import { breakable, isRtl, pdfText, shortUrl } from './text.ts';

// ---- text ------------------------------------------------------------------------------------------------------

type TextProps = { children?: ReactNode; style?: object | object[]; [k: string]: unknown };
/** The base text style: every other style builds on it. */
export const T = ({ children, style, ...rest }: TextProps) => (
  <Text style={[{ fontFamily: FONT_STACK, fontSize: FONT_SIZE.body, lineHeight: 1.45, color: COLOR.body }, ...(Array.isArray(style) ? style : [style ?? {}])]} {...rest}>{children}</Text>
);

/** Text from a website (a title, a description): safe characters, and right-to-left when it is Arabic. */
export const Content = ({ children, style }: { children: string; style?: object }) => {
  const s = pdfText(children);
  return <T style={[isRtl(s) ? { textAlign: 'right', lineHeight: 1.7 } : {}, style ?? {}]}>{s}</T>;
};

export const Caps = ({ children, style }: { children: ReactNode; style?: object }) => (
  <T style={[{ fontSize: FONT_SIZE.tiny, fontWeight: 700, letterSpacing: 0.9, textTransform: 'uppercase', color: COLOR.muted }, style ?? {}]}>{children}</T>
);

// ---- status ----------------------------------------------------------------------------------------------------

export function StatusIcon({ status, size = 13 }: { status: ResultStatus; size?: number }) {
  const mark = {
    pass: 'M7 12.5l3.2 3.2L17 8.8',
    fail: 'M8.2 8.2l7.6 7.6M15.8 8.2l-7.6 7.6',
    warn: 'M12 6.8v6.2M12 16.6v.4',
    'not-tested': 'M7.5 12h9',
  }[status];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="12" fill={STATUS[status].main} />
      <Path d={mark} stroke="#ffffff" strokeWidth={2.7} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

export function Pill({ status, label }: { status: ResultStatus; label?: string }) {
  const s = STATUS[status];
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: s.soft, borderColor: s.border, borderWidth: 0.75, borderRadius: 9, paddingVertical: 2.2, paddingHorizontal: 8 }}>
      <T style={{ fontSize: FONT_SIZE.tiny, fontWeight: 700, color: s.main, letterSpacing: 0.6, textTransform: 'uppercase', lineHeight: 1.2 }}>{label ?? s.label}</T>
    </View>
  );
}

/** A small "Label  value" chip. `bad` paints it red (the finding that made a test fail). */
export function Chip({ label, value, bad }: { label: string; value: string; bad?: boolean }) {
  const s = bad ? STATUS.fail : STATUS.pass;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: COLOR.page, borderColor: COLOR.line, borderWidth: 0.75, borderRadius: 11, paddingVertical: 3, paddingLeft: 9, paddingRight: 4, marginRight: 6, marginTop: 5 }}>
      <T style={{ fontSize: FONT_SIZE.small, color: COLOR.muted, marginRight: 5 }}>{pdfText(label)}</T>
      <View style={{ backgroundColor: s.soft, borderRadius: 8, paddingVertical: 1.5, paddingHorizontal: 7 }}>
        <T style={{ fontSize: FONT_SIZE.small, fontWeight: 600, color: s.main, lineHeight: 1.2 }}>{pdfText(value, 120)}</T>
      </View>
    </View>
  );
}

const DOT: Record<RuleLineStatus, string> = { pass: STATUS.pass.main, fail: STATUS.fail.main, warn: STATUS.warn.main, 'not-checked': '#aab3c2' };

export function Bullet({ children, color = COLOR.brand, check = false }: { children: ReactNode; color?: string; check?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', marginTop: 3.5 }} wrap={false}>
      {check
        ? <View style={{ width: 7.5, height: 7.5, borderRadius: 1.8, borderColor: color, borderWidth: 1, marginTop: 3, marginRight: 7 }} />
        : <View style={{ width: 4.5, height: 4.5, borderRadius: 2.25, backgroundColor: color, marginTop: 4.5, marginRight: 8, marginLeft: 1.5 }} />}
      <View style={{ flex: 1 }}><T>{children}</T></View>
    </View>
  );
}

// ---- layout ----------------------------------------------------------------------------------------------------

/** `ahead`: how much room must be left under the title on the page, or it moves to the next page (so a title is never alone at the bottom). */
export function SectionTitle({ children, aside, id, ahead = 90 }: { children: ReactNode; aside?: ReactNode; id?: string; ahead?: number }) {
  return (
    <View id={id} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 22, marginBottom: 10, paddingBottom: 6, borderBottomColor: COLOR.brand, borderBottomWidth: 1.5 }} minPresenceAhead={ahead}>
      <T style={{ fontSize: FONT_SIZE.h2, fontWeight: 700, color: COLOR.ink, flex: 1 }}>{children}</T>
      {aside}
    </View>
  );
}

export function StatTile({ value, label, color, soft, last }: { value: string | number; label: string; color: string; soft?: string; last?: boolean }) {
  return (
    <View style={{ flex: 1, backgroundColor: soft ?? COLOR.white, borderColor: COLOR.line, borderWidth: 0.75, borderRadius: 8, paddingVertical: 9, paddingHorizontal: 9, marginRight: last ? 0 : 7 }}>
      <T style={{ fontSize: 22, fontWeight: 700, color, lineHeight: 1.1 }}>{value}</T>
      <Caps style={{ marginTop: 4 }}>{label}</Caps>
    </View>
  );
}

/** A thin stacked bar: green for passed, amber for warnings, red for failed, grey for the rest. */
export function SplitBar({ parts, height = 8 }: { parts: { value: number; color: string }[]; height?: number }) {
  const total = parts.reduce((n, p) => n + p.value, 0);
  return (
    <View style={{ flexDirection: 'row', height, borderRadius: height / 2, backgroundColor: COLOR.line, overflow: 'hidden' }}>
      {total > 0 && parts.filter((p) => p.value > 0).map((p, i) => <View key={i} style={{ width: `${(p.value / total) * 100}%`, backgroundColor: p.color }} />)}
    </View>
  );
}

// ---- health dial -----------------------------------------------------------------------------------------------

const G = { cx: 100, cy: 100, r: 66, w: 17, sweep: 240 };
const angleOf = (v: number) => -G.sweep / 2 + (v / 100) * G.sweep;
const at = (deg: number, r = G.r): [number, number] => [G.cx + r * Math.sin((deg * Math.PI) / 180), G.cy - r * Math.cos((deg * Math.PI) / 180)];
const arc = (from: number, to: number) => {
  const [x1, y1] = at(from), [x2, y2] = at(to);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${G.r} ${G.r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
};

/** The health score dial of the analysis page (240 degrees, four bands, a needle), with the score and its band under it. */
export function HealthDial({ score }: { score: number }) {
  const band = healthBand(score);
  const a = angleOf(score);
  const tip = at(a, G.r + G.w / 2 - 1);
  const l = at(a - 90, 5.5), r = at(a + 90, 5.5);
  return (
    <View style={{ alignItems: 'center' }}>
      <Svg width={170} height={128} viewBox="0 0 200 150">
        {HEALTH_BANDS.map((b) => <Path key={b.label} d={arc(angleOf(b.from) + 0.9, angleOf(b.to) - 0.9)} stroke={b.color} strokeWidth={G.w} fill="none" />)}
        <Polygon points={`${tip[0].toFixed(2)},${tip[1].toFixed(2)} ${l[0].toFixed(2)},${l[1].toFixed(2)} ${r[0].toFixed(2)},${r[1].toFixed(2)}`} fill={COLOR.ink} />
        <Circle cx={G.cx} cy={G.cy} r={11} fill={band.color} />
        <Circle cx={G.cx} cy={G.cy} r={3.6} fill="#ffffff" />
      </Svg>
      <T style={{ fontSize: 34, fontWeight: 700, color: band.color, lineHeight: 1, marginTop: -26 }}>{score}</T>
      <T style={{ fontSize: FONT_SIZE.small, fontWeight: 700, color: band.color, marginTop: 3, letterSpacing: 1, textTransform: 'uppercase' }}>{band.name}</T>
    </View>
  );
}

/** Poor / Average / Good / Best with their score ranges; the band the score is in is bold. */
export function BandLegend({ score }: { score: number }) {
  const current = healthBand(score).label;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 8, width: 150 }}>
      {HEALTH_BANDS.map((b) => (
        <View key={b.label} style={{ width: '50%', flexDirection: 'row', alignItems: 'center', marginTop: 3, paddingLeft: 8 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: b.color, marginRight: 4 }} />
          <T style={{ fontSize: 7, color: b.label === current ? COLOR.ink : COLOR.muted, fontWeight: b.label === current ? 700 : 400 }}>{b.name} {b.from}–{b.to === 100 ? 100 : b.to - 1}</T>
        </View>
      ))}
    </View>
  );
}

// ---- page chrome -----------------------------------------------------------------------------------------------

export function Logo({ height = 17 }: { height?: number }) {
  return <Image src={LOGO_PNG} style={{ height, width: (height * 154) / 30 }} />;
}

/** The brand row at the top of the first page. */
export function BrandRow({ label }: { label: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: -30, paddingBottom: 10, borderBottomColor: COLOR.line, borderBottomWidth: 1 }}>
      <Logo height={19} />
      <Caps style={{ color: COLOR.brand }}>{label}</Caps>
    </View>
  );
}

/** Running header of every page after the first (fixed: repeats). */
export function RunningHeader({ right }: { right: string }) {
  return (
    <View fixed render={({ pageNumber }) => (pageNumber > 1 ? (
      <View style={{ position: 'absolute', top: -34, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingBottom: 7, borderBottomColor: COLOR.line, borderBottomWidth: 0.75 }}>
        <Logo height={13} />
        <T style={{ fontSize: FONT_SIZE.tiny + 0.5, color: COLOR.muted }}>{pdfText(right, 90)}</T>
      </View>
    ) : null)} />
  );
}

/**
 * Fixed footer on every page, with "Page X of Y". The box heights are set on purpose: without them @react-pdf/renderer 4.9
 * crashes ("unsupported number") on documents of about six pages or more, when a `render` text sits in an auto-sized fixed view.
 * downloads.test.ts renders a 700-URL run to keep this from coming back.
 */
export function Footer({ left, site }: { left: string; site: string }) {
  return (
    <View fixed style={{ position: 'absolute', bottom: 22, left: PAGE.marginX, right: PAGE.marginX, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', height: 20, paddingTop: 7, borderTopColor: COLOR.line, borderTopWidth: 0.75 }}>
      <T style={{ fontSize: FONT_SIZE.tiny + 0.5, color: COLOR.muted }}>
        <Link src={site} style={{ color: COLOR.brand, textDecoration: 'none', fontWeight: 600 }}>Webqa</Link>
        {'  ·  '}{pdfText(left, 100)}
      </T>
      <View style={{ width: 90, height: 11 }}>
        {/* A plain Text without lineHeight: react-pdf 4.9 silently drops a `render` text that has one (T sets 1.45). */}
        <Text style={{ fontFamily: FONT_STACK, fontSize: FONT_SIZE.tiny + 0.5, color: COLOR.muted, textAlign: 'right' }} render={({ pageNumber, totalPages }: { pageNumber: number; totalPages: number }) => `Page ${pageNumber} of ${totalPages}`} />
      </View>
    </View>
  );
}

// ---- the card of one test result ---------------------------------------------------------------------------------

type CardProps = {
  check: ExportCheck;
  /** The card's heading: the test's name (analysis) or the URL (tool run). */
  title: string;
  /** Makes the heading a link, e.g. to the tested URL. */
  href?: string;
  /** A small number before the heading ("3"). */
  index?: number;
  /** The page's address, for the Google preview. */
  pageUrl: string;
  /** Show "Chosen acceptance criteria" (the tool PDF shows them once, in the summary). */
  showCriteria?: boolean;
  id?: string;
  /** Leave out what the table above already shows (the main finding, the chips, the Google preview): for runs with many URLs. */
  compact?: boolean;
  /** Allow the card to split across pages. Default: only cards with list tables split; the rest move whole to the next page. */
  splittable?: boolean;
};

const label = (text: string) => <Caps style={{ marginBottom: 4 }}>{text}</Caps>;

function Preview({ check, pageUrl }: { check: ExportCheck; pageUrl: string }) {
  const p = check.preview;
  if (!p) return null;
  const title = pdfText(p.title || 'No title', 100);
  const description = pdfText(p.description || 'No description', 210);
  // Right-to-left text is right-aligned (as Google does) and needs more line height for its marks.
  const side = (s: string) => (isRtl(s) ? { textAlign: 'right', lineHeight: 1.7 } : {});
  return (
    <View wrap={false} style={{ marginTop: 9 }}>
      {label('How it looks on Google')}
      <View style={{ backgroundColor: COLOR.white, borderColor: COLOR.line, borderWidth: 0.75, borderRadius: 6, paddingTop: 8, paddingBottom: 9, paddingHorizontal: 11 }}>
        <T style={{ fontSize: 7.5, color: '#202124', lineHeight: 1.3 }}>{pdfText(p.siteName || shortUrl(pageUrl), 60)}</T>
        <T style={{ fontSize: 7, color: '#4d5156', lineHeight: 1.3 }}>{breakable(shortUrl(pageUrl, 90))}</T>
        <T style={[{ fontSize: 12, color: '#1a0dab', marginTop: 2, lineHeight: 1.25 }, side(title)]}>{title}</T>
        <T style={[{ fontSize: 8.5, color: '#4d5156', marginTop: 2, lineHeight: 1.4 }, side(description)]}>{description}</T>
      </View>
    </View>
  );
}

export function CheckCard({ check, title, href, index, pageUrl, showCriteria = true, id, compact = false, splittable }: CardProps) {
  const s = STATUS[check.status];
  const [main, ...rest] = check.fields;
  const chips = compact ? [] : rest.filter((f) => f.value !== null && f.value !== '');
  const lines = check.results;
  const criteria = showCriteria ? check.criteria : [];
  return (
    // A card is kept whole on one page (it moves to the next page rather than splitting); only a card with a long
    // list table may split, and then the table's header row repeats.
    <View id={id} wrap={splittable ?? check.tables.length > 0} style={{ borderColor: COLOR.line, borderWidth: 0.75, borderLeftColor: s.main, borderLeftWidth: 3, borderRadius: 7, marginBottom: 12, backgroundColor: COLOR.white }}>
      <View wrap={false} style={{ paddingTop: 11, paddingHorizontal: 14, paddingBottom: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <StatusIcon status={check.status} size={14} />
          <View style={{ flex: 1, marginLeft: 8, marginRight: 8, flexDirection: 'row' }}>
            {index !== undefined && <T style={{ fontSize: FONT_SIZE.h3, fontWeight: 700, color: COLOR.muted, marginRight: 6 }}>{index}.</T>}
            <T style={{ fontSize: FONT_SIZE.h3 + 0.5, fontWeight: 700, color: COLOR.ink, flex: 1 }}>
              {href ? <Link src={href} style={{ color: COLOR.ink, textDecoration: 'none' }}>{breakable(title)}</Link> : pdfText(title, 200)}
            </T>
          </View>
          <Pill status={check.status} />
        </View>
        <T style={{ marginTop: 6 }}>{pdfText(check.message, 400)}</T>
        {main && !compact && (
          <View style={{ marginTop: 9 }}>
            {label(main.label)}
            <View style={{ backgroundColor: COLOR.page, borderLeftColor: COLOR.brandLine, borderLeftWidth: 2.5, borderRadius: 3, paddingVertical: 7, paddingHorizontal: 10 }}>
              {main.value !== null && main.value !== ''
                ? <Content style={{ color: COLOR.ink, fontSize: 10 }}>{String(main.value)}</Content>
                : <T style={{ color: COLOR.muted, fontStyle: 'normal' }}>Nothing found on this page.</T>}
            </View>
          </View>
        )}
        {chips.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {chips.map((f) => <Chip key={f.label} label={f.label} value={String(f.value)} bad={f.status === 'fail'} />)}
          </View>
        )}
      </View>

      <View style={{ paddingHorizontal: 14, paddingBottom: 12 }}>
        {!compact && <Preview check={check} pageUrl={pageUrl} />}

        {(lines.length > 0 || criteria.length > 0) && (
          <View wrap={false} style={{ flexDirection: 'row', marginTop: 11 }}>
            {lines.length > 0 && (
              <View style={{ flex: 1.25, marginRight: criteria.length ? 14 : 0 }}>
                {label('Test results')}
                {lines.map((l, i) => (
                  <View key={i} style={{ flexDirection: 'row', marginTop: i ? 3.5 : 0 }}>
                    <View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: DOT[l.status], marginTop: 4.2, marginRight: 7 }} />
                    <View style={{ flex: 1 }}><T style={{ fontSize: FONT_SIZE.small }}>{pdfText(l.text, 500)}</T></View>
                  </View>
                ))}
              </View>
            )}
            {criteria.length > 0 && (
              <View style={{ flex: 1, backgroundColor: COLOR.page, borderRadius: 5, paddingVertical: 8, paddingHorizontal: 10 }}>
                {label('Chosen acceptance criteria')}
                {criteria.map((c, i) => (
                  <View key={i} style={{ marginTop: i ? 4.5 : 0 }}>
                    <T style={{ fontSize: FONT_SIZE.small, fontWeight: 600, color: c.off ? COLOR.muted : COLOR.ink, lineHeight: 1.3 }}>
                      {pdfText(c.name)}{c.note ? <T style={{ fontSize: 7, fontWeight: 400, color: COLOR.muted }}>{`   ${pdfText(c.note)}`}</T> : null}
                    </T>
                    <T style={{ fontSize: FONT_SIZE.small, color: c.off ? COLOR.muted : COLOR.body, lineHeight: 1.3 }}>{pdfText(c.value, 300)}</T>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {check.tables.map((t) => <DataTable key={t.title} title={t.title} columns={t.columns} rows={t.rows} />)}

        {check.actions.length > 0 && (
          <View style={{ marginTop: 11, backgroundColor: COLOR.brandSoft, borderLeftColor: COLOR.brand, borderLeftWidth: 2.5, borderRadius: 3, paddingTop: 8, paddingBottom: 9, paddingHorizontal: 11 }}>
            <Caps style={{ color: COLOR.brand }}>How to fix this</Caps>
            {check.actions.map((a, i) => <Bullet key={i}>{pdfText(a, 700)}</Bullet>)}
          </View>
        )}
      </View>
    </View>
  );
}

/** A list-shaped finding: a small table (every row is kept whole; the header repeats on a new page). */
export function DataTable({ title, columns, rows }: { title: string; columns: string[]; rows: (string | number | null)[][] }) {
  const widths = columns.map((c, i) => Math.min(60, Math.max(8, c.length, ...rows.slice(0, 50).map((r) => String(r[i] ?? '').length))));
  const total = widths.reduce((a, b) => a + b, 0);
  return (
    <View style={{ marginTop: 11 }}>
      {label(title)}
      <View fixed style={{ flexDirection: 'row', backgroundColor: COLOR.brand, borderTopLeftRadius: 3, borderTopRightRadius: 3 }}>
        {columns.map((c, i) => <View key={i} style={{ width: `${(widths[i] / total) * 100}%`, padding: 5 }}><T style={{ fontSize: FONT_SIZE.tiny + 0.5, fontWeight: 700, color: COLOR.white }}>{pdfText(c, 60)}</T></View>)}
      </View>
      {rows.map((r, ri) => (
        <View key={ri} wrap={false} style={{ flexDirection: 'row', backgroundColor: ri % 2 ? COLOR.page : COLOR.white, borderBottomColor: COLOR.line, borderBottomWidth: 0.5 }}>
          {columns.map((_, i) => <View key={i} style={{ width: `${(widths[i] / total) * 100}%`, padding: 5 }}><T style={{ fontSize: FONT_SIZE.small }}>{breakable(String(r[i] ?? ''))}</T></View>)}
        </View>
      ))}
    </View>
  );
}
