// A picture from public/images, looked up by its path: <Img src="home/step-1.png" alt="..." />.
// Wraps next/image (resized, WebP, lazy by default). Width and height come from lib/image-sizes.json
// (run `npm run images` after adding pictures); give `width` alone to scale the picture down.
import Image from 'next/image';
import sizes from '@/lib/image-sizes.json';

type Props = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  /** As in <img sizes>: how wide the picture is shown, so the browser picks the right file. */
  sizes?: string;
  className?: string;
  /** Load at once (pictures at the top of the page). */
  eager?: boolean;
  /** Click to see it full screen (see ZoomDialog). */
  zoomable?: boolean;
};

const all = sizes as unknown as Record<string, [number, number]>;

export function imageSize(src: string): [number, number] {
  const size = all[src];
  if (!size) throw new Error(`Image not found: public/images/${src} (run npm run images after adding pictures)`);
  return size;
}

export default function Img({ src, alt, width, height, sizes: sizesAttr, className, eager, zoomable }: Props) {
  const [w0, h0] = imageSize(src);
  const w = width ?? (height ? Math.round((w0 * height) / h0) : w0);
  const h = height ?? Math.round((h0 * w) / w0);
  const cls = [zoomable && 'zoomable', className].filter(Boolean).join(' ') || undefined;
  return (
    <Image
      src={`/images/${src}`}
      alt={alt}
      width={w}
      height={h}
      sizes={sizesAttr}
      className={cls}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      unoptimized={src.endsWith('.svg')}
      {...(zoomable ? { tabIndex: 0, role: 'button', 'aria-label': `${alt ? `${alt}. ` : ''}Open full screen` } : {})}
    />
  );
}
