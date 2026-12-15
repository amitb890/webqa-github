'use client';
// URL discovery: enter a root URL, press Scan, watch every HTML page of the website being found.
// Spec: packages/discovery/README.md. LOCAL TESTING ONLY: not in any menu, noindex, and the page and its API
// answer 404 in production unless WEBQA_ENABLE_DISCOVERY=1 (server/config.ts).
// The behaviour is discovery-ui.ts (a direct port of the Astro site's script, working on this markup).
import { useEffect } from 'react';
import Script from 'next/script';
import { mountDiscovery } from './discovery-ui';
import './discovery.css';

export default function UrlDiscovery() {
  useEffect(() => mountDiscovery(), []);
  return (
    <>
      {/* Shared results table of the tool pages. SheetJS is for the XLSX download. */}
      <link rel="stylesheet" href="/tools-table/css/tools-page-table.css" precedence="default" />
      <Script src="/tools-table/js/vendor/xlsx.full.min.js" strategy="afterInteractive" />
      <Script src="/tools-table/js/tools-page-table.js" strategy="afterInteractive" />
    <section className="section pt-10 md:pt-14 ud">
        <div className="container-x">
          <h1 className="text-3xl md:text-4xl">URL Discovery</h1>
          <p className="mt-3 max-w-2xl text-body">Finds every HTML page on a website: from its XML sitemaps and from the links in each page's source code. Local testing page for the site audit; not public yet.</p>
    
          <form className="card ud-form mt-8" data-ud-form noValidate>
            <div className="ud-field ud-field--url">
              <label htmlFor="ud-url">Root URL</label>
              <input id="ud-url" name="url" type="text" inputMode="url" placeholder="example.com" autoComplete="url" required />
            </div>
            <div className="ud-field ud-field--speed">
              <label htmlFor="ud-speed">Speed <span>(pages at the same time, 1 to 50)</span></label>
              <input id="ud-speed" name="speed" type="number" min="1" max="50" step="1" defaultValue="5" />
            </div>
            <div className="ud-actions">
              <button type="submit" className="btn btn-primary" data-ud-scan>Scan</button>
              <button type="button" className="btn btn-outline" data-ud-stop hidden>Stop</button>
            </div>
            <p className="ud-error" data-ud-error hidden></p>
            <p className="ud-hint">A high speed on a site that is not ours can get our IP address blocked.</p>
          </form>
    
          <div className="card loader ud-loader mt-5" data-ud-progress hidden>
            <div className="loader-art">
              <img data-ud-progress-img alt="" width={500} height={500} decoding="async" />
            </div>
            <h2 className="loader-title" data-ud-progress-title>Crawling the website<span className="ud-dots" aria-hidden="true"><span>.</span><span>.</span><span>.</span></span></h2>
            <p className="loader-url" data-ud-progress-url></p>
            <div className="loader-bar" role="progressbar" aria-label="Discovery progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} data-ud-progress-bar>
              <span data-ud-progress-fill></span>
            </div>
            <div className="loader-meta">
              <p data-ud-progress-step aria-live="polite">Starting…</p>
              <p className="loader-pct" data-ud-progress-pct>0%</p>
            </div>
            <p className="ud-found" data-ud-progress-found></p>
          </div>
    
          <div data-ud-live hidden>
            <div className="ud-status mt-8">
              <span className="ud-badge" data-ud-badge>Running</span>
              <span data-ud-phase></span>
            </div>
            <p className="ud-message" data-ud-message hidden></p>
    
            <details className="card ud-panel mt-5" open>
              <summary>Live figures</summary>
            <div className="ud-stats">
              <div className="ud-stat ud-stat--blue"><span>Time</span><strong data-ud-stat="elapsed">0 s</strong></div>
              <div className="ud-stat ud-stat--blue"><span>Pages per second <em>(last 10 s)</em></span><strong data-ud-stat="rate">0</strong></div>
              <div className="ud-stat ud-stat--blue"><span>Average response</span><strong data-ud-stat="avg">-</strong></div>
              <div className="ud-stat ud-stat--blue"><span>Requests</span><strong data-ud-stat="fetched">0</strong></div>
              <div className="ud-stat ud-stat--blue"><span>Queued</span><strong data-ud-stat="queued">0</strong></div>
    
              <div className="ud-stat ud-stat--green"><span>HTML pages</span><strong data-ud-stat="pages">0</strong></div>
              <div className="ud-stat ud-stat--amber"><span>Redirects</span><strong data-ud-stat="redirects">0</strong></div>
              <div className="ud-stat ud-stat--coral"><span>Errors</span><strong data-ud-stat="errors">0</strong></div>
              <div className="ud-stat ud-stat--gray"><span>Blocked by robots.txt</span><strong data-ud-stat="blocked">0</strong></div>
              <div className="ud-stat ud-stat--teal"><span>URLs from sitemaps</span><strong data-ud-stat="fromSitemaps">0</strong></div>
    
              <div className="ud-stat ud-stat--teal"><span>URLs from links</span><strong data-ud-stat="fromLinks">0</strong></div>
              <div className="ud-stat ud-stat--gray"><span>Files skipped</span><strong data-ud-stat="filesSkipped">0</strong></div>
              <div className="ud-stat ud-stat--gray"><span>Other sites</span><strong data-ud-stat="outOfScope">0</strong></div>
              <div className="ud-stat ud-stat--gray"><span>Speed</span><strong data-ud-stat="speed">5</strong></div>
              <div className="ud-stat ud-stat--gray"><span>Overall per second</span><strong data-ud-stat="overall">0</strong></div>
            </div>
            </details>
    
            <div className="ud-info mt-5">
              <p data-ud-robots></p>
              <ul data-ud-notes></ul>
            </div>
    
            <details className="card ud-panel ud-sitemaps mt-5">
              <summary>Sitemaps <span data-ud-sitemap-count>0</span></summary>
              <div className="ud-scroll">
                <table className="ud-table">
                  <thead><tr><th>Sitemap</th><th>Type</th><th>Found via</th><th className="is-num">URLs</th><th>Problem</th></tr></thead>
                  <tbody data-ud-sitemaps></tbody>
                </table>
              </div>
            </details>
    
            <h2 className="ud-h2 mt-8">URLs found</h2>
            {/* The shared tools results table (public/tools-table): search, sorting, pages, Download CSV / XLSX. */}
            <div className="ud-results mt-3" data-ud-table></div>
          </div>
        </div>
      </section>
    </>
  );
}
