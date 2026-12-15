// Admin dashboard. Not designed yet (Design/version-1/website/admin/admin-dashboard.png is blank); Amit asked for
// basic figures for now, to be improved later.
// TODO backend: every figure below is worked out from SAMPLE DATA in lib/admin-sample.ts.
import Link from 'next/link';
import AdminPage from '@/components/admin/AdminPage';
import { stats, testsPerDay, tests, users } from '@/lib/admin-sample';
import { cx } from '@/lib/cx';

export const metadata = { title: 'Dashboard' };

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);
const fmtDay = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export default function AdminDashboard() {
  const cards = [
    { label: 'Total tests', value: stats.totalTests, note: `${stats.testsToday} today`, tone: 'brand', href: '/admin/tests', d: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M7.5 14h9' },
    { label: 'Tests in the last 7 days', value: stats.tests7, note: `about ${Math.round(stats.tests7 / 7)} a day`, tone: 'teal', href: '/admin/tests', d: 'M4 4v16h16M8 15l3-4 3 2 5-6' },
    { label: 'Failed tests', value: stats.failed, note: `${pct(stats.failed, stats.totalTests)}% of all tests`, tone: 'coral', href: '/admin/tests', d: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z' },
    { label: 'Registered users', value: stats.totalUsers, note: `${stats.paidUsers} on a paid plan`, tone: 'green', href: '/admin/users', d: 'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M21 19v-1a4 4 0 0 0-3-3.9M15.5 3.1a3.5 3.5 0 0 1 0 6.8' },
    { label: 'Sign-ups in the last 30 days', value: stats.signups30, note: 'new accounts', tone: 'amber', href: '/admin/users', d: 'M15 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M19 8v6M16 11h6' },
    { label: 'Published articles', value: stats.published, note: `${stats.drafts} draft${stats.drafts === 1 ? '' : 's'}`, tone: 'violet', href: '/admin/articles', d: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6' },
  ];
  const maxDay = Math.max(1, ...testsPerDay.map((d) => d.total));
  const byType = ['Bulk Tool', 'Webpage Analysis', 'Web App Audit'].map((t, i) => ({
    label: t,
    n: tests.filter((x) => x.type === t).length,
    color: ['var(--color-brand-500)', 'var(--color-teal-ink)', 'var(--color-amber-ink)'][i],
  }));
  const latestTests = tests.slice(0, 6);
  const latestUsers = users.filter((u) => u.status !== 'deleted').slice(0, 6);

  return (
    <AdminPage title="Dashboard" crumbs={[{ label: 'Dashboard' }]}>
      <div className="stat-grid">
        {cards.map((c) => (
          <Link key={c.label} href={c.href} className="stat">
            <span className={`stat-icon tone-${c.tone}`} aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={c.d} /></svg>
            </span>
            <span>
              <span className="stat-label block">{c.label}</span>
              <span className="stat-value block">{c.value.toLocaleString('en-US')}</span>
              <span className="stat-note block">{c.note}</span>
            </span>
          </Link>
        ))}
      </div>

      <div className="dash-grid">
        <section className="admin-panel">
          <div className="admin-panel-head">
            <h2>Tests per day, last 14 days</h2>
            <span className="admin-sub">{fmtDay(testsPerDay[0].day)} – {fmtDay(testsPerDay[13].day)}</span>
            <div className="legend ml-auto">
              <span><i style={{ background: 'var(--color-brand-500)' }} />Passed</span>
              <span><i style={{ background: 'var(--color-coral-ink)' }} />Failed</span>
            </div>
          </div>
          <div className="admin-panel-body">
            <div className="bars" role="img" aria-label={`Tests per day: ${testsPerDay.map((d) => `${fmtDay(d.day)} ${d.total}`).join(', ')}`}>
              {testsPerDay.map((d, i) => (
                <div key={d.day} className="bar">
                  <span className="bar-num">{d.total}</span>
                  <div className="bar-stack" style={{ height: `${(d.total / maxDay) * 80}%` }}>
                    <div className="bar-fail" style={{ height: `${d.total ? (d.failed / d.total) * 100 : 0}%` }} />
                    <div className="bar-ok" style={{ flex: 1 }} />
                  </div>
                  <span className={cx('bar-day', i % 2 === 1 && 'is-odd')} title={fmtDay(d.day)}>{Number(d.day.slice(8))}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="admin-panel">
          <div className="admin-panel-head"><h2>Tests by type</h2></div>
          <div className="admin-panel-body">
            {byType.map((t) => (
              <div key={t.label} className="split-row">
                <span>{t.label}</span>
                <span className="font-medium text-ink">{t.n} <span className="text-xs font-normal text-muted">({pct(t.n, stats.totalTests)}%)</span></span>
                <span className="split-track"><span className="split-fill block" style={{ width: `${pct(t.n, stats.totalTests)}%`, background: t.color }} /></span>
              </div>
            ))}
            <p className="mt-4 text-sm text-muted">Website tests come from the homepage form, the analysis page and the tool pages. Web app tests come from projects.</p>
          </div>
        </section>

        <section className="admin-panel">
          <div className="admin-panel-head"><h2>Latest tests</h2><Link href="/admin/tests" className="link-arrow ml-auto text-sm">All tests</Link></div>
          <ul className="mini-list px-5 py-2">
            {latestTests.map((t, i) => (
              <li key={i}>
                <span className="grow" title={t.urls[0]}>{t.urls.length > 1 ? `${t.urls.length} URLs on ${t.urls[0].replace(/^https?:\/\//, '').split('/')[0]}` : t.urls[0]}</span>
                <span className="admin-sub hidden sm:inline">{t.source}</span>
                <span className={cx('badge', t.result === 'success' ? 'badge-green' : 'badge-red')}>{t.result === 'success' ? 'Success' : 'Failed'}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="admin-panel">
          <div className="admin-panel-head"><h2>Latest sign-ups</h2><Link href="/admin/users" className="link-arrow ml-auto text-sm">All users</Link></div>
          <ul className="mini-list px-5 py-2">
            {latestUsers.map((u) => (
              <li key={u.id}>
                <span className="grow">{u.email}</span>
                <span className="admin-sub">{u.signup}</span>
                <span className={cx('badge', u.plan === 'Free' ? 'badge-gray' : 'badge-blue')}>{u.plan}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AdminPage>
  );
}
