// Pieces shared by the Articles and Support admin lists.
import Link from 'next/link';
import { cx } from '@/lib/cx';

/** "New article" button in the title bar. */
export function NewButton({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="btn btn-primary btn-sm ml-auto lg:order-last lg:ml-4">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
      {children}
    </Link>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const pub = status === 'published';
  return <span className={cx('badge', pub ? 'badge-green' : 'badge-amber')}>{pub ? 'Published' : 'Draft'}</span>;
}

/** Search, status and category filters (driven by admin-ui.ts). */
export function ContentFilters({ idPrefix, categories }: { idPrefix: string; categories: { value: string; label: string }[] }) {
  return (
    <form className="admin-filters" data-filters>
      <div className="is-wide">
        <label className="admin-label" htmlFor={`${idPrefix}-q`}>Search</label>
        <input id={`${idPrefix}-q`} name="q" className="admin-input" type="search" placeholder="Title or address" data-rule="contains" />
      </div>
      <div>
        <label className="admin-label" htmlFor={`${idPrefix}-status`}>Status</label>
        <select id={`${idPrefix}-status`} name="status" className="admin-select" data-rule="eq">
          <option value="">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
      </div>
      <div>
        <label className="admin-label" htmlFor={`${idPrefix}-cat`}>Category</label>
        <select id={`${idPrefix}-cat`} name="category" className="admin-select" data-rule="eq">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
      </div>
      <div className="admin-filters-actions">
        <button type="submit" className="btn btn-primary btn-sm">Filter</button>
        <button type="reset" className="btn btn-light btn-sm">Reset</button>
      </div>
    </form>
  );
}
