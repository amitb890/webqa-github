// Writes src/lib/image-sizes.json: width and height of every picture in public/images, so <Img src="home/step-1.png">
// can give next/image the right size without a static import. Run after adding pictures: npm run images
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '../public/images');
const out = path.resolve(import.meta.dirname, '../src/lib/image-sizes.json');
const sizes: Record<string, [number, number]> = {};
const walk = async (dir: string) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) await walk(p);
    else if (/\.(png|jpe?g|webp|svg|gif|avif)$/i.test(e.name)) {
      const m = await sharp(p).metadata();
      sizes[path.relative(root, p).split(path.sep).join('/')] = [m.width ?? 0, m.height ?? 0];
    }
  }
};
await walk(root);
fs.writeFileSync(out, JSON.stringify(sizes, null, 0).replace(/\],"/g, '],\n"') + '\n');
console.log(`${Object.keys(sizes).length} pictures -> ${path.relative(process.cwd(), out)}`);
