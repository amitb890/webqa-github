// Links, menus and site-wide values shared by the header, footer and pages. Change them here.
export const SITE_NAME = 'Webqa';
/** The public address of the site, for canonical links and Open Graph pictures. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://webqa.co').replace(/\/$/, '');

export const SIGNUP_URL = '/register';
export const LOGIN_URL = '/login';

export const features = [
  { href: '/features/webpage-audit', label: 'Webpage Audit', text: 'Audit any URL against your own rules.' },
  { href: '/features/website-tracker', label: 'Website Tracker', text: 'Every metric for every URL in one table.' },
  { href: '/features/reports', label: 'Reports', text: 'Per-metric tables you can export and share.' },
  { href: '/features/settings', label: 'Settings', text: 'Set the pass and fail rules for each test.' },
];

/** Line icons for the Features menu, keyed by link (the same size and colour as the tool icons). */
export const featureIcons: Record<string, string> = {
  '/features/webpage-audit': 'M3 5h18v14H3zM3 9h18M9 14l2 2 4-4',
  '/features/website-tracker': 'M4 4v16h16M8 15l3-4 3 2 5-6',
  '/features/reports': 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  '/features/settings': 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
};

export const menuTools = [
  { href: '/tools/meta-title', label: 'Meta title' },
  { href: '/tools/images', label: 'Images' },
  { href: '/tools/google-page-speed-insights', label: 'Page speed' },
  { href: '/tools/google-core-web-vitals', label: 'Core Web Vitals' },
  { href: '/tools/broken-links', label: 'Broken links' },
  { href: '/tools/http-status-code', label: 'HTTP status' },
];

/** Keys used in the browser's localStorage / sessionStorage. Kept from the Astro site so saved settings carry over. */
export const STORAGE = {
  settings: 'webqa-test-settings',
  lastSettings: 'webqa-last-settings',
  loaderPicture: 'webqa-loader-picture',
  hideGooglePreview: 'webqa-hide-google-preview',
} as const;
