// Admin: Articles, a basic CMS built into the website (no WordPress). No design file yet.
// Public addresses: articles at /articles/<article-url>, categories at /articles/<category-name>.
// TODO backend: the list comes from content/admin/articles.json (the 11 live articles + 1 sample draft). Saving,
// publishing and moving to draft only show a "not connected yet" message.
import Link from 'next/link';
import AdminPage from '@/components/admin/AdminPage';
import Pager from '@/components/admin/Pager';
import RowMenu from '@/components/admin/RowMenu';
import { NewButton, StatusBadge, ContentFilters } from '@/components/admin/content-list';
import { articles, categories, slugify } from '@/lib/admin-sample';

export const metadata = { title: 'Articles' };

export default function AdminArticles() {
  const sorted = [...articles].sort((a, b) => b.updated.localeCompare(a.updated));
  return (
    <AdminPage title="Articles" crumbs={[{ label: 'Articles' }]} actions={<NewButton href="/admin/articles/new">New article</NewButton>}>
      <section className="admin-panel" data-admin-table>
        <div className="admin-panel-head">
          <h2>All articles</h2>
          <span className="badge badge-blue"><span data-count>{articles.length}</span>&nbsp;articles</span>
        </div>
        <ContentFilters idPrefix="a" categories={categories.map((c) => ({ value: c, label: c }))} />
        <div className="admin-scroll">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">Title</th>
                <th scope="col">Category</th>
                <th scope="col">Status</th>
                <th scope="col" className="is-xl">Published</th>
                <th scope="col">Last updated</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((a) => (
                <tr key={a.id} data-search={`${a.title} ${a.slug}`.toLowerCase()} data-status={a.status} data-category={a.category}>
                  <td>
                    <div className="admin-title-cell">
                      <Link href={`/admin/articles/${a.id}`} className="font-medium">{a.title}</Link>
                      <span className="admin-sub">/articles/{a.slug}</span>
                    </div>
                  </td>
                  <td className="is-nowrap"><a href={`/articles/${slugify(a.category)}`} target="_blank" rel="noopener">{a.category}</a></td>
                  <td><StatusBadge status={a.status} /></td>
                  <td className="is-nowrap is-xl">{a.published ?? <span className="admin-na">—</span>}</td>
                  <td className="is-nowrap">{a.updated}</td>
                  <td><RowMenu editHref={`/admin/articles/${a.id}`} viewHref={`/articles/${a.slug}`} title={a.title} status={a.status} where="the website" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="admin-empty" data-empty hidden>No articles match these filters.</p>
        <Pager label="articles" />
      </section>
    </AdminPage>
  );
}
