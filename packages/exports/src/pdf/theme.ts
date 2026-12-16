// The PDF's look. Colours are the website's (apps/web/src/styles/global.css and report.css) so the file and the site match.
// A4 in points (1 pt = 1/72 inch). Change a colour or a size here, not in the components.
import type { ResultStatus } from '../model.ts';

export const COLOR = {
  ink: '#1b2230',
  body: '#3d4859',
  muted: '#7c8798',
  line: '#e2e8f3',
  lineStrong: '#cfd8e8',
  page: '#f6f8fc',
  white: '#ffffff',
  brand: '#1e5fc2',
  brandDark: '#184e9f',
  brandSoft: '#edf3fd',
  brandLine: '#d9e6fb',
} as const;

/** Each result status: strong colour (text, icons, bars), soft colour (backgrounds), and the label. */
export const STATUS: Record<ResultStatus, { main: string; soft: string; border: string; label: string }> = {
  pass: { main: '#3f8a17', soft: '#eef7e6', border: '#cfe6bd', label: 'Pass' },
  warn: { main: '#c9730a', soft: '#fdf1dc', border: '#f3d9a8', label: 'Warning' },
  fail: { main: '#dc3d35', soft: '#fde9e6', border: '#f5c4be', label: 'Fail' },
  'not-tested': { main: '#6b7686', soft: '#eef1f6', border: '#d8dee9', label: 'Not tested' },
};

export const PAGE = {
  /** Space around the content. The running header (pages after the first) and the footer sit inside top / bottom. */
  marginX: 40,
  top: 58,
  bottom: 54,
} as const;

export const FONT_SIZE = { h1: 22, h2: 14, h3: 11, body: 9.5, small: 8.5, tiny: 7.5 } as const;
