// Downloads a generated file (PDF, Excel, CSV) from the export routes (see server/exports.ts). It fetches the file, then saves
// it under the name the server chose, so the page can show "Preparing..." while the PDF is built and a message if it fails
// (a plain link would show the browser's error page instead).
export type ExportFormat = 'pdf' | 'xlsx' | 'csv';

/** The address of a download. `kind` is the report of a test ('tests') or a saved tool run ('tool-runs'). */
export const exportUrl = (kind: 'tests' | 'tool-runs', id: string | number, format: ExportFormat) => `/api/${kind}/${id}/export?format=${format}`;

const nameFrom = (header: string | null, fallback: string) => /filename="?([^";]+)"?/i.exec(header ?? '')?.[1] ?? fallback;

/** Fetches `url` and saves the file. Throws an Error whose message can be shown to the visitor. */
export async function downloadFile(url: string, fallbackName: string): Promise<void> {
  let res: Response;
  try {
    res = await fetch(url, { credentials: 'same-origin' });
  } catch {
    throw new Error('Could not reach Webqa. Check your connection and try again.');
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error ?? 'The file could not be created. Please try again.');
  }
  const blob = await res.blob();
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = nameFrom(res.headers.get('content-disposition'), fallbackName);
  a.rel = 'noopener';
  document.body.append(a);
  a.click();
  a.remove();
  // Give the browser a moment to start the save before the file is released.
  setTimeout(() => URL.revokeObjectURL(href), 30_000);
}
