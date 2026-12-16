// @webqa/exports: downloads (PDF, Excel, CSV) of an analysis report or a tool run. See README.md.
//
//   const doc = analysisDocument(report, link);          // or toolDocument(run)
//   const file = await renderExport(doc, 'pdf');          // { body, contentType, fileName }
import { renderCsv } from './csv.ts';
import { CONTENT_TYPE, fileName } from './format.ts';
import type { ExportDocument, ExportFormat } from './model.ts';
import { renderXlsx } from './xlsx.ts';

export type { ExportDocument, ExportFormat, AnalysisDocument, ToolDocument, ExportCheck, ToolEntry } from './model.ts';
export { FORMATS, isFormat, RESULT_LABEL } from './model.ts';
export { analysisDocument, exportCheck, toolDocument } from './build.ts';
export type { AnalysisInput, ToolResultInput, ToolRunInput } from './build.ts';
export { CONTENT_TYPE, EXTENSION, fileName } from './format.ts';
export { tabular } from './tabular.ts';
export { csvCell, renderCsv } from './csv.ts';
export { renderXlsx } from './xlsx.ts';

export type ExportFile = { body: Uint8Array; contentType: string; fileName: string };

/** Builds one download. The PDF renderer is loaded on first use (it is the heavy part), so CSV and Excel stay light. */
export async function renderExport(doc: ExportDocument, format: ExportFormat): Promise<ExportFile> {
  let body: Uint8Array;
  if (format === 'csv') body = new TextEncoder().encode(renderCsv(doc));
  else if (format === 'xlsx') body = await renderXlsx(doc);
  else body = await (await import('./pdf/render.tsx')).renderPdf(doc);
  return { body, contentType: CONTENT_TYPE[format], fileName: fileName(doc, format) };
}
