'use client';
// The loader's picture: a random one of version 1's loader GIFs (public/loader/loader-N.webp) for each test,
// never the same one twice in a row. Used by the analysis loader and the tool pages' loader.
import { useEffect, useState } from 'react';
import { STORAGE } from '@/lib/site';

export const LOADER_PICTURES = 15;

export function useLoaderPicture(): number | null {
  const [picture, setPicture] = useState<number | null>(null);
  useEffect(() => {
    let last = 0;
    try { last = Number(localStorage.getItem(STORAGE.loaderPicture)); } catch { /* ignore */ }
    let n: number;
    do { n = 1 + Math.floor(Math.random() * LOADER_PICTURES); } while (LOADER_PICTURES > 1 && n === last);
    try { localStorage.setItem(STORAGE.loaderPicture, String(n)); } catch { /* ignore */ }
    setPicture(n);
  }, []);
  return picture;
}
