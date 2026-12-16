// The shared part of the download routes (api/tests/:id/export and api/tool-runs/:id/export): checks the format, limits how many
// files are built at once, and answers with the file. The documents themselves come from packages/exports.
import 'server-only';
import { isFormat, renderExport, type ExportDocument, type ExportFormat } from '@webqa/exports';
import { createLimiter } from './limit';
import { SERVER } from './config';
import { error, rateLimited } from './http';

const limit = createLimiter(SERVER.exportConcurrency);
/** More than this many downloads waiting: tell the visitor to try again rather than hold the connection for minutes. */
const MAX_WAITING = 25;

/** `?format=pdf|xlsx|csv` -> the format, or a 400 answer. */
export function formatOf(req: Request): ExportFormat | Response {
  const format = new URL(req.url).searchParams.get('format');
  return isFormat(format) ? format : error('Choose a format: pdf, xlsx or csv.', 400);
}

/**
 * Builds and sends one download. `load` returns the document, or null when there is nothing to download (answers 404), or a
 * Response to send as it is (e.g. "the test is still running").
 */
export async function downloadResponse(req: Request, load: (format: ExportFormat) => Promise<ExportDocument | Response | null>): Promise<Response> {
  const format = formatOf(req);
  if (typeof format !== 'string') return format;
  const limited = rateLimited(req, 'export', SERVER.exportRateLimitPerMinute);
  if (limited) return limited;

  const doc = await load(format);
  if (!doc) return error('Unknown test.', 404);
  if (doc instanceof Response) return doc;
  if (limit.waiting() >= MAX_WAITING) return error('Many downloads are being prepared right now. Please try again in a moment.', 503, { 'retry-after': '10' });

  try {
    const started = Date.now();
    const file = await limit(() => renderExport(doc, format));
    console.log(`[exports] ${doc.kind} ${format} ${(file.body.length / 1024).toFixed(0)} KB ${Date.now() - started} ms`);
    return new Response(file.body as BodyInit, {
      headers: {
        'content-type': file.contentType,
        'content-length': String(file.body.length),
        // The file name is made of letters, digits, dots and dashes only (packages/exports/src/format.ts).
        'content-disposition': `attachment; filename="${file.fileName}"`,
        'cache-control': 'private, no-store',
        'x-content-type-options': 'nosniff',
        // The browser script reads the file name from this header (same site, but be explicit).
        'access-control-expose-headers': 'content-disposition',
      },
    });
  } catch (e) {
    console.error('[exports] could not build the file', e);
    return error('The file could not be created. Please try again.', 500);
  }
}
