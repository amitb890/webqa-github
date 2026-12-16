'use client';
// Homepage explainer video, as on the live site (resources/views/index.blade.php + new-assets/js/home.js):
// - a muted, looping preview plays inside the frame while it is on screen (the 15 MB file is only fetched
//   when the frame scrolls into view, and never for visitors who ask for reduced motion);
// - the play button pulses and grows on hover;
// - clicking opens the full video with sound in a pop-up (the browser's own <dialog>: Esc closes it and focus
//   stays inside), with a Get Started button under it.
import { useEffect, useRef, useState } from 'react';

type Props = { src: string; ctaHref: string; children: React.ReactNode };

export default function VideoPoster({ src, ctaHref, children }: Props) {
  const frame = useRef<HTMLButtonElement>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const full = useRef<HTMLVideoElement>(null);
  const armed = useRef(false);
  const [previewing, setPreviewing] = useState(false);

  useEffect(() => {
    const el = frame.current!;
    const video = preview.current!;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !dialog.current?.open) {
        // The file is set here, not through React state, so it is in place before play() is called.
        if (!armed.current) { video.src = src; armed.current = true; }
        video.muted = true;
        video.play().catch(() => {});
      } else if (!video.paused) {
        video.pause();
      }
    }, { threshold: 0.4 });
    observer.observe(el);
    return () => observer.disconnect();
  }, [src]);

  function open() {
    preview.current?.pause();
    const d = dialog.current!;
    const v = full.current!;
    d.showModal();
    v.muted = false;
    try { v.currentTime = 0; } catch {}
    v.play().catch(() => {});
  }

  function closed() {
    const v = full.current!;
    v.pause();
    try { v.currentTime = 0; } catch {}
    const r = frame.current!.getBoundingClientRect();
    if (armed.current && r.bottom > 0 && r.top < window.innerHeight) preview.current?.play().catch(() => {});
  }

  return (
    <>
      <button ref={frame} type="button" className="video-frame group" aria-haspopup="dialog" aria-label="Watch the WebQA explainer video" onClick={open}>
        <span className="video-screen">
          {/* The thumbnail stays until the preview's first frame is drawn, so nothing flashes black. */}
          <span className={`video-thumb${previewing ? ' is-hidden' : ''}`}>{children}</span>
          <video
            ref={preview}
            muted
            loop
            playsInline
            preload="none"
            tabIndex={-1}
            aria-hidden="true"
            onPlaying={() => setPreviewing(true)}
          />
        </span>
        <span className="video-play" aria-hidden="true">
          <svg width="28" height="32" viewBox="0 0 28 32" fill="none"><path d="M26.5 14.268c1.333.77 1.333 2.694 0 3.464L3.25 30.99c-1.333.77-3-.192-3-1.732V2.742C.25 1.202 1.917.24 3.25 1.01L26.5 14.268z" fill="currentColor" /></svg>
        </span>
      </button>

      <dialog
        ref={dialog}
        className="video-dialog"
        aria-label="WebQA explainer video"
        onClose={closed}
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      >
        <form method="dialog" className="video-dialog-close">
          <button type="submit">
            Close
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </form>
        <div className="video-dialog-body">
          <video ref={full} src={src} controls playsInline preload="none" />
          <a href={ctaHref} className="btn btn-primary mx-auto mt-5 flex w-fit min-w-[9.25rem]">Get Started</a>
        </div>
      </dialog>
    </>
  );
}
