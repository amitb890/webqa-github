'use client';
// Explainer video: the 15 MB file is only downloaded when the visitor presses play.
import { useState } from 'react';

export default function VideoPoster({ src, children }: { src: string; children: React.ReactNode }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="relative mx-auto mt-6 aspect-video max-w-4xl overflow-hidden rounded-2xl bg-ink shadow-lift">
      {playing ? (
        <video src={src} controls autoPlay playsInline className="h-full w-full" />
      ) : (
        <>
          {children}
          <button type="button" className="group absolute inset-0 flex items-center justify-center" aria-label="Watch the WebQA explainer video" onClick={() => setPlaying(true)}>
            <span className="flex h-18 w-18 items-center justify-center rounded-full bg-white/95 text-brand-600 shadow-lift transition-transform group-hover:scale-105">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>
            </span>
          </button>
        </>
      )}
    </div>
  );
}
