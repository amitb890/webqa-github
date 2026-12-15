// Title bar and content of one admin page: <AdminPage title="Tests" crumbs={[{ label: 'Tests' }]} actions={...}>.
import { Fragment } from 'react';
import Link from 'next/link';
import { AdminMenuButton } from './AdminShell';

type Props = { title: string; crumbs?: { label: string; href?: string }[]; actions?: React.ReactNode; children: React.ReactNode };

export default function AdminPage({ title, crumbs = [], actions, children }: Props) {
  return (
    <>
      <div className="admin-top">
        <AdminMenuButton />
        <h1>{title}</h1>
        {actions}
        <nav className="admin-crumbs" aria-label="Breadcrumb">
          <Link href="/admin">Home</Link>
          {crumbs.map((c) => (
            <Fragment key={c.label}>
              <span aria-hidden="true">/</span>
              {c.href ? <Link href={c.href}>{c.label}</Link> : <span>{c.label}</span>}
            </Fragment>
          ))}
        </nav>
      </div>
      <main id="main" className="admin-content">{children}</main>
    </>
  );
}
