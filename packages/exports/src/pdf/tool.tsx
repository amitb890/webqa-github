// A tool run as a PDF (A4, landscape): the summary, the rules the run used, one table row per URL (the findings are the check's
// own field labels, so any test fits), then a card with the fix for every URL that did not pass.
// A very large run is cut (MAX_TABLE_ROWS / MAX_DETAIL_CARDS) with a note pointing to Excel / CSV, which hold everything.
import { Document, Link, Page, View } from '@react-pdf/renderer';
import type { ToolDocument } from '../model.ts';
import { formatDateTime, hostOf } from '../format.ts';
import { tabular } from '../tabular.ts';
import { BrandRow, Caps, CheckCard, Footer, Pill, RunningHeader, SectionTitle, SplitBar, StatTile, StatusIcon, T } from './components.tsx';
import { breakable, isRtl, pdfText, shortUrl } from './text.ts';
import { COLOR, FONT_SIZE, PAGE, STATUS } from './theme.ts';
import { FONT_STACK } from './fonts.ts';

export const MAX_TABLE_ROWS = 500;
export const MAX_DETAIL_CARDS = 60;

const originOf = (link: string | null) => { try { return link ? new URL(link).origin : 'https://webqa.co'; } catch { return 'https://webqa.co'; } };

export function ToolPdf({ doc }: { doc: ToolDocument }) {
  const site = originOf(doc.link);
  const { counts } = doc;
  const table = tabular(doc);
  // The PDF table leaves out Summary / Issues / Action items (the cards carry them) and the "#", which gets a narrow cell.
  const shown = table.columns.length - 3;
  const columns = table.columns.slice(0, shown);
  const weight = (c: (typeof columns)[number]) => (c.header === '#' ? 0.32 : c.kind === 'status' ? 1.05 : c.kind === 'url' ? 2.2 : c.kind === 'long' ? 2.4 : c.kind === 'number' ? 0.8 : 1.3);
  const totalWeight = columns.reduce((n, c) => n + weight(c), 0);
  const rows = table.rows.slice(0, MAX_TABLE_ROWS);
  const resultCol = columns.findIndex((c) => c.kind === 'status');
  const firstField = table.columns.findIndex((c) => c.header === (doc.columns[0] ?? ''));

  const toFix = doc.entries.filter((e) => e.check && e.check.status !== 'pass');
  const details = toFix.slice(0, MAX_DETAIL_CARDS);
  const single = doc.entries.length === 1 ? doc.entries[0] : null;
  const title = single ? hostOf(single.url) : `${counts.urls} URLs`;

  return (
    <Document title={`${doc.tool.heading}: ${title}`} author="Webqa" creator="Webqa" producer="Webqa" subject={`${doc.tool.heading} results`} keywords="SEO, website audit, Webqa" language="en">
      <Page size="A4" orientation="landscape" style={{ fontFamily: FONT_STACK, paddingTop: PAGE.top, paddingBottom: PAGE.bottom, paddingHorizontal: PAGE.marginX, backgroundColor: COLOR.white }}>
        <RunningHeader right={`${doc.tool.heading} · ${title}`} />
        <Footer left={`${doc.tool.heading} · ${formatDateTime(doc.testedAt)}`} site={site} />

        <BrandRow label={doc.tool.heading} />

        <View style={{ marginTop: 16, flexDirection: 'row' }}>
          <View style={{ flex: 1, marginRight: 16 }}>
            <Caps style={{ color: COLOR.brand }}>Free SEO tool</Caps>
            <T style={{ fontSize: FONT_SIZE.h1, fontWeight: 700, color: COLOR.ink, lineHeight: 1.2, marginTop: 3 }}>{pdfText(doc.tool.heading)}</T>
            <T style={{ marginTop: 4, fontSize: FONT_SIZE.small, color: COLOR.muted }}>
              {counts.urls === 1 ? '1 URL' : `${counts.urls} URLs`} tested {formatDateTime(doc.testedAt)}
            </T>
            {doc.link && (
              <T style={{ marginTop: 2, fontSize: FONT_SIZE.small }}>
                Saved result: <Link src={doc.link} style={{ color: COLOR.brand }}>{breakable(doc.link)}</Link>
              </T>
            )}
          </View>
          <View style={{ width: 400 }}>
            <View style={{ flexDirection: 'row' }}>
              <StatTile value={counts.urls} label="URLs" color={COLOR.ink} />
              <StatTile value={counts.pass} label="Passed" color={STATUS.pass.main} soft={STATUS.pass.soft} />
              <StatTile value={counts.warn} label="Warnings" color={STATUS.warn.main} soft={STATUS.warn.soft} />
              <StatTile value={counts.fail} label="Failed" color={STATUS.fail.main} soft={STATUS.fail.soft} last={counts.notTested === 0} />
              {counts.notTested > 0 && <StatTile value={counts.notTested} label="Not tested" color={STATUS['not-tested'].main} soft={STATUS['not-tested'].soft} last />}
            </View>
            <View style={{ marginTop: 9 }}>
              <SplitBar parts={[{ value: counts.pass, color: STATUS.pass.main }, { value: counts.warn, color: STATUS.warn.main }, { value: counts.fail, color: STATUS.fail.main }, { value: counts.notTested, color: STATUS['not-tested'].main }]} />
            </View>
          </View>
        </View>

        {doc.criteria.length > 0 && (
          <View wrap={false} style={{ marginTop: 14, backgroundColor: COLOR.page, borderColor: COLOR.line, borderWidth: 0.75, borderRadius: 7, paddingVertical: 9, paddingHorizontal: 12 }}>
            <Caps style={{ marginBottom: 5 }}>Acceptance criteria used for this run</Caps>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {doc.criteria.map((c, i) => (
                <View key={i} style={{ width: '33.3%', paddingRight: 12, marginBottom: 5 }}>
                  <T style={{ fontSize: FONT_SIZE.small, fontWeight: 600, color: c.off ? COLOR.muted : COLOR.ink, lineHeight: 1.3 }}>{pdfText(c.name)}</T>
                  <T style={{ fontSize: FONT_SIZE.small, color: c.off ? COLOR.muted : COLOR.body, lineHeight: 1.3 }}>{pdfText(c.value, 200)}</T>
                </View>
              ))}
            </View>
          </View>
        )}

        <SectionTitle>Results</SectionTitle>
        {/* header row repeats on every page */}
        <View fixed style={{ flexDirection: 'row', backgroundColor: COLOR.brand, borderTopLeftRadius: 4, borderTopRightRadius: 4 }}>
          {columns.map((c, i) => (
            <View key={i} style={{ width: `${(weight(c) / totalWeight) * 100}%`, paddingVertical: 6, paddingHorizontal: 6 }}>
              <T style={{ fontSize: FONT_SIZE.tiny + 0.5, fontWeight: 700, color: COLOR.white, textTransform: 'uppercase', letterSpacing: 0.5 }}>{pdfText(c.header, 40)}</T>
            </View>
          ))}
        </View>
        {rows.map((row, ri) => (
          <View key={ri} wrap={false} style={{ flexDirection: 'row', alignItems: 'flex-start', backgroundColor: ri % 2 ? COLOR.page : COLOR.white, borderBottomColor: COLOR.line, borderBottomWidth: 0.5 }}>
            {columns.map((c, i) => {
              const v = row.cells[i];
              const w = `${(weight(c) / totalWeight) * 100}%`;
              if (i === resultCol) {
                return <View key={i} style={{ width: w, paddingVertical: 5, paddingHorizontal: 6 }}><Pill status={row.status} /></View>;
              }
              const bad = row.failedCells.includes(i);
              const empty = v === null || v === '';
              // A URL that could not be tested has no findings: say why in the first finding column.
              const note = i === firstField && empty ? (row.status === 'not-tested' ? doc.entries[ri]?.message : 'Not found') : null;
              return (
                <View key={i} style={{ width: w, paddingVertical: 5, paddingHorizontal: 6 }}>
                  {note
                    ? <T style={{ fontSize: FONT_SIZE.small, color: COLOR.muted }}>{pdfText(note, 160)}</T>
                    : c.kind === 'url'
                      ? <T style={{ fontSize: FONT_SIZE.small, color: COLOR.brand }}>{typeof v === 'string' && v ? <Link src={v} style={{ color: COLOR.brand, textDecoration: 'none' }}>{breakable(shortUrl(v, 110))}</Link> : ''}</T>
                      : <T style={{ fontSize: FONT_SIZE.small, color: bad ? STATUS.fail.main : COLOR.ink, fontWeight: bad ? 600 : 400, textAlign: c.kind === 'number' || (!empty && isRtl(String(v))) ? 'right' : 'left' }}>{empty ? '' : breakable(String(v))}</T>}
                </View>
              );
            })}
          </View>
        ))}
        {table.rows.length > rows.length && (
          <T style={{ marginTop: 8, fontSize: FONT_SIZE.small, color: COLOR.muted }}>Showing the first {rows.length} of {table.rows.length} URLs. The Excel and CSV downloads hold all of them.</T>
        )}

        {details.length > 0 && (
          <>
            {/* One URL: the full card (finding, Google preview, results, fix) on a page of its own. Several URLs: compact cards,
                because the table above already shows each finding; the title stays with the first card. */}
            {details.map((e, i) => e.check && (
              <View key={e.n} wrap={i === 0 && !single ? false : undefined} break={i === 0 && !!single}>
                {i === 0 && <SectionTitle aside={<Pill status="fail" label={`${toFix.length} to fix`} />}>What to fix</SectionTitle>}
                <CheckCard check={e.check} title={shortUrl(e.url, 120)} href={e.url} index={single ? undefined : e.n} pageUrl={e.url} showCriteria={false} compact={!single} splittable={single ? true : undefined} />
              </View>
            ))}
            {toFix.length > details.length && (
              <T style={{ fontSize: FONT_SIZE.small, color: COLOR.muted }}>Showing the first {details.length} of {toFix.length} URLs with findings. The Excel and CSV downloads hold all of them, with the action items.</T>
            )}
          </>
        )}
        {toFix.length === 0 && counts.urls > counts.notTested && (
          <View wrap={false} style={{ marginTop: 16, flexDirection: 'row', alignItems: 'center', backgroundColor: STATUS.pass.soft, borderColor: STATUS.pass.border, borderWidth: 0.75, borderRadius: 7, padding: 11 }}>
            <StatusIcon status="pass" size={16} />
            <T style={{ marginLeft: 9, color: STATUS.pass.main, fontWeight: 600 }}>Every URL that could be tested passed. Nothing to fix.</T>
          </View>
        )}
      </Page>
    </Document>
  );
}
