// Try the preflight on real addresses from the command line:
//   node preflight/cli.ts example.com https://example.com/missing-page
// Prints whether each URL can be tested, the message, warnings and redirects. Nothing is stored.
import { checkTestable } from './preflight.ts';

const urls = process.argv.slice(2);
if (!urls.length) {
  console.log('Usage: node preflight/cli.ts <url> [<url> ...]');
  process.exit(1);
}
for (const u of urls) {
  const r = await checkTestable(u);
  if (r.testable) {
    const p = r.page;
    console.log(`✔ ${u}\n  testable: ${p.status} ${p.statusText}, ${p.contentType}, ${p.bytes} bytes, ${p.timeMs} ms`);
    if (p.finalUrl !== p.requestedUrl) console.log(`  final URL: ${p.finalUrl}`);
    for (const h of p.redirects) console.log(`  redirect: ${h.status} ${h.url} -> ${h.location}`);
    for (const w of r.warnings) console.log(`  warning (${w.code}): ${w.message}`);
  } else {
    console.log(`✘ ${u}\n  ${r.message}\n  reason: ${r.reason}${r.detail ? ` (${r.detail})` : ''}${r.status ? `, status ${r.status}` : ''}, ${r.timeMs} ms`);
    for (const h of r.redirects) console.log(`  redirect: ${h.status} ${h.url} -> ${h.location}`);
  }
}
