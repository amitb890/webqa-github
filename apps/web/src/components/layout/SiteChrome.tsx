// What every public page has around its content: skip link, header, footer, the picture viewer and the
// login / sign-up pop-ups. Used by app/(site)/layout.tsx and by the 404 page.
import Header from './Header';
import Footer from './Footer';
import ZoomDialog from './ZoomDialog';
import AuthModals from './AuthModals';
import RouteEffects from './RouteEffects';

export default function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:shadow-card">Skip to content</a>
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <ZoomDialog />
      <AuthModals />
      <RouteEffects />
    </>
  );
}
