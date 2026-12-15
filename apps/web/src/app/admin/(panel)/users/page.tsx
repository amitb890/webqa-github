// Admin: everyone who has registered.
// Design: Design/version-1/website/admin/admin-users.png (list) and admin-users-2.png (Actions menu).
// TODO backend: rows are SAMPLE DATA (made-up addresses) from lib/admin-sample.ts. The Actions menu items only
// show a "not connected yet" message.
import AdminPage from '@/components/admin/AdminPage';
import Pager from '@/components/admin/Pager';
import { users } from '@/lib/admin-sample';
import { cx } from '@/lib/cx';

export const metadata = { title: 'Users' };
const statusBadge = { active: ['badge-green', 'Active'], unverified: ['badge-amber', 'Unverified'], deleted: ['badge-red', 'Deleted'] } as const;

export default function AdminUsers() {
  const plans = [...new Set(users.map((u) => u.plan))];
  return (
    <AdminPage title="Users" crumbs={[{ label: 'Users' }]}>
      <section className="admin-panel" data-admin-table>
        <div className="admin-panel-head">
          <h2>All accounts</h2>
          <span className="badge badge-blue"><span data-count>{users.length}</span>&nbsp;accounts</span>
        </div>
        <form className="admin-filters" data-filters>
          <div className="is-wide">
            <label className="admin-label" htmlFor="u-q">Search</label>
            <input id="u-q" name="q" className="admin-input" type="search" placeholder="Email address" data-rule="contains" />
          </div>
          <div>
            <label className="admin-label" htmlFor="u-from">Signed up from</label>
            <input id="u-from" className="admin-input" type="date" data-rule="from" data-field="signup" />
          </div>
          <div>
            <label className="admin-label" htmlFor="u-to">Signed up to</label>
            <input id="u-to" className="admin-input" type="date" data-rule="to" data-field="signup" />
          </div>
          <div>
            <label className="admin-label" htmlFor="u-plan">Plan</label>
            <select id="u-plan" name="plan" className="admin-select" data-rule="eq">
              <option value="">All plans</option>
              {plans.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label className="admin-label" htmlFor="u-status">Status</label>
            <select id="u-status" name="status" className="admin-select" data-rule="eq">
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="unverified">Unverified</option>
              <option value="deleted">Deleted</option>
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
                <th scope="col">Email address</th>
                <th scope="col">Plan</th>
                <th scope="col" className="is-num">Projects</th>
                <th scope="col" className="is-num">Tests</th>
                <th scope="col">Signup date</th>
                <th scope="col" className="is-xl">Last login</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} data-search={u.email.toLowerCase()} data-signup={u.signup} data-plan={u.plan} data-status={u.status}>
                  <td className="is-nowrap">
                    <a href={`mailto:${u.email}`}>{u.email}</a>
                    {u.status !== 'active' && <span className={cx('badge ml-1.5', statusBadge[u.status][0])}>{statusBadge[u.status][1]}</span>}
                  </td>
                  <td><span className={cx('badge', u.plan === 'Free' ? 'badge-gray' : u.plan === 'Pro' ? 'badge-blue' : 'badge-teal')}>{u.plan}</span></td>
                  <td className="is-num">{u.projects}</td>
                  <td className="is-num"><a href={`/admin/tests?q=${encodeURIComponent(u.email)}`}>{u.tests}</a></td>
                  <td className="is-nowrap">{u.signup}</td>
                  <td className="is-nowrap is-xl">{u.status === 'deleted' ? <span className="admin-na">—</span> : u.lastLogin}</td>
                  <td>
                    <details className="admin-dd">
                      <summary>Actions</summary>
                      <div className="admin-dd-menu">
                        <button type="button" data-todo={`send a reset password email to ${u.email}`}>Send reset password email</button>
                        <button type="button" data-todo={`reset the password for ${u.email}`}>Reset password</button>
                        <hr />
                        <button type="button" className="is-green" data-todo={`open the web app as ${u.email}`}>Launch account</button>
                        {u.status === 'deleted'
                          ? <button type="button" data-todo={`restore ${u.email}`}>Restore account</button>
                          : <button type="button" className="is-red" data-todo={`delete ${u.email}`} data-confirm={`Delete the account ${u.email}? The user will no longer be able to log in.`}>Delete account</button>}
                      </div>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="admin-empty" data-empty hidden>No accounts match these filters.</p>
        <Pager label="accounts" />
      </section>
    </AdminPage>
  );
}
