// Row under the banner: breadcrumb (or a heading) on the left, "Support Home" on the right.
import { Fragment } from 'react';
import Link from 'next/link';

export default function SupportBar({ crumbs = [], children }: { crumbs?: { label: string; href?: string }[]; children?: React.ReactNode }) {
  return (
    <div className="sp-bar">
      <div className="min-w-0">
        {children}
        {crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="sp-crumbs">
            {crumbs.map((c, i) => (
              <Fragment key={c.label}>
                {i > 0 && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>}
                {c.href ? <Link href={c.href}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}
              </Fragment>
            ))}
          </nav>
        )}
      </div>
      <Link href="/support" className="sp-home">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" /></svg>
        Support Home
      </Link>
    </div>
  );
}
