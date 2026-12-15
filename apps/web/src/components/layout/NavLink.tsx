'use client';
// A header link that is marked as the current page. `match`: exact address, any address under it (prefix),
// or the section itself and its sub-pages (section: /articles and /articles/...).
import Link from 'next/link';
import { usePathname } from 'next/navigation';

type Props = { href: string; match?: 'exact' | 'prefix' | 'section'; children: React.ReactNode } & Omit<React.ComponentProps<'a'>, 'href'>;

export default function NavLink({ href, match = 'exact', children, ...rest }: Props) {
  const path = usePathname().replace(/\/$/, '') || '/';
  const current = match === 'exact' ? path === href : match === 'prefix' ? path.startsWith(href) : path === href || path.startsWith(`${href}/`);
  return <Link href={href} className={`nav-link${current ? ' is-current' : ''}`} aria-current={current ? 'page' : undefined} {...rest}>{children}</Link>;
}
