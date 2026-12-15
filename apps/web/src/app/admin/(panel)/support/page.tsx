// Admin: Support articles (the help centre at /support). Lists every article in content/support/, published and
// draft. Public addresses: /support/<slug>.
// TODO backend: Publish, Move to draft and Delete only show a "not connected yet" message.
import Link from 'next/link';
import AdminPage from '@/components/admin/AdminPage';
import Pager from '@/components/admin/Pager';
import RowMenu from '@/components/admin/RowMenu';
import { NewButton, StatusBadge, ContentFilters } from '@/components/admin/content-list';
import { allSupportArticles, supportCategories } from '@/lib/support';

export const metadata = { title: 'Support articles' };

export default function AdminSupport() {
  const all = [...allSupportArticles].sort((a, b) => a.category.localeCompare(b.category) || a.title.localeCompare(b.title));
  const sampleCount = all.filter((a) => a.sample).length;
  const catName = (slug: string) => supportCategories.find((c) => c.slug === slug)?.name ?? slug;
  return (
    <AdminPage title="Support articles" crumbs={[{ label: 'Support' }]} actions={<NewButton href="/admin/support/new">New support article</NewButton>}>
      <section className="admin-panel" data-admin-table>
        <div className="admin-panel-head">
          <h2>All support articles</h2>
          <span className="badge badge-blue"><span data-count>{all.length}</span>&nbsp;articles</span>
          {sampleCount > 0 && (
            <span className="badge badge-amber" title="Placeholder text written while building the site; to be rewritten by the Webqa team.">
              {sampleCount === all.length ? 'All' : sampleCount} with sample text
            </span>
          )}
        </div>
        <ContentFilters idPrefix="s" categories={supportCategories.map((c) => ({ value: c.slug, label: c.name }))} />
        <div className="admin-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">Title</th>
                <th scope="col">Category</th>
                <th scope="col">Status</th>
                <th scope="col" className="is-xl">FAQs</th>
                <th scope="col" className="is-xl">Last updated</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {all.map((a) => (
                <tr key={a.slug} data-search={`${a.title} ${a.slug}`.toLowerCase()} data-status={a.status} data-category={a.category}>
                  <td>
                    <div className="admin-title-cell">
                      <Link href={`/admin/support/${a.slug}`} className="font-medium">{a.title}</Link>
                      <span className="admin-sub">/support/{a.slug}</span>
                    </div>
                  </td>
                  <td><a href={`/support/${a.category}`} target="_blank" rel="noopener">{catName(a.category)}</a></td>
                  <td><StatusBadge status={a.status} /></td>
                  <td className="is-num is-xl">{a.faqs.length}</td>
                  <td className="is-nowrap is-xl">{a.updated}</td>
                  <td><RowMenu editHref={`/admin/support/${a.slug}`} viewHref={`/support/${a.slug}`} title={a.title} status={a.status} where="the help centre" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="admin-empty" data-empty hidden>No support articles match these filters.</p>
        <Pager label="articles" />
      </section>
    </AdminPage>
  );
}
