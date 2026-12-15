// Admin: every test run on the website (homepage form, analysis page, tool pages) and in the web app.
// Design: Design/version-1/website/admin/admin-tests.png (list) and admin-tests-2.png (URL list pop-up).
// TODO backend: rows are SAMPLE DATA from lib/admin-sample.ts; filters and pages work in the browser.
import AdminPage from '@/components/admin/AdminPage';
import Pager from '@/components/admin/Pager';
import { tests } from '@/lib/admin-sample';
import { cx } from '@/lib/cx';

export const metadata = { title: 'Tests' };

export default function AdminTests() {
  const types = [...new Set(tests.map((t) => t.type))];
  const sources = [...new Set(tests.map((t) => t.source))].sort();
  return (
    <AdminPage title="Tests" crumbs={[{ label: 'Tests' }]}>
      <section className="admin-panel" data-admin-table>
        <div className="admin-panel-head">
          <h2>All tests</h2>
          <span className="badge badge-blue"><span data-count>{tests.length}</span>&nbsp;tests</span>
        </div>
        <form className="admin-filters" data-filters>
          <div className="is-wide">
            <label className="admin-label" htmlFor="f-q">Search</label>
            <input id="f-q" name="q" className="admin-input" type="search" placeholder="URL, domain or user email" data-rule="contains" />
          </div>
          <div>
            <label className="admin-label" htmlFor="f-from">From</label>
            <input id="f-from" className="admin-input" type="date" data-rule="from" data-field="day" />
          </div>
          <div>
            <label className="admin-label" htmlFor="f-to">To</label>
            <input id="f-to" className="admin-input" type="date" data-rule="to" data-field="day" />
          </div>
          <div>
            <label className="admin-label" htmlFor="f-result">Result</label>
            <select id="f-result" name="result" className="admin-select" data-rule="eq">
              <option value="">All results</option>
              <option value="success">Test success</option>
              <option value="failed">Test failed</option>
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="f-origin">Where</label>
            <select id="f-origin" name="origin" className="admin-select" data-rule="eq">
              <option value="">Website and web app</option>
              <option value="Website">Website</option>
              <option value="Web app">Web app</option>
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="f-type">Type</label>
            <select id="f-type" name="type" className="admin-select" data-rule="eq">
              <option value="">All types</option>
              {types.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="f-source">Source</label>
            <select id="f-source" name="source" className="admin-select" data-rule="eq">
              <option value="">All sources</option>
              {sources.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div className="admin-filters-actions">
            <button type="submit" className="btn btn-primary btn-sm">Filter</button>
            <button type="reset" className="btn btn-light btn-sm">Reset</button>
          </div>
        </form>

        <div className="admin-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">Test date (UTC)</th>
                <th scope="col">Test URL</th>
                <th scope="col">Type</th>
                <th scope="col">Source</th>
                <th scope="col">User</th>
                <th scope="col">Result</th>
                <th scope="col">Cached test</th>
                <th scope="col">Error log</th>
              </tr>
            </thead>
            <tbody>
              {tests.map((t, i) => (
                <tr key={i} data-search={[...t.urls, t.user ?? ''].join(' ').toLowerCase()} data-day={t.day} data-result={t.result} data-origin={t.origin} data-type={t.type} data-source={t.source}>
                  <td className="is-nowrap">{t.date}</td>
                  <td className="is-url">
                    {t.urls.length > 1
                      ? <button type="button" className="admin-link" data-urls={JSON.stringify(t.urls)} data-title={`${t.urls.length} URLs — ${t.source}`}>{t.urls.length} URLs</button>
                      : <a href={t.urls[0]} target="_blank" rel="nofollow noopener" title={t.urls[0]}>{t.urls[0]}</a>}
                  </td>
                  <td className="is-nowrap">{t.type}</td>
                  <td className="is-nowrap">{t.source}<span className="admin-sub">{t.origin}</span></td>
                  <td className="is-nowrap">{t.user ? <a href={`/admin/users?q=${encodeURIComponent(t.user)}`}>{t.user}</a> : <span className="admin-na">Guest</span>}</td>
                  <td><span className={cx('badge', t.result === 'success' ? 'badge-green' : 'badge-red')}>{t.result === 'success' ? 'Test success' : 'Test failed'}</span></td>
                  <td>{t.cached ? <a href={t.cached} data-todo="cached test reports">Open</a> : <span className="admin-na">NA</span>}</td>
                  <td className="is-nowrap">{t.errorLog
                    ? <button type="button" className="admin-link" data-log={`[${t.date} UTC] ${t.urls[0]}\n${t.errorLog}`} data-title={`Error log — ${t.date}`}>Show</button>
                    : <span className="admin-na">Not applicable</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="admin-empty" data-empty hidden>No tests match these filters.</p>
        <Pager label="tests" />
      </section>
    </AdminPage>
  );
}
