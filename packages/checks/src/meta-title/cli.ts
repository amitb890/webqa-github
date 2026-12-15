// Try the Meta Title test on real addresses, with the default rules or your own:
//   node meta-title/cli.ts example.com https://webqa.co
//   node meta-title/cli.ts --casing=sentence --max=60 --min=10 --exclude="Webqa, London" example.com
// Options: --casing=either|title|sentence|off, --max=N|off, --min=N|off, --h1=on|off, --exclude="a, b"
import { checkTestable } from '../preflight/preflight.ts';
import { metaTitle, DEFAULT_RULES, type MetaTitleRules } from './meta-title.ts';

const rules: MetaTitleRules = structuredClone(DEFAULT_RULES);
const urls: string[] = [];
for (const arg of process.argv.slice(2)) {
  const [k, v = ''] = arg.replace(/^--/, '').split('=');
  if (!arg.startsWith('--')) urls.push(arg);
  else if (k === 'casing') v === 'off' ? (rules.casing.on = false) : (rules.casing = { on: true, mode: v as MetaTitleRules['casing']['mode'] });
  else if (k === 'max') v === 'off' ? (rules.maxLength.on = false) : (rules.maxLength = { on: true, value: Number(v) });
  else if (k === 'min') v === 'off' ? (rules.minLength.on = false) : (rules.minLength = { on: true, value: Number(v) });
  else if (k === 'h1') rules.notEqualH1 = v !== 'off';
  else if (k === 'exclude') rules.excludedWords = { on: true, words: v };
}
if (!urls.length) { console.log('Usage: node meta-title/cli.ts [options] <url> [<url> ...]'); process.exit(1); }

const mark = { pass: '✔', fail: '✘', 'not-checked': '–', warn: '!' } as const;
for (const u of urls) {
  const pre = await checkTestable(u);
  if (!pre.testable) { console.log(`✘ ${u}\n  Cannot be tested: ${pre.message}\n`); continue; }
  const r = metaTitle(pre.page, rules);
  console.log(`${mark[r.status]} ${u}  [${r.status.toUpperCase()}]  ${r.message}`);
  console.log(`  Title: ${r.title === null ? '(none)' : JSON.stringify(r.title)}  ·  ${r.length} characters  ·  casing: ${r.casing ?? '-'}`);
  for (const x of r.rules) console.log(`  ${mark[x.status]} ${x.text}${x.detail ? `  ${x.detail}` : ''}`);
  for (const w of r.warnings) console.log(`  ! ${w.message}`);
  for (const a of r.actions) console.log(`  → ${a}`);
  console.log('');
}
