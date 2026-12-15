// Try URL discovery on a real website and watch the speed.
//   node cli.ts example.com                 speed 5 (pages fetched at the same time)
//   node cli.ts example.com --speed 20
//   node cli.ts example.com --csv out.csv   also write every URL to a CSV file
// Ctrl+C stops the crawl (like the Stop button) and still prints the summary.
import fs from 'node:fs';
import { startDiscovery, rowsToCsv } from './discover.ts';

const args = process.argv.slice(2);
const opt = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const root = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
if (!root) { console.log('Usage: node cli.ts <root url> [--speed 1-50] [--csv file.csv]'); process.exit(1); }

const crawl = startDiscovery(root, { speed: Number(opt('--speed') ?? 5) });
const secs = (ms: number) => (ms / 1000).toFixed(1) + ' s';

process.on('SIGINT', () => { console.log('\nStopping…'); crawl.stop(); });

const timer = setInterval(() => {
  const s = crawl.snapshot(crawl.rows.length);
  const c = s.counts;
  process.stdout.write(
    `\r${secs(s.elapsedMs).padStart(8)}  ${s.phase.padEnd(12)} fetched ${c.fetched}  pages ${c.pages}  redirects ${c.redirects}  errors ${c.errors}` +
      `  queued ${c.queued}  ${s.rate.perSecond10s}/s (last 10 s)  avg ${s.rate.avgResponseMs ?? '-'} ms  speed ${s.speed}   `,
  );
}, 1000);

await crawl.done;
clearInterval(timer);
const s = crawl.snapshot(0);
const c = s.counts;
console.log(`\n\n${s.status.toUpperCase()}${s.message ? ': ' + s.message : ''}`);
console.log(`Site: ${s.site}   home: ${s.home}`);
console.log(s.robots);
for (const n of s.notes) console.log('Note: ' + n);
console.log(`Sitemaps: ${s.sitemaps.length}${s.sitemaps.length ? '' : ' (none found)'}`);
for (const m of s.sitemaps) console.log(`  ${m.url}  ${m.kind ?? ''} ${m.urls} URL(s)${m.error ? '  ERROR ' + m.error : ''}`);
console.log(`Time: ${secs(s.elapsedMs)}   requests: ${c.fetched}   overall ${s.rate.perSecondOverall}/s   average response ${s.rate.avgResponseMs ?? '-'} ms`);
console.log(`URLs listed: ${c.found}  (pages ${c.pages}, redirects ${c.redirects}, errors ${c.errors}, blocked by robots.txt ${c.blocked})`);
const only = (src: string) => s.rows.filter((r) => r.source === src).length;
console.log(`Source: sitemap only ${only('sitemap')}, links only ${only('link')}, both ${only('both')}`);
console.log(`Files skipped: ${c.filesSkipped}   out of scope: ${c.outOfScope}`);
const file = opt('--csv');
if (file) { fs.writeFileSync(file, rowsToCsv(s.rows)); console.log(`CSV: ${file}`); }
process.exit(0);
