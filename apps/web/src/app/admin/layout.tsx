// Every /admin page: admin styles, the saved Light / Dark theme, kept out of search engines.
// The admin section shows SAMPLE DATA and has no real login. proxy.ts answers 404 for /admin in production
// unless WEBQA_ENABLE_ADMIN=1; do not set that until the server checks an admin login on every /admin request.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SERVER } from '@/server/config';
import '@/styles/admin.css';

// Rendered on every request: the on/off switch is read at run time, and the login check will need the request.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { template: '%s | Webqa admin', default: 'Webqa admin' },
  robots: { index: false, follow: false },
};

// Applies the saved theme before the page draws, so there is no flash.
const THEME = "try{if(localStorage.getItem('webqa-admin-theme')==='dark')document.documentElement.dataset.theme='dark'}catch(e){}";

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  // Second lock behind proxy.ts.
  if (!SERVER.adminEnabled) notFound();
  return (
    <div className="admin-body">
      <script dangerouslySetInnerHTML={{ __html: THEME }} />
      {children}
    </div>
  );
}
