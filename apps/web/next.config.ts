import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // The shared packages are plain TypeScript (packages/*), compiled here with the app.
  transpilePackages: ['@webqa/checks', '@webqa/config', '@webqa/db', '@webqa/discovery', '@webqa/exports', '@webqa/validation'],
  // Database drivers load native / WASM files at run time, so they are not bundled.
  serverExternalPackages: ['@electric-sql/pglite', 'pg'],
  // Same addresses as the live site: no trailing slash.
  trailingSlash: false,
  poweredByHeader: false,
  images: {
    // The sizes the version 2 Astro site generated for its pictures, so the files served are similar.
    deviceSizes: [360, 480, 640, 720, 960, 1080, 1280, 1400, 1900, 2400],
    imageSizes: [20, 24, 32, 40, 48, 64, 96, 128, 256],
    formats: ['image/webp'],
  },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        // A test address (WEBQA_NOINDEX=1, set at build time): keep every page out of search results
        ...(process.env.WEBQA_NOINDEX === '1' ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] : []),
      ],
    }];
  },
};

export default nextConfig;
