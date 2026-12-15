// Any address with no page. The site header and footer are added here, because this file sits outside (site).
import type { Metadata } from 'next';
import SiteChrome from '@/components/layout/SiteChrome';
import NotFound from '@/components/not-found/NotFound';

export const metadata: Metadata = {
  title: 'Page not found | Webqa',
  description: 'This page does not exist. Go back to the Webqa homepage to test your website.',
  robots: { index: false },
};

export default function GlobalNotFound() {
  return <SiteChrome><NotFound /></SiteChrome>;
}
