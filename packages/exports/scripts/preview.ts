// Writes sample downloads to packages/exports/.preview/ so a change to the PDF / Excel / CSV can be looked at:
//   npm run preview -w @webqa/exports            (all samples)
//   npm run preview -w @webqa/exports -- broken   (only the sample page called "broken")
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderExport, FORMATS } from '../src/index.ts';
import { SAMPLE_PAGES, sampleAnalysis, sampleToolRun } from '../src/testing.ts';

const out = join(import.meta.dirname, '..', '.preview');
mkdirSync(out, { recursive: true });
const only = process.argv[2];

const docs = [
  ...SAMPLE_PAGES.filter((p) => !only || p.name === only).map((p, i) => ({ name: `analysis-${p.name.replace(/\W+/g, '-')}`, doc: sampleAnalysis(p, 100 + i) })),
  ...(!only || only === 'tool' ? [{ name: 'tool-meta-title', doc: sampleToolRun('meta-title') }, { name: 'tool-meta-description', doc: sampleToolRun('meta-description') }] : []),
];

for (const { name, doc } of docs) {
  for (const format of FORMATS) {
    const t = Date.now();
    const file = await renderExport(doc, format);
    writeFileSync(join(out, `${name}.${format}`), file.body);
    console.log(`${name}.${format}  ${(file.body.length / 1024).toFixed(0)} KB  ${Date.now() - t} ms`);
  }
}
console.log(`\nWritten to ${out}`);
