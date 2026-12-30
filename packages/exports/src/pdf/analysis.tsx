// The analysis report as a PDF (A4, portrait), drawn after Amit's approved design (Design/pdf-report/sample.pdf, 2026-12-17;
// rules in Context/changes/2026-12-17-pdf-report-design.md):
//   page 1   cover: "Webpage audit report", the tested URL, date of test, link to the online report, "Prepared by" + logo
//   page 2   summary: URL tested, date, a short text summary, then one "Test results" table per category
//   next     one page per test: a light blue band with the test's name and result, what was found, the Google preview
//            (title / description tests), one rules table (rule, what we check, what we found, result), how to fix
//   last     "About this report"
// Every page but the cover has the same footer: "Webpage audit report", "Page N", "<site>, <date>".
// Everything is built from the ExportDocument, so a new test appears here without any change to this file.
import type { ReactNode } from 'react';
import { Defs, Document, G, Image, Link, LinearGradient, Page, Path, Rect, Stop, Svg, Text, View } from '@react-pdf/renderer';
import { FONT_STACK } from './fonts.ts';
import type { AnalysisDocument, ExportCheck, ResultStatus, RuleRow } from '../model.ts';
import { formatDate, hostOf } from '../format.ts';
import { StatusIcon, T } from './components.tsx';
import { LOGO_PNG } from './assets.generated.ts';
import { breakable, isRtl, pdfText, shortUrl } from './text.ts';
import { STATUS } from './theme.ts';

/** The design's colours (Design/pdf-report/report.css). */
const C = {
  ink: '#1a2233',
  body: '#434c60',
  muted: '#56617a',
  line: '#dfe6f2',
  rowLine: '#e6ebf4',
  band: '#dce8fd',
  cover: '#eff4fd',
  link: '#1e5fc2',
  pass: '#33790f',
};
/** Medium weight in the design (Circular Std 500); the embedded Inter has 400, 600 and 700. */
const MEDIUM = 600;
const X = 40; // side margin
const RESULT_COLOR: Record<ResultStatus | 'not-checked', string> = {
  pass: C.pass, warn: STATUS.warn.main, fail: STATUS.fail.main, 'not-tested': STATUS['not-tested'].main, 'not-checked': STATUS['not-tested'].main,
};
const RESULT_TEXT: Record<ResultStatus | 'not-checked', string> = { pass: 'Pass', warn: 'Warning', fail: 'Fail', 'not-tested': 'Not tested', 'not-checked': 'Not checked' };

/** Sentence case, as in the design ("Meta Title" -> "Meta title"); words in capitals (SEO, H1, SSL) stay as they are. */
const sentence = (s: string) => s.split(' ').map((w, i) => (i === 0 || /^[^a-z]*$/.test(w) && /[A-Z]{2}|\d/.test(w) ? w : w.toLowerCase())).join(' ');
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

// ---- small pieces ----------------------------------------------------------------------------------------------

/** "✓ Pass" in green, "! Warning" in amber, "✕ Fail" in red. */
function Result({ status, size = 9.5 }: { status: ResultStatus | 'not-checked'; size?: number }) {
  const color = RESULT_COLOR[status];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' }}>
      {status === 'not-checked' ? null : <StatusIcon status={status} size={size + 1.5} />}
      <T style={{ marginLeft: 5, fontSize: size, fontWeight: MEDIUM, color, lineHeight: 1.2 }}>{RESULT_TEXT[status]}</T>
    </View>
  );
}

const H3 = ({ children, first }: { children: ReactNode; first?: boolean }) => (
  <T style={{ fontSize: 11.5, fontWeight: MEDIUM, color: C.ink, marginTop: first ? 0 : 16, marginBottom: 6 }}>{children}</T>
);

const Box = ({ children }: { children: ReactNode }) => (
  <View wrap={false} style={{ borderColor: C.line, borderWidth: 0.75, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 12 }}>{children}</View>
);

type Col = { width: string; right?: boolean };

/** The design's table: thin border, rounded corners, a light blue header row, thin lines between rows. */
function Table({ head, cols, rows, size = 9.5, pad = 6.5 }: { head: ReactNode[]; cols: Col[]; rows: ReactNode[][]; size?: number; pad?: number }) {
  const cell = (c: ReactNode, i: number, isHead: boolean, first: boolean) => (
    <View key={i} style={{ width: cols[i].width, paddingHorizontal: i === 0 ? 0 : 6, alignItems: cols[i].right ? 'flex-end' : 'flex-start', justifyContent: 'center' }}>
      {typeof c === 'string' || typeof c === 'number'
        ? <T style={{ fontSize: size, lineHeight: 1.35, textAlign: cols[i].right ? 'right' : 'left', color: isHead || first ? C.ink : C.body, fontWeight: isHead || first ? MEDIUM : 400 }}>{c}</T>
        : c}
    </View>
  );
  return (
    <View style={{ borderColor: C.line, borderWidth: 0.75, borderRadius: 8 }}>
      <View wrap={false} style={{ flexDirection: 'row', backgroundColor: C.band, borderTopLeftRadius: 7.5, borderTopRightRadius: 7.5, paddingVertical: pad - 0.5, paddingHorizontal: 12 }}>
        {head.map((h, i) => cell(h, i, true, false))}
      </View>
      {rows.map((r, ri) => (
        <View key={ri} wrap={false} style={{ flexDirection: 'row', paddingVertical: pad, paddingHorizontal: 12, borderTopColor: C.rowLine, borderTopWidth: 0.75 }}>
          {r.map((c, i) => cell(c, i, false, i === 0))}
        </View>
      ))}
    </View>
  );
}

/** The footer of every page but the cover. Fixed box sizes on purpose (see Footer in components.tsx: a react-pdf crash). */
function Footer({ right }: { right: string }) {
  const text = { fontFamily: FONT_STACK, fontSize: 9, color: C.muted, lineHeight: 1.2 };
  return (
    <>
      <View fixed style={{ position: 'absolute', left: X, right: X, bottom: 21.5, height: 22, paddingTop: 8, borderTopColor: C.line, borderTopWidth: 0.75, flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={text}>Webpage audit report</Text>
        <Text style={text}>{pdfText(right, 80)}</Text>
      </View>
      {/* The page number is a text of its own, placed on the page (a render text inside a fixed row is not drawn). */}
      {/* No lineHeight on it: react-pdf 4.9 silently drops a `render` text that has one. */}
      <Text fixed style={{ fontFamily: FONT_STACK, fontSize: 9, color: C.muted, position: 'absolute', left: 0, right: 0, top: 807.1, textAlign: 'center' }} render={({ pageNumber }) => `Page ${pageNumber}`} />
    </>
  );
}

/** A page with the footer; `band` puts the test's name (and result) in a light blue band at the very top, edge to edge. */
function ReportPage({ children, footer, band, id }: { children: ReactNode; footer: string; band?: { title: string; status?: ResultStatus }; id?: string }) {
  return (
    <Page size="A4" style={{ paddingTop: band ? 0 : 48, paddingBottom: 64, paddingHorizontal: X, backgroundColor: '#ffffff' }}>
      <Footer right={footer} />
      {band && (
        <View id={id} style={{ marginHorizontal: -X, marginBottom: 16, paddingVertical: 15, paddingHorizontal: X, backgroundColor: C.band, flexDirection: 'row', alignItems: 'center' }}>
          <T style={{ flex: 1, fontSize: 18, fontWeight: MEDIUM, color: C.ink, lineHeight: 1.25 }}>{pdfText(band.title, 120)}</T>
          {band.status && <Result status={band.status} size={10.5} />}
        </View>
      )}
      {children}
    </Page>
  );
}

// ---- cover -----------------------------------------------------------------------------------------------------

function Cover({ doc, date }: { doc: AnalysisDocument; date: string }) {
  const long = doc.url.length > 60;
  const grey = { fontSize: 12, color: C.muted, lineHeight: 1.45 };
  return (
    <Page size="A4" style={{ backgroundColor: '#ffffff' }}>
      {/* The big "W" in the background, the blue bar at the top and the white strip at the bottom (cover.html). */}
      <Svg style={{ position: 'absolute', left: 0, top: 0, width: 595.28, height: 841 }} viewBox="0 0 595.28 841.89">
        <Defs>
          <LinearGradient id="wa" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={C.cover} />
            <Stop offset="1" stopColor="#ffffff" />
          </LinearGradient>
          <LinearGradient id="wb" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={C.cover} />
            <Stop offset="1" stopColor="#b9d0f8" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="596" height="758" fill={C.cover} />
        <G transform="translate(-88 -370.6) scale(1.45)">
          <Path fill="url(#wb)" d="M337 518 398 668 466 468H530L430 778H370L300 608Z" />
          <Path fill="url(#wa)" d="M82 518H149L200 668 262 518H337L229 778H168Z" />
        </G>
        <Rect x="0" y="757.5" width="596" height="85" fill="#ffffff" />
        <Rect x="0" y="0" width="437" height="8" fill="#3b7cec" />
      </Svg>

      <View style={{ position: 'absolute', left: X, right: X, top: 112 }}>
        <T style={{ fontSize: 42, lineHeight: 1.1, fontWeight: MEDIUM, color: C.ink, letterSpacing: -0.8, marginBottom: 22 }}>Webpage audit report</T>
        <Link src={doc.url} style={{ textDecoration: 'none', marginBottom: 12 }}>
          <T style={{ fontSize: long ? 14 : 19, lineHeight: 1.45, color: C.link }}>{breakable(doc.url)}</T>
        </Link>
        <T style={grey}><T style={[grey, { fontWeight: 700 }]}>Date of test</T> - {date}</T>
        <T style={[grey, { marginTop: 6 }]}>
          <T style={[grey, { fontWeight: 700 }]}>Test URL</T> - <Link src={doc.link} style={{ color: C.muted, textDecoration: 'none' }}>{breakable(doc.link)}</Link>
        </T>
      </View>

      <View style={{ position: 'absolute', left: X, right: X, bottom: 0, height: 84, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' }}>
        <T style={{ fontSize: 10, color: C.muted, marginRight: 8 }}>Prepared by</T>
        <Link src="https://webqa.co/"><Image src={LOGO_PNG} style={{ width: 66, height: (66 * 30) / 154 }} /></Link>
      </View>
    </Page>
  );
}

// ---- summary ---------------------------------------------------------------------------------------------------

/** The text block of the summary page: what ran and how it went, then the redirect if there was one. */
export function summaryText(doc: AnalysisDocument): string[] {
  const { total, pass, warn, fail } = doc.counts;
  if (!total) return ['No tests ran on this page.'];
  const kind = doc.groups.length === 1 ? `${doc.groups[0].label} ` : '';
  const ran = `We ran ${total} ${kind}${total === 1 ? 'test' : 'tests'} on this page`;
  const out: string[] = [];
  if (pass === total) {
    const all = total === 1 ? 'and it passed' : total === 2 ? 'and it passed both' : 'and it passed all of them';
    out.push(`${ran} ${all}. There were no warnings or failures, so there is nothing to fix.`);
  } else {
    const parts = [pass && `${pass} passed`, warn && `${plural(warn, 'warning')}`, fail && `${fail} failed`].filter(Boolean) as string[];
    const every = total === 1 ? 'it' : total === 2 ? 'both' : `all ${total}`;
    const list = parts.length > 1 ? `: ${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
      : fail ? ` and ${every} failed` : ` and ${every} gave a warning`;
    const toFix = warn + fail;
    out.push(`${ran}${list}. The ${toFix === 1 ? 'test that did not pass has its own page' : 'tests that did not pass each have their own page'} after this one, with what we found and how to fix it.`);
  }
  if (doc.redirectedFrom) {
    out.push(`The test started at ${doc.redirectedFrom}, which redirected to ${doc.url}, so these results are for ${doc.url}.`);
  }
  return out.map((s) => pdfText(s, 2000));
}

function Summary({ doc, date }: { doc: AnalysisDocument; date: string }) {
  const meta = { fontSize: 11.5, lineHeight: 1.6, color: C.body };
  return (
    <>
      <T style={{ fontSize: 28, lineHeight: 1.15, fontWeight: MEDIUM, color: C.ink, letterSpacing: -0.5, marginBottom: 12 }}>Summary</T>
      <T style={meta}>URL tested - <Link src={doc.url} style={{ color: C.link, textDecoration: 'none' }}>{breakable(doc.url)}</Link></T>
      <T style={meta}>Date of test - {date}</T>
      <View style={{ marginTop: 20 }}>
        {summaryText(doc).map((p, i) => <T key={i} style={{ fontSize: 11, lineHeight: 1.55, color: C.body, marginTop: i ? 8 : 0 }}>{p}</T>)}
      </View>
      <T style={{ fontSize: 18, fontWeight: MEDIUM, color: C.ink, marginTop: 34, marginBottom: 12 }} minPresenceAhead={80}>Test results</T>
      {doc.groups.map((g) => (
        <View key={g.label} style={{ marginBottom: 12 }}>
          <Table
            size={10.5}
            pad={11}
            cols={[{ width: '27%' }, { width: '56%' }, { width: '17%', right: true }]}
            head={[pdfText(g.label), 'What we found', `${g.passed} of ${g.checks.length} passed`]}
            rows={g.checks.map((c) => [
              <Link key="l" src={`#test-${c.key}`} style={{ textDecoration: 'none' }}><T style={{ fontSize: 10.5, fontWeight: MEDIUM, color: C.ink, lineHeight: 1.35 }}>{pdfText(sentence(c.label))}</T></Link>,
              pdfText(c.summary, 300),
              <Result key="r" status={c.status} size={10.5} />,
            ])}
          />
        </View>
      ))}
    </>
  );
}

// ---- one test --------------------------------------------------------------------------------------------------

function Content({ text }: { text: string }) {
  const s = pdfText(text);
  return <T style={[{ fontSize: 10.5, lineHeight: 1.5, color: C.ink }, isRtl(s) ? { textAlign: 'right', lineHeight: 1.7 } : {}]}>{s}</T>;
}

function GooglePreview({ check, pageUrl }: { check: ExportCheck; pageUrl: string }) {
  const p = check.preview;
  if (!p) return null;
  const title = pdfText(p.title || 'No title', 100);
  const description = pdfText(p.description || 'No description', 210);
  const side = (s: string) => (isRtl(s) ? { textAlign: 'right' as const, lineHeight: 1.7 } : {});
  return (
    <>
      <H3>How it looks on Google</H3>
      <Box>
        <T style={{ fontSize: 8.5, color: '#202124', lineHeight: 1.35 }}>{pdfText(p.siteName || hostOf(pageUrl), 60)}</T>
        <T style={{ fontSize: 7.5, color: '#4d5156', lineHeight: 1.35 }}>{breakable(shortUrl(pageUrl, 90))}</T>
        <T style={[{ fontSize: 12.5, color: '#1a0dab', marginTop: 2, marginBottom: 1, lineHeight: 1.3 }, side(title)]}>{title}</T>
        <T style={[{ fontSize: 9, color: '#4d5156', lineHeight: 1.4 }, side(description)]}>{description}</T>
      </Box>
    </>
  );
}

function RulesTable({ rows }: { rows: RuleRow[] }) {
  const named = rows.some((r) => r.rule || r.check);
  const res = (r: RuleRow) => <Result key="r" status={r.status} />;
  if (!named) {
    return <Table cols={[{ width: '82%' }, { width: '18%', right: true }]} head={['What we found', 'Result']} rows={rows.map((r) => [pdfText(r.found, 500), res(r)])} />;
  }
  return (
    <Table
      cols={[{ width: '24%' }, { width: '36%' }, { width: '23%' }, { width: '17%', right: true }]}
      head={['Rule', 'What we check', 'What we found', 'Result']}
      rows={rows.map((r) => [pdfText(r.rule), pdfText(r.check, 300), breakable(pdfText(r.found, 500)), res(r)])}
    />
  );
}

function TestPage({ check, doc, footer }: { check: ExportCheck; doc: AnalysisDocument; footer: string }) {
  const [main] = check.fields;
  return (
    <ReportPage footer={footer} band={{ title: sentence(check.label), status: check.status }} id={`test-${check.key}`}>
      <T style={{ fontSize: 10, lineHeight: 1.5, color: C.body }}>{pdfText(check.message, 400)}</T>

      {main && (
        <>
          <H3>{pdfText(main.label)}</H3>
          <Box>
            {main.value !== null && main.value !== ''
              ? <Content text={String(main.value)} />
              : <T style={{ fontSize: 10.5, color: C.muted }}>Nothing found on this page.</T>}
          </Box>
        </>
      )}

      <GooglePreview check={check} pageUrl={doc.url} />

      {check.rows.length > 0 && (
        <View wrap={false}>
          <H3>Test results</H3>
          <RulesTable rows={check.rows} />
        </View>
      )}

      {check.tables.map((t) => (
        <View key={t.title}>
          <H3>{pdfText(t.title)}</H3>
          <Table
            size={8.5}
            pad={5}
            cols={t.columns.map(() => ({ width: `${100 / t.columns.length}%` }))}
            head={t.columns.map((c) => pdfText(c, 60))}
            rows={t.rows.map((r) => t.columns.map((_, i) => breakable(String(r[i] ?? ''))))}
          />
        </View>
      ))}

      {check.actions.length > 0 && (
        <View wrap={false}>
          <H3>How to fix this</H3>
          <Box>
            {check.actions.map((a, i) => (
              <View key={i} style={{ flexDirection: 'row', marginTop: i ? 5 : 0 }}>
                <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: C.link, marginTop: 5.5, marginRight: 8 }} />
                <View style={{ flex: 1 }}><T style={{ fontSize: 10, lineHeight: 1.5, color: C.body }}>{pdfText(a, 700)}</T></View>
              </View>
            ))}
          </Box>
        </View>
      )}
    </ReportPage>
  );
}

// ---- the document ----------------------------------------------------------------------------------------------

export function AnalysisPdf({ doc }: { doc: AnalysisDocument }) {
  const host = hostOf(doc.url);
  const date = formatDate(doc.testedAt);
  const footer = `${host}, ${date}`;
  const checks = doc.groups.flatMap((g) => g.checks);

  return (
    <Document title={`Webpage audit report: ${host}`} author="Webqa" creator="Webqa" producer="Webqa" subject={`Webpage audit report of ${doc.url}`} keywords="SEO, website audit, Webqa" language="en">
      <Cover doc={doc} date={date} />
      <ReportPage footer={footer}><Summary doc={doc} date={date} /></ReportPage>
      {checks.map((c) => <TestPage key={c.key} check={c} doc={doc} footer={footer} />)}
      <ReportPage footer={footer} band={{ title: 'About this report' }}>
        <T style={{ fontSize: 9.5, lineHeight: 1.55, color: C.body }}>
          Each test checks one thing on the page against rules you can change. See the full, always up to date report at{'\n'}
          <Link src={doc.link} style={{ color: C.link, textDecoration: 'none' }}>{breakable(doc.link)}</Link>
        </T>
      </ReportPage>
    </Document>
  );
}
