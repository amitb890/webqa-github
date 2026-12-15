'use client';
// Progress from 0 to 1 (eased) over `duration` ms, starting when `ref` first comes into view (at once if it
// already is). With the reduced-motion setting it is 1 from the start. Browsers pause requestAnimationFrame
// in a background tab; a timer keeps the animation going there, so a report opened in another tab still ends
// on the right value.
import { useEffect, useState } from 'react';

const ease = (t: number) => 1 - (1 - t) ** 3;

export function useAnimateOnce(ref: React.RefObject<Element | null>, duration: number): number {
  const [p, setP] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setP(1); return; }
    let stopped = false;
    const nextFrame = (fn: (now: number) => void) => {
      let done = false;
      const go = () => { if (!done && !stopped) { done = true; fn(performance.now()); } };
      requestAnimationFrame(go);
      setTimeout(go, 50);
    };
    const play = () => {
      const start = performance.now();
      const frame = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        setP(ease(t));
        if (t < 1) nextFrame(frame);
      };
      nextFrame(frame);
    };
    const r = el.getBoundingClientRect();
    if ((r.bottom > 0 && r.top < window.innerHeight && r.height > 0) || !('IntersectionObserver' in window)) { play(); return () => { stopped = true; }; }
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      seen.disconnect();
      play();
    }, { threshold: 0.5 });
    seen.observe(el);
    return () => { stopped = true; seen.disconnect(); };
  }, [ref, duration]);
  return p;
}
