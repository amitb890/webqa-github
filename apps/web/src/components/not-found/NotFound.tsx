// 404: shown for any address that has no page (sent with a 404 status). Wording from the live version 1 page.
// The picture is a small "audit result" for the missing address instead of version 1's GIF.
import Link from 'next/link';
import MissingPath from './MissingPath';
import './not-found.css';

const links = [
  { href: '/features', label: 'Features' },
  { href: '/tools', label: 'Free SEO tools' },
  { href: '/test-archive', label: 'Previous tests' },
  { href: '/about', label: 'About Webqa' },
];

export default function NotFound() {
  return (
    <section className="section nf">
      <div className="container-x nf-grid">
        <div className="nf-copy">
          <h1 className="nf-title"><span>Oops!</span> This page didn’t pass the test.</h1>
          <p className="lead mt-5 max-w-md">Looks like this page does not exist. Let’s get you back to optimizing your website with Webqa.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/" className="btn btn-primary">Go to Homepage</Link>
            <Link href="/tools" className="btn btn-outline">Try out Tools</Link>
          </div>
          <nav className="nf-links" aria-label="Popular pages">
            <p>Or try one of these:</p>
            <ul>{links.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}</ul>
          </nav>
        </div>
        <div className="card nf-report" aria-hidden="true">
          <div className="nf-bar">
            <span className="nf-dots"><i /><i /><i /></span>
            <span className="nf-url">webqa.co<MissingPath /></span>
          </div>
          <div className="nf-body">
            <div className="nf-score">
              <span className="nf-code">404</span>
              <span><strong>Audit result</strong><small>1 of 4 checks passed</small></span>
            </div>
            <ul className="nf-checks">
              <li className="is-fail"><span>HTTP status</span><b>404 Not Found</b></li>
              <li className="is-fail"><span>Page content</span><b>Missing</b></li>
              <li className="is-warn"><span>Meta title</span><b>Nothing to check</b></li>
              <li className="is-pass"><span>Way back home</span><b>Found</b></li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
