// Turns an ExportDocument into PDF bytes. Pure JavaScript (no browser), so it runs in the Next.js server and in tests alike.
import { renderToBuffer } from '@react-pdf/renderer';
import type { ExportDocument } from '../model.ts';
import { registerFonts } from './fonts.ts';
import { AnalysisPdf } from './analysis.tsx';
import { ToolPdf } from './tool.tsx';

export async function renderPdf(doc: ExportDocument): Promise<Uint8Array> {
  registerFonts();
  const buffer = await renderToBuffer(doc.kind === 'analysis' ? <AnalysisPdf doc={doc} /> : <ToolPdf doc={doc} />);
  return new Uint8Array(buffer);
}
