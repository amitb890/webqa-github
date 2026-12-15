'use client';
// Click-to-enlarge for screenshots: any <img class="zoomable"> on the page (also inside article HTML).
// Uses the browser's own <dialog>, so Esc closes it and focus stays inside while it is open.
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

export default function ZoomDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const path = usePathname();

  useEffect(() => {
    const d = dialog.current!;
    function open(img: HTMLImageElement) {
      // A brand new <img> every time, so the previous picture never flashes up. The file the page already
      // shows is in the browser's cache, so it appears at once; the sharpest version is swapped in when ready.
      const big = document.createElement('img');
      big.alt = img.alt;
      big.src = img.currentSrc || img.src;
      d.querySelector('img')?.remove();
      d.append(big);
      d.showModal();
      if (img.srcset) {
        const sharp = new Image();
        sharp.srcset = img.srcset;
        sharp.sizes = '100vw';
        sharp.onload = () => { if (big.isConnected && sharp.currentSrc) big.src = sharp.currentSrc; };
      }
    }
    const target = (e: Event) => (e.target as Element | null)?.closest?.('img.zoomable') as HTMLImageElement | null;
    const onClick = (e: MouseEvent) => { const img = target(e); if (img && !d.contains(img)) open(img); };
    const onKey = (e: KeyboardEvent) => {
      const img = target(e);
      if (img && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(img); }
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    const onDialogClick = (e: MouseEvent) => { if ((e.target as Element).tagName !== 'IMG') d.close(); };
    const onClose = () => d.querySelector('img')?.remove();
    d.addEventListener('click', onDialogClick);
    d.addEventListener('close', onClose);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
      d.removeEventListener('click', onDialogClick);
      d.removeEventListener('close', onClose);
    };
  }, []);

  // Pictures inside HTML from content files: make them reachable from the keyboard too.
  useEffect(() => {
    document.querySelectorAll<HTMLImageElement>('img.zoomable:not([tabindex])').forEach((img) => {
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', `${img.alt ? `${img.alt}. ` : ''}Open full screen`);
    });
  }, [path]);

  return (
    <dialog className="zoom-dialog" id="zoom-dialog" aria-label="Image viewer" ref={dialog}>
      <button type="button" className="zoom-close" aria-label="Close image">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" /></svg>
      </button>
    </dialog>
  );
}
