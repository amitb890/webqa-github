import Link from 'next/link';
import Img from '@/components/ui/Img';
import AuditForm from '@/components/forms/AuditForm';
import { LOGIN_URL } from '@/lib/site';
import './footer.css';

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer border-t border-line bg-white">
      <div className="container-x grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.6fr]">
        <div>
          <Link href="/" aria-label="WebQA home"><Img src="webQA_logo.png" alt="WebQA" width={123} height={24} /></Link>
          <p className="mt-4 max-w-xs text-[0.9375rem]">WebQA helps you audit your site for SEO, speed, security, and overall performance.</p>
        </div>
        <nav aria-label="Product">
          <p className="foot-title">Product</p>
          <Link className="foot-link" href="/features">Features</Link>
          <Link className="foot-link" href="/tools">Tools</Link>
          <Link className="foot-link" href="/test-archive">Previous Tests</Link>
          <a className="foot-link" href={LOGIN_URL}>Login</a>
        </nav>
        <nav aria-label="Company">
          <p className="foot-title">Company</p>
          <Link className="foot-link" href="/about">About Us</Link>
          <Link className="foot-link" href="/about#contact">Contact Us</Link>
          <Link className="foot-link" href="/support">Support</Link>
          <Link className="foot-link" href="/privacy-policy">Privacy Policy</Link>
          <Link className="foot-link" href="/terms-of-service">Terms of Use</Link>
        </nav>
        <div>
          <p className="foot-title">Test Your Website for Free!</p>
          <AuditForm inputId="foot-url" source="footer" className="mt-3" />
        </div>
      </div>
      <div className="border-t border-line">
        <p className="container-x py-5 text-center text-sm text-muted">© WebQA {year} | All rights reserved</p>
      </div>
    </footer>
  );
}
