'use client';
// A date in the visitor's own time zone ("13 Nov 2026, 5:53 pm"). The server writes it in UTC first.
import { useEffect, useState } from 'react';
import { formatDate } from '@/lib/format';

export default function LocalDate({ iso }: { iso: string }) {
  const [text, setText] = useState(() => formatDate(iso, 'UTC'));
  useEffect(() => setText(formatDate(iso)), [iso]);
  return <time dateTime={iso} suppressHydrationWarning>{text}</time>;
}
