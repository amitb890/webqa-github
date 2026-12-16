// Previous Tests: every test run on the website, read from the database. Like version 1 it lists both kinds:
//   Website Analysis  one page tested from a Test Now form    -> its report, /analysis-report/w/<id>
//   tool runs         one check on up to 100 URLs (tool pages) -> the saved result, /tools/<slug>/archive/<id>
// Design: Design/version-1/website/Previous Tests.png. Live URL: /test-archive.
// Search, the test filter, sorting, "Show rows" and paging are plain links and GET forms (?q, type, sort, dir, page,
// size), so the page works without JavaScript and every view has its own address.
import Link from 'next/link';
import { listArchive, toolsInArchive, type ArchiveRow } from '@webqa/db';
import { toolBySlug } from '@webqa/config';
import { LIMITS, listTestsQuery, type ListTestsQuery } from '@webqa/validation';
import { AutoSubmitSelect } from '@/components/archive/AutoSubmit';
import LocalDate from '@/components/ui/LocalDate';
import { pageMetadata } from '@/lib/seo';
import '@/components/archive/archive.css';

export const dynamic = 'force-dynamic';
export const metadata = pageMetadata({
  path: '/test-archive',
  title: 'Previous Tests | Webqa',
  description: 'A list of the tests run on Webqa, with the URL tested, the date and a link to each report.',
  noindex: true, // admins only for now (Amit, 2026-12-16)
});

const ANALYSIS = 'Website Analysis';
const toolName = (slug: string | null) => (slug && toolBySlug(slug)?.name) || slug || 'Tool';
const reportHref = (r: ArchiveRow) => (r.kind === 'tool' ? `/tools/${r.tool}/archive/${r.id}` : `/analysis-report/w/${r.id}`);

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
function domainLink(url: string, domain: string) {
  const scheme = url.match(/^https?:\/\//)?.[0] ?? 'https://';
  return scheme + domain;
}

export default async function TestArchivePage({ searchParams }: Props) {
  const raw = Object.fromEntries(Object.entries(await searchParams).map(([k, v]) => [k, first(v)]));
  const parsed = listTestsQuery.safeParse(raw);
  const query: ListTestsQuery = parsed.success ? parsed.data : listTestsQuery.parse({});
  const [{ rows, total }, toolSlugs] = await Promise.all([listArchive(query), toolsInArchive()]);
  const tools = toolSlugs.map((slug) => ({ slug, name: toolName(slug) })).sort((a, b) => a.name.localeCompare(b.name));
  const pages = Math.max(1, Math.ceil(total / query.size));
  const from = total ? (query.page - 1) * query.size + 1 : 0;
  const to = Math.min(total, query.page * query.size);

  /** The address of this list with some options changed (defaults left out to keep addresses short). */
  const href = (change: Partial<ListTestsQuery>) => {
    const next = { ...query, ...change };
    const p = new URLSearchParams();
    if (next.q) p.set('q', next.q);
    if (next.type) p.set('type', next.type);
    if (next.sort !== 'date') p.set('sort', next.sort);
    if (next.dir !== 'desc') p.set('dir', next.dir);
    if (next.size !== LIMITS.defaultPageSize) p.set('size', String(next.size));
    if (next.page > 1) p.set('page', String(next.page));
    const s = p.toString();
    return s ? `/test-archive?${s}` : '/test-archive';
  };
  const dateSort = query.sort === 'date' ? (query.dir === 'asc' ? 'ascending' : 'descending') : undefined;
  const hidden = (keep: (keyof ListTestsQuery)[]) => keep.map((k) => (query[k] !== listTestsQuery.parse({})[k] ? <input key={k} type="hidden" name={k} value={String(query[k])} /> : null));

  return (
    <section className="section pt-10 md:pt-14">
      <div className="container-x">
        <h1 className="text-3xl md:text-4xl">Previous Tests</h1>
        <p className="mt-3 max-w-2xl text-body">All the tests run on the Webqa website, including website analysis reports and tool results. Open one to see the full result.</p>

        <div className="card archive mt-8">
          <div className="archive-bar">
            <p className="archive-count"><strong>{total.toLocaleString('en-GB')}</strong> {total === 1 ? 'test' : 'tests'}{(query.q || query.type) && <> · <Link href="/test-archive">show all</Link></>}</p>
            <form className="archive-filter" action="/test-archive">
              {hidden(['q', 'sort', 'dir', 'size'])}
              <label className="sr-only" htmlFor="archive-type">Filter by test</label>
              <AutoSubmitSelect id="archive-type" name="type" defaultValue={query.type}>
                <option value="">All tests</option>
                <option value="analysis">{ANALYSIS}</option>
                {tools.length > 0 && <optgroup label="Tools">{tools.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}</optgroup>}
              </AutoSubmitSelect>
              <noscript><button type="submit">Go</button></noscript>
            </form>
            <form className="archive-search" role="search" action="/test-archive">
              <label className="sr-only" htmlFor="archive-q">Search previous tests</label>
              <input id="archive-q" type="search" name="q" placeholder="Search by URL, domain or test id" autoComplete="off" defaultValue={query.q} maxLength={LIMITS.searchLength} />
              {hidden(['type', 'sort', 'dir', 'size'])}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            </form>
          </div>

          <div className="archive-scroll">
            <table className="archive-table">
              <thead>
                <tr>
                  <th scope="col" className="is-num">#</th>
                  <th scope="col">URL</th>
                  <th scope="col" className="is-test">Test</th>
                  <th scope="col" aria-sort={dateSort}>
                    <Link className="archive-sort" href={href({ sort: 'date', dir: query.sort === 'date' && query.dir === 'desc' ? 'asc' : 'desc', page: 1 })}
                      aria-label={`Sort by date, ${query.sort === 'date' && query.dir === 'desc' ? 'oldest' : 'newest'} first`}>
                      Date
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 4v16m0 0-3-3m3 3 3-3M16 20V4m0 0-3 3m3-3 3 3" /></svg>
                    </Link>
                  </th>
                  <th scope="col" className="is-domain">Domain</th>
                  <th scope="col" className="is-report">Report</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={`${r.kind}-${r.id}`}>
                    <td className="is-num">{from + i}</td>
                    <td className="is-url">
                      <a href={r.url} target="_blank" rel="nofollow ugc noopener" title={r.url}>{r.url}</a>
                      {r.urlCount > 1 && <span className="archive-more">+{r.urlCount - 1} more</span>}
                    </td>
                    <td className="is-test"><span className={r.kind === 'tool' ? 'archive-test' : 'archive-test is-analysis'}>{r.kind === 'tool' ? toolName(r.tool) : ANALYSIS}</span></td>
                    <td className="is-date"><LocalDate iso={r.createdAt.toISOString()} /></td>
                    <td className="is-domain"><a href={domainLink(r.url, r.domain)} target="_blank" rel="nofollow ugc noopener">{r.domain}</a></td>
                    <td className="is-report">
                      <Link href={reportHref(r)} aria-label={`Open the ${r.kind === 'tool' ? `${toolName(r.tool)} result` : 'report'} for ${r.url}`}>
                        Open
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <p className="archive-empty">{query.q || query.type ? 'No tests match your search.' : 'No tests yet.'}</p>}
          </div>

          <div className="archive-foot">
            <form action="/test-archive">
              {hidden(['q', 'type', 'sort', 'dir'])}
              <label>Show rows
                <AutoSubmitSelect name="size" defaultValue={String(query.size)}>
                  {LIMITS.pageSizes.map((n) => <option key={n} value={n}>{n}</option>)}
                </AutoSubmitSelect>
              </label>
              <noscript><button type="submit">Go</button></noscript>
            </form>
            <form action="/test-archive">
              {hidden(['q', 'type', 'sort', 'dir', 'size'])}
              <label>Go to page
                <input type="number" name="page" min={1} max={pages} defaultValue={query.page} inputMode="numeric" />
              </label>
            </form>
            <p>Showing <strong>{from} - {to}</strong> of {total.toLocaleString('en-GB')}</p>
            <div className="archive-pages">
              {query.page > 1
                ? <Link href={href({ page: query.page - 1 })} aria-label="Previous page"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg></Link>
                : <span aria-disabled="true" aria-label="Previous page"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg></span>}
              {query.page < pages
                ? <Link href={href({ page: query.page + 1 })} aria-label="Next page" className="is-primary"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg></Link>
                : <span aria-disabled="true" aria-label="Next page"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg></span>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
