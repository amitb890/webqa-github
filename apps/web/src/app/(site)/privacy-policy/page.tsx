// DRAFT. Written from what version 1 of the product actually stores and which outside services
// it calls. It has NOT been reviewed by a lawyer. <mark> items must be filled in by the owner.
import Legal from '@/components/legal/Legal';
import { pageMetadata } from '@/lib/seo';

export const metadata = pageMetadata({
  path: '/privacy-policy',
  title: 'Privacy Policy | Webqa',
  description: 'What information Webqa collects when you test a website or create an account, how it is used, and the choices you have.',
  noindex: true, // draft: kept out of search until reviewed
});

const sections = [
  { id: 'who', title: 'Who we are' },
  { id: 'collect', title: 'Information we collect' },
  { id: 'use', title: 'How we use it' },
  { id: 'services', title: 'Services we rely on' },
  { id: 'cookies', title: 'Cookies' },
  { id: 'keep', title: 'How long we keep it' },
  { id: 'rights', title: 'Your choices and rights' },
  { id: 'security', title: 'Security' },
  { id: 'children', title: 'Children' },
  { id: 'changes', title: 'Changes to this policy' },
  { id: 'contact', title: 'Contact us' },
];

export default function PrivacyPolicyPage() {
  return (
    <Legal heading={'Privacy Policy'} updated={'13 November 2026'} draft sections={sections}>

      <h2 id="who">1. Who we are</h2>
      <p>Webqa is a website auditing and testing tool, available at webqa.co. It is operated by <mark>[legal company name]</mark>, <mark>[registered address]</mark> ("Webqa", "we", "us").</p>
      <p>This policy explains what information we collect when you use the website, the free tools and the Webqa app, what we do with it, and the choices you have.</p>

      <h2 id="collect">2. Information we collect</h2>
      <h3>Information you give us</h3>
      <ul>
        <li><strong>Account details.</strong> When you sign up we store your name, your email address and a protected (hashed) version of your password. If you sign up with Google, we receive your name and email address from Google and do not receive your Google password.</li>
        <li><strong>The websites you test.</strong> We store the URLs you submit, the projects you create, and the settings you choose for each test.</li>
        <li><strong>Messages you send us.</strong> If you use the contact form or send a feature request, we receive what you write, your email address, and any file you attach.</li>
        <li><strong>Feedback when you close your account.</strong> If you give a reason for leaving, we keep it.</li>
      </ul>
      <h3>Information we create when you use Webqa</h3>
      <ul>
        <li><strong>Test results.</strong> To run a test we fetch the page you submit. We store the results and, for page audits, a copy of the page's HTML at the time of the test.</li>
        <li><strong>Activity records.</strong> We keep a record of key actions in the app, such as starting a test or creating a project. Each record includes the time, your IP address and your browser type.</li>
        <li><strong>Shareable reports.</strong> A page audit has its own link. Anyone who has the link can open that report.</li>
      </ul>
      <p>The pages we fetch are public web pages. Please do not submit URLs that expose private information.</p>

      <h2 id="use">3. How we use it</h2>
      <ul>
        <li>To run the tests you ask for and show you the results.</li>
        <li>To create and look after your account, and to keep it secure.</li>
        <li>To send service emails, such as a welcome message, a password reset link, or a notice that a long test has finished.</li>
        <li>To reply when you contact us.</li>
        <li>To find and fix problems, prevent misuse of the free tools, and improve the product.</li>
        <li>To understand, in aggregate, how the website is used.</li>
      </ul>
      <p>We do not sell your personal information. <mark>[Confirm.]</mark></p>

      <h2 id="services">4. Services we rely on</h2>
      <p>Webqa uses other companies to provide parts of the service. They receive only what they need to do their part.</p>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Service</th><th>What it does for us</th><th>What it receives</th></tr></thead>
          <tbody>
            <tr><td>Google PageSpeed Insights</td><td>Measures page speed, Lighthouse scores and Core Web Vitals.</td><td>The URL being tested.</td></tr>
            <tr><td>Google Safe Browsing</td><td>Checks whether a site is flagged as unsafe.</td><td>The URL being tested.</td></tr>
            <tr><td>Google sign-in</td><td>Lets you sign in with a Google account.</td><td>Your sign-in request. We receive your name and email in return.</td></tr>
            <tr><td>Google Tag Manager</td><td>Loads the measurement tags we use to understand website traffic.</td><td>Pages viewed, browser and device details, IP address.</td></tr>
            <tr><td>Pusher</td><td>Shows live progress while a test is running.</td><td>Progress updates for your running tests.</td></tr>
            <tr><td>Mailgun</td><td>Sends our emails.</td><td>Your email address and the content of the email.</td></tr>
            <tr><td><mark>[Hosting provider]</mark></td><td>Runs our servers and stores our data.</td><td>All data described in this policy.</td></tr>
          </tbody>
        </table>
      </div>
      <p>Some of these companies process data outside your country. <mark>[Describe the safeguards that apply, for example standard contractual clauses.]</mark></p>

      <h2 id="cookies">5. Cookies</h2>
      <ul>
        <li><strong>Necessary cookies.</strong> A session cookie keeps you signed in, and a security cookie protects forms from misuse. The site does not work without them.</li>
        <li><strong>Measurement cookies.</strong> Tags loaded through Google Tag Manager may set cookies to measure visits. <mark>[List the tags in use and how visitors can accept or refuse them.]</mark></li>
        <li><strong>Saved test settings.</strong> If you change the test settings on the homepage, they are saved in your own browser so they are still there next time. They are not sent to us until you run a test.</li>
      </ul>

      <h2 id="keep">6. How long we keep it</h2>
      <ul>
        <li><strong>Account and project data</strong> are kept while your account is open.</li>
        <li><strong>When you close your account,</strong> it is deactivated. <mark>[State how long the data is kept afterwards before it is erased.]</mark></li>
        <li><strong>Results of free tests run without an account</strong> are kept for <mark>[period]</mark> so that their report links keep working.</li>
        <li><strong>Activity records</strong> are kept for <mark>[period]</mark>.</li>
      </ul>

      <h2 id="rights">7. Your choices and rights</h2>
      <ul>
        <li>You can see and change your name, email address and password on your profile page.</li>
        <li>You can delete URLs and projects, and you can close your account.</li>
        <li>You can ask us for a copy of the personal information we hold about you, ask us to correct it, or ask us to erase it.</li>
        <li>Depending on where you live, you may have further rights, such as objecting to certain uses of your information or complaining to your data protection authority.</li>
      </ul>
      <p>To use any of these rights, write to us at the address in <a href="#contact">Contact us</a>. We will reply within <mark>[period, for example 30 days]</mark>.</p>

      <h2 id="security">8. Security</h2>
      <p>Passwords are stored in hashed form, and the site is served over an encrypted connection (HTTPS). No system is perfectly secure, so we cannot guarantee that information will never be accessed without permission. If a breach affects your information, we will tell you as the law requires.</p>

      <h2 id="children">9. Children</h2>
      <p>Webqa is a tool for people who build and manage websites. It is not intended for children under <mark>[age]</mark>, and we do not knowingly collect their information.</p>

      <h2 id="changes">10. Changes to this policy</h2>
      <p>When we change this policy we will update the date at the top of this page. If a change is significant, we will tell account holders by email.</p>

      <h2 id="contact">11. Contact us</h2>
      <p>Questions about this policy or your information: <mark>[privacy contact email]</mark>, or use the <a href="/about#contact">contact form</a>.</p>
    </Legal>
  );
}
