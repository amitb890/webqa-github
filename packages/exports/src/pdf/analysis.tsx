// The analysis report as a PDF (A4, portrait):
//   page 1   brand row, title block, summary (health dial, counts, bar), a table of the categories, "needs attention" list
//   next     one card per test, grouped by category (what was found, the Google preview, test results, criteria, how to fix)
//   last     the action items as one checklist, and a note on how the score works
// Everything is built from the ExportDocument, so a new test appears here without any change to this file.
import { Document, Link, Page, View } from '@react-pdf/renderer';
import type { AnalysisDocument } from '../model.ts';
import { formatDateTime, hostOf } from '../format.ts';
import { BandLegend, BrandRow, Bullet, Caps, CheckCard, Footer, HealthDial, Pill, RunningHeader, SectionTitle, SplitBar, StatTile, StatusIcon, T } from './components.tsx';
import { breakable, pdfText } from './text.ts';
import { COLOR, FONT_SIZE, PAGE, STATUS } from './theme.ts';
import { FONT_STACK } from './fonts.ts';

const originOf = (link: string) => { try { return new URL(link).origin; } catch { return 'https://webqa.co'; } };

export function AnalysisPdf({ doc }: { doc: AnalysisDocument }) {
  const site = originOf(doc.link);
  const host = hostOf(doc.url);
  const checks = doc.groups.flatMap((g) => g.checks.map((c) => ({ ...c, group: g.label })));
  const attention = checks.filter((c) => c.status === 'fail' || c.status === 'warn').sort((a, b) => Number(b.status === 'fail') - Number(a.status === 'fail'));
  const { counts } = doc;
  const scoreNote = `${counts.pass} of ${counts.total} tests passed`;

  return (
    <Document title={`Webqa analysis report: ${host}`} author="Webqa" creator="Webqa" producer="Webqa" subject={`Website analysis of ${doc.url}`} keywords="SEO, website audit, Webqa" language="en">
      <Page size="A4" style={{ fontFamily: FONT_STACK, paddingTop: PAGE.top, paddingBottom: PAGE.bottom, paddingHorizontal: PAGE.marginX, backgroundColor: COLOR.white }}>
        <RunningHeader right={`Analysis report · ${host}`} />
        <Footer left={`${host} · ${formatDateTime(doc.testedAt)}`} site={site} />

        <BrandRow label="Analysis report" />

        {/* title block */}
        <View style={{ marginTop: 18 }}>
          <Caps style={{ color: COLOR.brand }}>Website analysis</Caps>
          <T style={{ fontSize: FONT_SIZE.h1, fontWeight: 700, color: COLOR.ink, lineHeight: 1.2, marginTop: 3 }}>{pdfText(host, 120)}</T>
          <T style={{ marginTop: 3, color: COLOR.brand }}>
            <Link src={doc.url} style={{ color: COLOR.brand, textDecoration: 'none' }}>{breakable(doc.url)}</Link>
          </T>
          <T style={{ marginTop: 5, fontSize: FONT_SIZE.small, color: COLOR.muted }}>
            Tested {formatDateTime(doc.testedAt)}
            {doc.redirectedFrom ? `   ·   Redirected from ${pdfText(doc.redirectedFrom, 90)}` : ''}
          </T>
        </View>

        {/* summary card */}
        <View wrap={false} style={{ marginTop: 16, flexDirection: 'row', backgroundColor: COLOR.page, borderColor: COLOR.line, borderWidth: 0.75, borderRadius: 10, padding: 16 }}>
          <View style={{ width: 190, alignItems: 'center', justifyContent: 'center', marginRight: 14 }}>
            <HealthDial score={doc.score} />
            <BandLegend score={doc.score} />
          </View>
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <T style={{ fontSize: FONT_SIZE.h3 + 1, fontWeight: 700, color: COLOR.ink }}>Health score</T>
            <T style={{ marginTop: 2, marginBottom: 11 }}>{scoreNote}. The score is the share of tests the page passed.</T>
            <View style={{ flexDirection: 'row' }}>
              <StatTile value={counts.total} label="Tests" color={COLOR.ink} />
              <StatTile value={counts.pass} label="Passed" color={STATUS.pass.main} soft={STATUS.pass.soft} />
              <StatTile value={counts.warn} label="Warnings" color={STATUS.warn.main} soft={STATUS.warn.soft} />
              <StatTile value={counts.fail} label="Failed" color={STATUS.fail.main} soft={STATUS.fail.soft} last />
            </View>
            <View style={{ marginTop: 12 }}>
              <SplitBar parts={[{ value: counts.pass, color: STATUS.pass.main }, { value: counts.warn, color: STATUS.warn.main }, { value: counts.fail, color: STATUS.fail.main }]} />
            </View>
          </View>
        </View>

        {/* needs attention, or the good news */}
        {attention.length > 0 ? (
          <>
            <SectionTitle aside={<Pill status="fail" label={`${attention.length} to fix`} />}>Needs your attention</SectionTitle>
            {attention.map((c) => (
              <View key={c.key} wrap={false} style={{ flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 6, borderBottomColor: COLOR.line, borderBottomWidth: 0.5 }}>
                <View style={{ marginTop: 1.5 }}><StatusIcon status={c.status} size={12} /></View>
                <View style={{ flex: 1, marginLeft: 8 }}>
                  <T style={{ fontWeight: 700, color: COLOR.ink }}>
                    <Link src={`#test-${c.key}`} style={{ color: COLOR.ink, textDecoration: 'none' }}>{pdfText(c.label)}</Link>
                    <T style={{ fontWeight: 400, fontSize: FONT_SIZE.small, color: COLOR.muted }}>{`   ${pdfText(c.group)}`}</T>
                  </T>
                  <T style={{ fontSize: FONT_SIZE.small }}>{pdfText(c.message, 300)}</T>
                </View>
              </View>
            ))}
          </>
        ) : (
          <View wrap={false} style={{ marginTop: 18, flexDirection: 'row', alignItems: 'center', backgroundColor: STATUS.pass.soft, borderColor: STATUS.pass.border, borderWidth: 0.75, borderRadius: 7, padding: 11 }}>
            <StatusIcon status="pass" size={16} />
            <T style={{ marginLeft: 9, color: STATUS.pass.main, fontWeight: 600 }}>Every test passed. Nothing to fix.</T>
          </View>
        )}

        {/* every test at a glance, by category */}
        <SectionTitle>All tests</SectionTitle>
        {doc.groups.map((g) => (
          <View key={g.label} style={{ marginBottom: 10, borderColor: COLOR.line, borderWidth: 0.75, borderRadius: 7 }}>
            <View wrap={false} style={{ paddingTop: 8, paddingBottom: 7, paddingHorizontal: 12, backgroundColor: COLOR.page, borderTopLeftRadius: 7, borderTopRightRadius: 7, borderBottomColor: COLOR.line, borderBottomWidth: 0.75 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <T style={{ flex: 1, fontWeight: 700, color: COLOR.ink }}>{pdfText(g.label)}</T>
                <T style={{ fontSize: FONT_SIZE.small, color: COLOR.muted }}>{g.passed} of {g.checks.length} passed</T>
              </View>
              <View style={{ marginTop: 5 }}>
                <SplitBar height={5} parts={[
                  { value: g.checks.filter((c) => c.status === 'pass').length, color: STATUS.pass.main },
                  { value: g.checks.filter((c) => c.status === 'warn').length, color: STATUS.warn.main },
                  { value: g.checks.filter((c) => c.status === 'fail').length, color: STATUS.fail.main },
                ]} />
              </View>
            </View>
            {g.checks.map((c, i) => (
              <View key={c.key} wrap={false} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6, paddingHorizontal: 12, borderTopColor: COLOR.line, borderTopWidth: i ? 0.5 : 0 }}>
                <StatusIcon status={c.status} size={12} />
                <T style={{ flex: 1, marginLeft: 8, fontWeight: 600, color: COLOR.ink }}>
                  <Link src={`#test-${c.key}`} style={{ color: COLOR.ink, textDecoration: 'none' }}>{pdfText(c.label)}</Link>
                </T>
                <Pill status={c.status} />
              </View>
            ))}
          </View>
        ))}

        {/* every test */}
        {doc.groups.map((g) => {
          const [first, ...rest] = g.checks;
          const card = (c: (typeof g.checks)[number]) => <CheckCard key={c.key} id={`test-${c.key}`} check={c} title={c.label} pageUrl={doc.url} />;
          return (
            <View key={g.label}>
              {/* The category title and its first card stay together (a title is never alone at the bottom of a page). */}
              <View wrap={false}>
                <SectionTitle aside={<T style={{ fontSize: FONT_SIZE.small, color: COLOR.muted }}>{g.passed} of {g.checks.length} passed</T>}>{g.label}</SectionTitle>
                {first && card(first)}
              </View>
              {rest.map(card)}
            </View>
          );
        })}

        {/* action items */}
        {doc.actions.length > 0 && (
          <>
            <SectionTitle>Action items</SectionTitle>
            <T style={{ marginBottom: 6 }}>Everything to fix, failed tests first. Tick them off as you go.</T>
            {doc.actions.map((a, i) => (
              <View key={a.label} wrap={false} style={{ marginTop: 8, borderColor: COLOR.line, borderWidth: 0.75, borderLeftColor: STATUS[a.status].main, borderLeftWidth: 3, borderRadius: 6, paddingTop: 8, paddingBottom: 9, paddingHorizontal: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: COLOR.brand, alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
                    <T style={{ fontSize: 8, fontWeight: 700, color: COLOR.white, lineHeight: 1 }}>{i + 1}</T>
                  </View>
                  <T style={{ flex: 1, fontWeight: 700, color: COLOR.ink }}>{pdfText(a.label)}</T>
                  <Pill status={a.status} />
                </View>
                {a.items.map((item, j) => <Bullet key={j} check color={STATUS[a.status].main}>{pdfText(item, 700)}</Bullet>)}
              </View>
            ))}
          </>
        )}

        <View wrap={false} style={{ marginTop: 20, backgroundColor: COLOR.brandSoft, borderRadius: 7, padding: 12 }}>
          <Caps style={{ color: COLOR.brand }}>About this report</Caps>
          <T style={{ marginTop: 4, fontSize: FONT_SIZE.small }}>
            Each test checks one thing on the page against rules you can change. The health score is the share of tests that passed. See the full, always up to date report at{' '}
            <Link src={doc.link} style={{ color: COLOR.brand }}>{breakable(doc.link)}</Link>
          </T>
        </View>
      </Page>
    </Document>
  );
}
