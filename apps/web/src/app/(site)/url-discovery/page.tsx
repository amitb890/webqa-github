import { notFound } from 'next/navigation';
import UrlDiscovery from '@/components/discovery/UrlDiscovery';
import { SERVER } from '@/server/config';
import { pageMetadata } from '@/lib/seo';
import '@/components/loader/loader.css';

export const dynamic = 'force-dynamic';
export const metadata = pageMetadata({
  path: '/url-discovery',
  title: 'URL Discovery | Webqa',
  description: 'Find every HTML page on a website, from its XML sitemaps and from the links in each page.',
  noindex: true,
});

export default function UrlDiscoveryPage() {
  if (!SERVER.discoveryEnabled) notFound();
  return <UrlDiscovery />;
}
