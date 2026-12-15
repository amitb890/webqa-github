'use client';
// Shows the address the visitor actually tried in the 404 card.
import { usePathname } from 'next/navigation';

export default function MissingPath() {
  let path = usePathname() ?? '/this-page';
  try { path = decodeURI(path); } catch { /* keep as is */ }
  return <span>{path.length > 40 ? path.slice(0, 39) + '…' : path}</span>;
}
