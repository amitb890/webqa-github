// Copy for the Features overview (/features). Carried over from the live site.
export const featureBlocks = [
  { title: 'Webpage Audit', href: '/features/webpage-audit', bg: 'bg-page', image: 'features-root/Group-1017.webp',
    lead: 'Run precise, per-URL audits against criteria you control (e.g., title length, casing rules, “must not equal H1”) and get clear Pass/Fail outcomes. Every analysis has a shareable URL and export options (PDF/CSV/XLSX).',
    sub: 'Standards-based checks you can act on fast',
    points: [['Standards based auditing', 'Define acceptance criteria per test. Webqa returns clear Pass/Fail results against your rules—not generic ones.'], ['Shareable results', 'Every analysis gets a permanent, shareable URL; export findings as PDF, CSV, or XLSX for smooth reviews and hand-offs.'], ['Bulk checks at scale', 'Use Tools to run a single check on up to 100 URLs—perfect for templates and key sections—then download the results as PDF, Excel or CSV.']] },
  { title: 'Customized Auditing Settings', href: '/features/settings', bg: 'bg-white', image: 'features-root/Group-1036-(1).webp',
    lead: 'Define acceptance criteria at the project level so every audit reflects your standards—not generic ones. Tune only the parameters you care about.',
    sub: 'Your rules, consistently applied across every audit',
    points: [['Define rules per test', 'Set min/max lengths, casing rules, “must not equal H1,” and more to match your standards.'], ['Choose only what matters', 'Toggle off checks you don’t need and set custom values for the ones you do.'], ['Keep settings consistent', 'Save criteria at the project level and use the same rules in bulk Tools runs.']] },
  { title: 'Website Tracker', href: '/features/website-tracker', bg: 'bg-page', image: 'features-root/Group-1036-(2).webp',
    lead: 'See all key metrics for every tracked URL in one large, filterable table—perfect for spotting patterns across templates and catching regressions early.',
    sub: 'All your page metrics in one, always-current view',
    points: [['All metrics, all URLs', 'View every tracked metric for your project in one large, tabular view—so everything’s in one place.'], ['Drill into details fast', 'Jump from high-level summaries to per-metric, tabular reports whenever you need deeper analysis.'], ['Keep results up to date', 'Re-check the project anytime and refresh the tracker with the latest findings.']] },
  { title: 'Website Reports', href: '/features/reports', bg: 'bg-white', image: 'features-root/Group-1037.webp',
    lead: 'Turn findings into focused action with per-metric, tabular reports you can open straight from the dashboard—then export to PDF, CSV, or XLSX for quick reviews and hand-offs.',
    sub: 'Per-metric tables that turn findings into fixes',
    points: [['Per-metric, tabular reports', 'See detailed tables for each metric (titles, descriptions, canonicals, speed, and more).'], ['Jump in from the dashboard', 'Open any report directly from its dashboard widget to drill down fast.'], ['Export & share results', 'Download reports as PDF, CSV, or XLSX for easy reviews and hand-offs.']] },
] as const;

// ---- /features/webpage-audit ----
// NOTE: the paragraphs in `auditRows` are carried over from the live site, where they are placeholder text
// from another product. They need rewriting before launch.
export const auditRows = [
  { t: 'All major metrics in one simple dashboard', image: 'audit/audit-test-health-score.png', p: ['Marketplaces leave you in a sea of competitors, but growing your own strong brand boosts recognition and loyalty while keeping you in control.', 'Showcase glowing reviews from Setmore or Google and give a clear snapshot of what your brand is all about.'] },
  { t: '115+ metrics for in-depth analysis', image: 'audit/audit-test-metrics.png', p: ['Display your services and let customers choose a time and team member that suits them. Once booked, they receive a confirmation—with a link for virtual appointments.', 'It\'s your page, you make the rules. Tailor every aspect of your offering — and most importantly, keep all the profit.'] },
  { t: 'Track Improvements Over Time', image: 'audit/audit-test-improvements.png', p: ['Marketplaces leave you in a sea of competitors, but growing your own strong brand boosts recognition and loyalty while keeping you in control.', 'Showcase glowing reviews from Setmore or Google and give a clear snapshot of what your brand is all about.'] },
  { t: 'Get an SEO audit of every single page, image, or resource', image: 'audit/audit-test-seo.png', p: ['Display your services and let customers choose a time and team member that suits them. Once booked, they receive a confirmation—with a link for virtual appointments.', 'It\'s your page, you make the rules. Tailor every aspect of your offering — and most importantly, keep all the profit.'] },
];
export const auditSteps = [
  { t: 'Enter your website URL', d: 'Simply enter your website’s URL in the field above and click “Test Now.”', image: 'audit/step1.png', tone: 'bg-brand-600' },
  { t: 'Set up your project', d: 'Configure your audit by defining a crawl scope, page limit, crawl source, and project name.', image: 'audit/step2.png', tone: 'bg-teal-ink' },
  { t: 'Scan your website', d: 'Site Audit tool will automatically scan your site, checking for more than 140 on-page and technical SEO factors.', image: 'audit/step3.png', tone: 'bg-green-ink' },
];
export const auditFaq = [
  { q: 'What is the Webpage Audit feature?', a: 'The Webpage Audit feature of WebQA is a comprehensive check-up of your website pages. It runs technical, performance, SEO, mobile-responsiveness and best-practice audits — then delivers a clear report showing issues (e.g., broken links, slow loading, meta tag problems, security headers missing) along with actionable insights.' },
  { q: 'Why should I use WebQA’s Webpage Audit over other website auditing tools?', a: 'While many SEO tools focus mainly on keywords and meta tags, WebQA’s audit covers multiple dimensions: technical website issues (headers, HTTP status codes), performance (loading speed, mobile responsiveness), security headers (CSP, HSTS) and best-practice checks. These broader tests help uncover issues that can hurt user experience, ranking and site trust.' },
  { q: 'How often should I run the Webpage Audit?', a: 'It’s best practice to run the audit:', list: ['Before launching a new page or site version, to catch issues early.', 'After major updates (content, design, functionality) to validate nothing broke.', 'Regularly (monthly/quarterly) for ongoing monitoring, since performance/security issues can emerge over time.'] },
  { q: 'What types of problems will the audit identify?', a: 'Typical problems WebQA will flag include:', list: ['HTTP errors (4xx/5xx) or redirect loops.', 'Missing or mis-used HTTP security headers (e.g., CSP, X-Frame-Options, HSTS) enabling vulnerabilities.', 'Slow page loads or mobile-responsiveness issues.', 'SEO problems: missing/meta tag issues, broken links, thin content, etc.', 'HTML/code best-practice issues: invalid markup, missing alt attributes, etc.'] },
  { q: 'Can I customise the audit rules to suit my website or business?', a: 'Yes — WebQA supports customisable audits, letting you define your own rules and benchmarks so you focus on what matters most for your website. This ensures the audit remains relevant and aligned with your quality objectives.' },
];

// ---- /features/reports ----
const r = (names: string[]) => names.map((n) => `reports/${n}`);
export const reportGroups = [
  { title: 'SEO Reports - Validate SEO signals across every page', lead: 'Spot what’s limiting search visibility in minutes. Get structured reports for metadata, indexation, canonicals, headings, status codes, and sitemaps - ready to share.',
    sub: 'SEO Signals & Indexability Reports', alt: 'SEO report', images: r(['seo-report-1.png', 'seo-report-2.png', 'seo-report-3.png']),
    points: [['Metadata checks', 'meta titles, meta descriptions, URL slugs, and missing/duplicate fields.'], ['Indexation signals', 'canonical tags, robots meta directives (index/noindex, follow/nofollow), and crawl guidance.'], ['Technical health', 'HTTP status codes, redirects, broken pages, and inconsistent URLs.'], ['Structure and coverage', 'heading hierarchy (H1–H6), XML sitemap availability, and sitemap URL coverage.']] as [string, string][] },
  { title: 'Performance Reports - Diagnose website speed issues', lead: 'Generate performance reports that pinpoint slow pages, heavy assets, and rendering bottlenecks - so you can prioritize fixes that improve user experience and rankings.',
    sub: 'Find What’s Slowing Your Website Pages', alt: 'Performance report', images: r(['performance-report-1.png', 'performance-report-2.png', 'performance-report-3.png']),
    points: [['Core Web Vitals', 'LCP, CLS, INP (and supporting lab metrics) across pages and templates.'], ['Loading & server signals', 'TTFB, redirects, caching opportunities, and compression gaps.'], ['Asset & page weight', 'large images, heavy scripts, unused CSS/JS, and third-party impact.'], ['Prioritized fixes', 'page-level issues grouped by severity, with exports for dev hand-offs.']] as [string, string][] },
  { title: 'Best Practices Reports - Validate modern web standards', lead: 'Generate reports that surface quality and standards issues affecting usability, accessibility, and long-term website health. Identify outdated patterns, structural problems, and risky implementations—organized for fast fixes.',
    sub: 'Standards & Code Quality Reports', alt: 'Best practices report', images: r(['best-practices-report-1.png', 'best-practices-report-2.png']),
    points: [['HTML & markup quality', 'invalid tags, broken structure, duplicate IDs, and deprecated elements.'], ['Accessibility basics', 'missing alt attributes, improper labels, contrast issues, and semantic gaps.'], ['Linking & resource hygiene', 'broken links, mixed content, insecure resources, and inefficient loading patterns.'], ['Modern web standards', 'responsive best practices, viewport configuration, and compatibility checks.']] as [string, string][] },
  { title: 'Security Reports - Identify risks and protect your website', lead: 'Generate clear security reports to uncover vulnerabilities, misconfigurations, and risky exposures. Understand where your site may be at risk and what needs attention - without digging through raw data.',
    sub: 'Security Signals & Exposure Reports', alt: 'Security report', images: r(['security-report-1.png', 'security-report-2.png']),
    points: [['Protocol & encryption checks', 'HTTPS usage, mixed content, insecure requests, and certificate issues.'], ['Header & policy validation', 'security headers, content security policy (CSP), and misconfigurations.'], ['Exposure risks', 'open directories, unsafe forms, third-party scripts, and sensitive data leaks.'], ['Response & access signals', 'HTTP status anomalies, error exposure, and access control indicators.']] as [string, string][] },
];
export const reportTeams = [
  { t: 'Marketing ready insights for SEO and content teams', d: 'Quickly review titles, meta descriptions, canonicals, indexation signals, headings, and sitemap coverage in clear tables. Spot patterns by page type, identify what’s blocking visibility, and export clean data for analysis, content planning, or stakeholder updates.', tone: 'bg-brand-50 text-brand-600' },
  { t: 'Developer friendly detail for faster fixes', d: 'Give engineers precise, page - level findings across performance, best practices, and security - Core Web Vitals, status codes, redirects, markup issues, mixed content, and more. No guessing, no screenshots - just a clear list of what’s failing and where.', tone: 'bg-teal-soft text-teal-ink' },
  { t: 'Project managers get clean handoffs and clear priorities', d: 'Turn audits into action lists. Reports help you group issues, track what’s most urgent, and assign work across teams with less triage. Share exports or direct report links to keep delivery moving and reduce review cycles.', tone: 'bg-amber-soft text-amber-ink' },
  { t: 'Stakeholders get clarity without the complexity', d: 'Understand the health of your site at a glance - what’s working, what needs attention, and what to fix next. Use ready to share reports to align everyone, confirm improvements after changes, and keep quality high as your site grows.', tone: 'bg-green-soft text-green-ink' },
];

// ---- /features/settings ----
export const settingsSeo = [
  ['Meta Headers', 'Require at least one H1 and set the maximum number of H1 through H6 tags a page may use.'],
  ['Meta Title', 'Set minimum and maximum title length, sentence or camel casing, and whether the title may match the H1.'],
  ['Meta Description', 'Set the shortest and longest meta description a page can have so every snippet follows the same length rule.'],
  ['Images', 'Require alt text, cap file size and filename length, and allow only hyphen-separated lowercase names.'],
  ['URL Slug', 'Require lowercase URLs, set a maximum length, and choose hyphens, underscores, or either as word separators.'],
  ['Keywords', 'Skip chosen words in title casing checks and block stop words in URLs so keyword rules stay the same on every page.'],
];
export const settingsCoding = [
  ['HTML Code Compression', 'A page passes when its HTML is minified and extra whitespace and comments have been removed.'],
  ['HTML Page Size', 'Set the maximum HTML document size in kilobytes. Images and external CSS or JavaScript files are left out of that total.'],
  ['CSS Code Compression', 'External stylesheets must be compressed and minified before the page can pass.'],
  ['Frameset', 'The page must not use a frameset. Frames split the window into separate documents and are difficult for users and crawlers.'],
  ['JS Code Compression', 'External JavaScript files must be compressed and minified.'],
  ['Broken Links', 'Flag links that do not return a 200 status, and keep an ignore list for URLs you want this check to skip.'],
  ['GZip Compression', 'The HTML response must be served with GZIP compression enabled.'],
  ['CSS Caching', 'Stylesheets must send cache headers such as Cache-Control or an ETag so returning visitors are not forced to download them again.'],
  ['Nested Tables', 'The page must not contain a table inside another table. Nested tables slow rendering.'],
  ['JS Caching', 'JavaScript files must send cache headers such as Cache-Control or an ETag so repeat visits can reuse them.'],
];
export const settingsSecurity = [
  ['Safe Browsing', 'safe-browsing-test', 'Fail the project if Google Safe Browsing flags the site for malware, phishing, or other harmful content.'],
  ['Unsafe Cross Origin Links', 'unsafe-cross-origin-links-test', 'Links that open in a new tab must include rel="noopener" or rel="noreferrer" so the original page cannot be controlled by the destination.'],
  ['Protocol Relative Resource Links', 'protocall-relative-resource-links-test', 'Require full HTTPS URLs for page resources. Protocol-relative links that start with // are not allowed.'],
  ['Content Security Policy Header', 'content-security-policy-header-test', 'The response must include a Content-Security-Policy header that limits where scripts and other resources can load from.'],
  ['X Frame Options Header', 'x-frame-options-header-test', 'The response must send X-Frame-Options so other sites cannot embed the page and attempt clickjacking.'],
  ['HSTS Header', 'hsts-header-test', 'The site must send Strict-Transport-Security so browsers keep using HTTPS on later visits.'],
  ['Bad Content Type', 'bad-content-type-test', 'HTML, CSS, JavaScript, and images must be served with the correct Content-Type so browsers do not guess the file type.'],
  ['SSL Certificate', 'ssl-certificate-test', 'The certificate must be valid, unexpired, trusted, and matched to the domain, with the page served over HTTPS.'],
  ['Directory Browsing', 'directory-browsing-test', 'Directory listings must be turned off so visitors cannot open folders and browse files on the server.'],
];
export const settingsFaq = [
  { q: 'What do Settings control?', a: 'Settings are the pass and fail rules for a project. Audits and bulk tools use those same rules, so a page is judged the same way in every check.' },
  { q: 'Can each project have its own rules?', a: 'Yes. Title length, casing, image rules, URL rules, and which checks are required are saved on the project. Updating one project leaves the others unchanged.' },
  { q: 'Which SEO rules can I customize?', a: 'You can set title and description length, title casing, whether the title may match the H1, heading counts, image alt text and filenames, and URL length, case, and separators.' },
  { q: 'Do coding and security tests have numeric limits?', a: 'Most of them are on or off. Compression, caching, framesets, security headers, SSL, and Safe Browsing either meet the rule or they fail. HTML page size, image size, and the broken-link ignore list are the checks with extra options.' },
  { q: 'Will a settings change update results I already have?', a: 'New audits and tool runs use the updated rules. Results that are already saved stay as they are until you run those checks again.' },
  { q: 'Where can I run a single security test?', a: 'Each card under Security Settings links to that test in Tools. Open the card to run the check without starting a full project audit.' },
];

// ---- /features/website-tracker ----
export const trackerRows = [
  { t: 'One table for every URL', image: 'tracker/Group-1045.webp', p: ['Track all key metrics for your project in a single, live, tabular view—so you can scan performance across pages without hopping between reports. Organize at scale and keep everything in one place.', 'URLs are grouped by directory and cover results from 38 tests, giving you a complete snapshot at a glance.'] },
  { t: 'Customize the view to your workflow', image: 'tracker/Group-1046.webp', p: ['Hide columns you don’t need, focus on the tests that matter, and reorder columns like a spreadsheet—so the tracker mirrors how your team reviews pages.', 'Build stakeholder-specific views (SEO, content, engineering) to keep each team focused on the metrics they own.'] },
  { t: 'Re-check with recency you can trust', image: 'tracker/Group-1045.webp', p: ['Refresh results for the whole project or for selected URLs. The tracker shows when each page was last checked, helping you judge freshness and validity before acting.', 'Re-check all URLs or just a subset in a click, so template changes and hotfixes are verified immediately.'] },
  { t: 'Visual status + easy exports', image: 'tracker/Group-1046.webp', p: ['Scan pass/fail at a glance with clear status cues, then export the entire table to CSV or XLSX for deeper analysis or sharing with stakeholders. Import to Sheets/Excel in seconds.', 'Green cells highlight passes and red cells flag failures—making it obvious where to prioritize fixes before you export.'] },
];
export const trackerFaq = [
  { q: 'What exactly is Website Tracker, and how is it different from Reports?', a: 'Website Tracker is the bird’s-eye view of your site. It brings all tracked metrics for every URL into one large, tabular view, so you can scan performance across pages without hopping between individual reports.' },
  { q: 'What data does the tracker include, and how is it organized?', a: 'Results from 38 tests across SEO, performance, best practices, and security. URLs are grouped by directory, so you can compare sections/templates and spot regressions quickly.' },
  { q: 'Can I customize the tracker to match how my team reviews pages?', a: 'Yes. Hide columns or entire tests, reorder columns like a spreadsheet, and tailor views for SEO, content, or engineering. Re-check all or selected URLs; last-checked dates show freshness.' },
  { q: 'How do pass/fail indicators and recency help me prioritize fixes?', a: 'Green cells mean a metric passed; red cells flag failures—priorities pop instantly. The last-checked date helps you judge freshness after releases, then jump to the matching report to fix fast.' },
  { q: 'Can I export the tracker and work in Excel/Sheets if needed?', a: 'Yes. Export the tracker to CSV/XLSX for Excel/Sheets. Individual Webpage Audits export to PDF/CSV/XLSX and have shareable links. Bulk Tools runs are saved with a link under Previous Tests and download as PDF, Excel or CSV too.' },
];
