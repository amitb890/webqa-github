// Page metadata (title, description, canonical, Open Graph, Twitter), the same tags as the Astro site's Base layout.
import type { Metadata } from 'next';
import { SITE_NAME, SITE_URL } from './site';

export type PageMeta = {
  title: string;
  description: string;
  /** The address of the page, e.g. '/about'. Used for the canonical link. */
  path: string;
  /** A file in public/og/ ('home.png') or a full path ('/articles/img/x.webp'). Default: the site picture. */
  ogImage?: string;
  /** Keep the page out of search engines (drafts, local-only pages, reports). */
  noindex?: boolean;
};

export function pageMetadata({ title, description, path, ogImage = 'default.png', noindex = false }: PageMeta): Metadata {
  const image = ogImage.startsWith('/') ? ogImage : `/og/${ogImage}`;
  const url = path === '/' ? '/' : path.replace(/\/$/, '');
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: 'website', title, description, url, siteName: SITE_NAME,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export const absoluteUrl = (path: string) => new URL(path, SITE_URL).href;
