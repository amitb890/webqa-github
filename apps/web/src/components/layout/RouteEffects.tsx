'use client';
// Page changes happen without a full reload, so things a reload used to reset are reset here:
// the mobile menu closes and a hover/focus menu in the header lets go of the focus.
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function RouteEffects() {
  const path = usePathname();
  useEffect(() => {
    document.querySelector('.mobile-nav')?.removeAttribute('open');
    const active = document.activeElement as HTMLElement | null;
    if (active?.closest('.site-header')) active.blur();
  }, [path]);
  return null;
}
