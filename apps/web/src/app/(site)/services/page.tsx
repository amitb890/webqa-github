// /services: placeholder until the services page is written (linked from the "We can fix these issues for you"
// section at the end of a report). Kept out of search engines and the sitemap while it is empty.
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  path: '/services',
  title: 'Services | Webqa',
  description: 'Webqa services.',
  noindex: true, // empty for now
});

export default function ServicesPage() {
  return (
    <section className="section">
      <div className="container-x">
        <h1 className="h-display text-center">Services</h1>
      </div>
    </section>
  );
}
