// DRAFT. Written from how the product works. It has NOT been reviewed by a lawyer.
// <mark> items must be filled in by the owner.
import Legal from '@/components/legal/Legal';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  path: '/terms-of-service',
  title: 'Terms of Use | Webqa',
  description: 'The terms that apply when you use the Webqa website, free tools and app.',
  noindex: true, // draft: kept out of search until reviewed
});

const sections = [
  { id: 'agreement', title: 'Agreement' },
  { id: 'service', title: 'The service' },
  { id: 'accounts', title: 'Accounts' },
  { id: 'use', title: 'Acceptable use' },
  { id: 'content', title: 'Your content and results' },
  { id: 'ours', title: 'Our content' },
  { id: 'third', title: 'Other services' },
  { id: 'changes-service', title: 'Changes and availability' },
  { id: 'disclaimer', title: 'Disclaimer' },
  { id: 'liability', title: 'Limit of liability' },
  { id: 'ending', title: 'Ending your use' },
  { id: 'law', title: 'Governing law' },
  { id: 'changes', title: 'Changes to these terms' },
  { id: 'contact', title: 'Contact us' },
];

export default function TermsPage() {
  return (
    <Legal heading={'Terms of Use'} updated={'13 November 2026'} draft sections={sections}>

      <h2 id="agreement">1. Agreement</h2>
      <p>These terms apply when you use the Webqa website at webqa.co, its free tools and the Webqa app (together, the "service"). The service is provided by <mark>[legal company name]</mark>, <mark>[registered address]</mark> ("Webqa", "we", "us").</p>
      <p>By using the service you agree to these terms and to our <a href="/privacy-policy">Privacy Policy</a>. If you do not agree, please do not use the service. If you use it for a company or a client, you confirm that you are allowed to accept these terms for them.</p>

      <h2 id="service">2. The service</h2>
      <p>Webqa audits web pages. You give it a URL or a list of URLs, and it fetches those pages and checks them against rules for SEO, performance, best practices and security. You can change many of those rules to match your own standards. Results are shown as reports and tables that you can share and export.</p>

      <h2 id="accounts">3. Accounts</h2>
      <ul>
        <li>Some features need an account. The details you give must be accurate, and you must keep them up to date.</li>
        <li>Keep your password private. You are responsible for what happens under your account.</li>
        <li>Tell us straight away if you think someone else has used your account.</li>
        <li>You must be at least <mark>[age]</mark> years old to create an account.</li>
      </ul>

      <h2 id="use">4. Acceptable use</h2>
      <p>You agree to use Webqa only for auditing websites, and in particular you agree not to:</p>
      <ul>
        <li>test websites that you do not own or manage, unless they are public pages and testing them breaks no law and no agreement that binds you;</li>
        <li>use the service to overload, attack or probe a website for weaknesses beyond the checks Webqa runs;</li>
        <li>submit URLs that point to private or internal network addresses;</li>
        <li>get around limits on the number of URLs or tests, including by automated requests, multiple accounts or scripts;</li>
        <li>copy, resell or rebuild the service, or collect its results in bulk to offer a competing service;</li>
        <li>upload or submit anything unlawful, harmful or infringing;</li>
        <li>interfere with the service or with other people's use of it.</li>
      </ul>
      <p>We may limit, pause or block use that breaks these rules or puts the service at risk.</p>

      <h2 id="content">5. Your content and results</h2>
      <ul>
        <li>The URLs, projects and settings you add remain yours.</li>
        <li>You allow us to fetch the pages you submit, to store their content and the results, and to show them back to you and to anyone you share them with.</li>
        <li>A page audit has its own link. Anyone who has that link can open the report, so share it only with people who should see it.</li>
        <li>You are responsible for having the right to test the pages you submit.</li>
      </ul>

      <h2 id="ours">6. Our content</h2>
      <p>The Webqa name, logo, website, software, designs and written content belong to us or to those who license them to us. These terms do not give you any right to them beyond using the service as intended.</p>

      <h2 id="third">7. Other services</h2>
      <p>Some checks rely on services run by other companies, such as Google PageSpeed Insights and Google Safe Browsing. Their results, limits and availability are outside our control, and a check may be delayed or unavailable when they are.</p>

      <h2 id="changes-service">8. Changes and availability</h2>
      <ul>
        <li>We may add, change or remove features, including which features are free. <mark>[If paid plans are introduced, add pricing, billing and refund terms here.]</mark></li>
        <li>We aim to keep the service running, but we do not promise that it will always be available or free of errors.</li>
        <li>We may carry out maintenance that makes the service unavailable for a time.</li>
      </ul>

      <h2 id="disclaimer">9. Disclaimer</h2>
      <p>Webqa's results are information to help you improve a website. They are not professional advice. A passed check does not guarantee search rankings, traffic, security or compliance with any law or standard, and a failed check does not always mean something is wrong. Check important findings yourself before acting on them.</p>
      <p>The service is provided "as is" and "as available", without warranties of any kind, as far as the law allows. <mark>[Lawyer to confirm wording.]</mark></p>

      <h2 id="liability">10. Limit of liability</h2>
      <p>As far as the law allows, we are not liable for indirect or consequential loss, or for loss of profit, revenue, data or goodwill, that results from your use of the service or from being unable to use it. <mark>[Lawyer to confirm the limit and any cap on liability.]</mark></p>
      <p>Nothing in these terms limits liability that cannot be limited by law.</p>

      <h2 id="ending">11. Ending your use</h2>
      <ul>
        <li>You can stop using the service and close your account at any time.</li>
        <li>We may suspend or close an account that breaks these terms, or if we stop offering the service. Where we reasonably can, we will tell you first.</li>
        <li>What happens to your data afterwards is described in the <a href="/privacy-policy#keep">Privacy Policy</a>.</li>
      </ul>

      <h2 id="law">12. Governing law</h2>
      <p>These terms are governed by the laws of <mark>[country or state]</mark>. Disputes will be handled by the courts of <mark>[place]</mark>, unless the law where you live gives you the right to bring a claim elsewhere.</p>

      <h2 id="changes">13. Changes to these terms</h2>
      <p>When we change these terms we will update the date at the top of this page. If a change is significant, we will tell account holders by email. If you keep using the service after a change, you accept the new terms.</p>

      <h2 id="contact">14. Contact us</h2>
      <p>Questions about these terms: <mark>[contact email]</mark>, or use the <a href="/about#contact">contact form</a>.</p>
    </Legal>
  );
}
