// The root layout: <html>, fonts and global styles. Page chrome (header, footer) is in the route groups:
//   (site)   the public website
//   admin/   the admin section (sample data, no real login yet; proxy.ts hides it in production)
//   (app)    reserved for the signed-in web app (projects, URL tables, audits)
import type { Metadata, Viewport } from 'next';
import { SITE_URL } from '@/lib/site';
import '@/styles/global.css';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  icons: { icon: '/favicon.ico' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/fonts/CircularStd-Book.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/CircularStd-Medium.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>{children}</body>
    </html>
  );
}
