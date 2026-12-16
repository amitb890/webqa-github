// Small helpers shared by the renderers: dates and file names.
import type { ExportDocument, ExportFormat } from './model.ts';

const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const TIME = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'UTC' });

/** "15 Dec 2026, 06:03 UTC". Files show UTC because the server does not know the reader's time zone. */
export const formatDateTime = (iso: string) => `${DATE.format(new Date(iso))}, ${TIME.format(new Date(iso))} UTC`;
export const formatDate = (iso: string) => DATE.format(new Date(iso));

/** "https://www.example.com/a/b" -> "example.com". Bad input gives ''. */
export function hostOf(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./i, ''); } catch { return ''; }
}

/** Safe in a file name on every system: letters, numbers, dots and dashes. */
const slug = (s: string) => s.normalize('NFKD').replace(/[^\w.-]+/g, '-').replace(/-+/g, '-').replace(/^[-.]+|[-.]+$/g, '').slice(0, 60);

export const EXTENSION: Record<ExportFormat, string> = { pdf: 'pdf', xlsx: 'xlsx', csv: 'csv' };
export const CONTENT_TYPE: Record<ExportFormat, string> = {
  pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv; charset=utf-8',
};

/**
 * The file name of a download:
 *   analysis: webqa-report-<site>-<test id>.pdf            e.g. webqa-report-problogger.com-102317.pdf
 *   tool run: webqa-<tool>-<site or "N-urls">-<date>.xlsx   e.g. webqa-meta-title-example.com-2026-12-15.xlsx
 */
export function fileName(doc: ExportDocument, format: ExportFormat): string {
  const ext = EXTENSION[format];
  if (doc.kind === 'analysis') return `webqa-report-${slug(hostOf(doc.url)) || 'page'}-${doc.id}.${ext}`;
  const first = doc.entries[0]?.url ?? '';
  const site = doc.entries.length === 1 ? slug(hostOf(first)) : `${doc.entries.length}-urls`;
  return `webqa-${doc.tool.slug}-${site || 'results'}-${doc.testedAt.slice(0, 10)}.${ext}`;
}
