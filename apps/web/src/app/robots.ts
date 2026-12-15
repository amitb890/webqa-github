// /robots.txt. Pages that must stay out of search results also carry a noindex tag; this file only stops crawling
// of addresses with no value to search engines.
import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/url-discovery', '/support/search'] }],
    sitemap: absoluteUrl('/sitemap.xml'),
  };
}
