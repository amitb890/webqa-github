'use client';
// Typing text in the homepage heading. Same words and timing as the live site. The first word is in the
// server HTML, so the heading reads correctly before this runs, for search engines, and with JavaScript off.
import { useEffect, useState } from 'react';

const LETTER_DELAY = 75; // ms per letter
const WORD_STAY = 2000; // ms a finished word stays on screen

export default function TypingText({ words }: { words: string[] }) {
  const [text, setText] = useState(words[0]);
  useEffect(() => {
    if (words.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let word = 0, letters = words[0].length, deleting = true;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      if (deleting) { letters -= 1; if (letters === 0) { deleting = false; word = (word + 1) % words.length; } }
      else letters += 1;
      setText(words[word].slice(0, letters));
      const finished = !deleting && letters === words[word].length;
      if (finished) deleting = true;
      timer = setTimeout(step, finished ? WORD_STAY : LETTER_DELAY);
    };
    timer = setTimeout(step, WORD_STAY);
    return () => clearTimeout(timer);
  }, [words]);
  return <span className="typing-text">{text}</span>;
}
