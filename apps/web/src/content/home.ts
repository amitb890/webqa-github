// Homepage copy and pictures (from the live version 1 site). Change the text here; the layout is in app/(site)/page.tsx.

export const heroWords = ['Technical SEO', 'Page Speed', 'Best Practices', 'Images', 'Mobile Friendliness', 'Meta Tags'];

export const highlights = [
  { title: 'Customisable QA process', text: 'Tailor every test with your own rules and benchmarks for truly relevant results.', tone: 'bg-brand-50 text-brand-600' },
  { title: 'Comprehensive checks', text: 'From SEO and speed to security and best practices — WebQA covers it all.', tone: 'bg-green-soft text-green-ink' },
  { title: 'Actionable insights', text: 'Get clear pass/fail results with recommendations you can implement right away.', tone: 'bg-amber-soft text-amber-ink' },
  { title: 'Easy reporting', text: 'Turn audits into shareable reports that track progress and prove value.', tone: 'bg-teal-soft text-teal-ink' },
];

export const personas = [
  { id: 'seo', label: 'SEO Analysts', image: 'home/home-1.png', icon: 'M11 4a7 7 0 1 0 4.9 12l4.3 4.3M11 4a7 7 0 0 1 7 7', points: [
    ['Optimize every meta tag', 'Set custom rules for titles, descriptions, and keywords to maximize SEO impact.'],
    ['Boost SERP visibility', 'Identify speed, mobile, and technical issues that hold your rankings back.'],
    ['Show results with reports', 'Deliver clear, data-backed insights to prove ROI to stakeholders.'] ] },
  { id: 'owners', label: 'Website Owners', image: 'home/home-2.png', icon: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 20a6 6 0 0 1 12 0M14 20a6 6 0 0 1 8-5.6', points: [
    ['Fix issues with ease', 'Spot problems without needing deep technical knowledge or coding skills.'],
    ['Keep your site healthy', 'Ensure speed, security, and usability are always up to standard.'],
    ['Protect your growth', 'Avoid missed opportunities by staying on top of your website’s performance.'] ] },
  { id: 'devs', label: 'Web Developers', image: 'home/home-3.png', icon: 'm8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16', points: [
    ['Catch errors early', 'Find broken HTML, code flaws, and best-practice gaps before launch.'],
    ['Secure your website', 'Run checks for vulnerabilities and safeguard your users’ data.'],
    ['Save time with automation', 'Automated audits help you focus on building, not fixing.'] ] },
  { id: 'pms', label: 'Project Managers', image: 'home/home-4.png', icon: 'M9 5h6M9 3h6v4H9zM6 5H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-1M8 13l2.5 2.5L16 10', points: [
    ['Track site health at a glance', 'Monitor project progress with easy-to-read reports and test results.'],
    ['Ensure delivery standards', 'Guarantee websites meet quality, security, and performance goals.'],
    ['Align your team', 'Use pass/fail criteria to keep everyone on the same page.'] ] },
] as const;

export const problems = [
  { id: 'qa', label: 'Website QA', text: 'Spot errors, broken HTML tags, and performance issues instantly.', href: '/features/webpage-audit', image: 'home/problem-qa.png' },
  { id: 'tracker', label: 'Website Tracker', text: 'Monitor your site’s health and track changes over time.', href: '/features/website-tracker', image: 'home/problem-tracker.png' },
  { id: 'audits', label: 'Customised Audits', text: 'Set your own rules and audit your site your way.', href: '/features/settings', image: 'home/problem-audits.png' },
  { id: 'reports', label: 'Reports', text: 'Get clear pass/fail results with actionable insights.', href: '/features/reports', image: 'home/problem-reports.png' },
];

export const steps = [
  { title: 'Define your acceptance criteria', text: 'Define acceptance criteria for each test, to ensure your website meets a given quality standard.', image: 'home/step-1.png', tone: 'bg-brand-600' },
  { title: 'Align team members on the same page', text: 'Align development, marketing, design, content — bring clarity and align team members on the same page.', image: 'home/step-2.png', tone: 'bg-teal-ink' },
  { title: 'Ensure highest quality and standards', text: 'Scan your website for issues, fix them and ensure the highest level of quality and standards.', image: 'home/step-3.png', tone: 'bg-green-ink' },
];

// The four settings screenshots share one blue background (#3a7cec, built into the pictures); the page gives every
// panel that same blue, so add new pictures with the same background.
export const customise = [
  { id: 'seo', label: 'SEO', title: 'SEO', image: 'home/group-seo.png', text: 'Fine-tune your SEO by setting custom rules for titles, descriptions, and keywords. WebQA checks each page against your criteria to ensure your tags are optimized exactly how you want.' },
  { id: 'performance', label: 'Performance', title: 'Performance', image: 'home/group-performance.png', text: 'Define speed benchmarks and loading thresholds that matter to your business. WebQA highlights bottlenecks and helps you keep your website fast and user-friendly.' },
  { id: 'best', label: 'Best Practices', title: 'Best practices', image: 'home/group-best-practices.png', text: 'From clean HTML to mobile readiness, WebQA ensures your site follows modern web standards. Customize your checks to meet your own quality bar.' },
  { id: 'security', label: 'Website Security', title: 'Website security', image: 'home/group-security.png', text: 'Protect your website and users by auditing for vulnerabilities. WebQA lets you enforce specific security checks to reduce risks and keep your site safe.' },
];
