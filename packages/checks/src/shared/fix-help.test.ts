// The "How to fix this" windows of every check: shape, video, copyable suggestions, and the length marker.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHECKS } from '../registry.ts';
import { FIX_VIDEO } from './fix-help.ts';
import type { FixDoc, FixNode } from './advice-types.ts';

const page = (head: string, body = '<h1>Example Domains</h1><p>A number of domains such as example.com and example.org are maintained for documentation purposes.</p>') =>
  ({ html: `<!doctype html><html><head>${head}</head><body>${body}</body></html>`, finalUrl: 'https://www.example.org/help' });

const PAGES = {
  missing: page(''),
  empty: page('<title></title><meta name="description" content="">'),
  sameAsH1: page('<title>Example Domains</title><meta name="description" content="Example Domains">'),
  tooLong: page(`<title>${'A very long page title about many different things '.repeat(3)}</title><meta name="description" content="${'This description goes on and on. '.repeat(10)}">`),
  tooShort: page('<title>Hi</title><meta name="description" content="Hi">'),
};

/** Every node, nested ones included. */
function walk(nodes: FixNode[], out: FixNode[] = []): FixNode[] {
  for (const n of nodes) {
    out.push(n);
    if (n.t === 'section') walk(n.children, out);
    if (n.t === 'steps') n.items.forEach((s) => walk(s.children, out));
  }
  return out;
}

for (const [name, check] of Object.entries(CHECKS)) {
  for (const [label, p] of Object.entries(PAGES)) {
    test(`${name}: How to fix (${label})`, () => {
      const out = check.run(p, check.defaultRules as never);
      if (out.status === 'pass') return;
      const doc: FixDoc = check.howToFix(out as never, check.defaultRules as never);
      const all = walk(doc.nodes);
      assert.match(doc.heading, /^How to Fix [^:]+$/);
      assert.ok(doc.lead && doc.lead.length > 10, 'has a one-line summary');
      assert.deepEqual(doc.video, FIX_VIDEO, 'shows the video');
      assert.ok(doc.videoHeading, 'the video has a heading');
      assert.ok(all.some((n) => n.t === 'copy'), 'has something to copy');
      for (const n of all) if (n.t === 'copy') assert.ok(n.text.trim().length > 0);
      for (const n of all) if (n.t === 'steps') assert.ok(n.items.length > 0 && n.items.every((s) => s.heading));
    });
  }
}

test('meta title too long: the current text is shown in full, the step counts the extra characters', () => {
  const check = CHECKS['meta-title'];
  const out = check.run(PAGES.tooLong, check.defaultRules);
  const doc = check.howToFix(out, check.defaultRules);
  const current = walk(doc.nodes).find((n) => n.t === 'current');
  assert.ok(current && current.t === 'current');
  assert.equal(current.text, out.title);
  const max = check.defaultRules.maxLength.value;
  const steps = walk(doc.nodes).find((n) => n.t === 'steps');
  assert.ok(steps && steps.t === 'steps');
  assert.match(steps.items[0].heading, new RegExp(`\\(${out.length - max} too many\\)`));
});

test('missing meta description: the copy box is valid HTML with the page\'s first paragraph', () => {
  const check = CHECKS['meta-description'];
  const out = check.run(PAGES.missing, check.defaultRules);
  const doc = check.howToFix(out, check.defaultRules);
  const code = walk(doc.nodes).find((n) => n.t === 'copy' && n.code);
  assert.ok(code && code.t === 'copy');
  assert.match(code.text, /^<meta name="description" content="A number of domains[^"]*">$/);
});
