'use client';
// Draws a tool's results table (window.ToolsTable from public/tools-table/) in a box. Used after Test Now on a tool
// page and on a saved run (/tools/<slug>/archive/<id>), so both look the same.
import Script from 'next/script';
import type { FixDoc } from '@webqa/checks/advice-types';
import { TABLES } from './tables';
import type { ToolResult } from './tables/types';
import { exportUrl } from '@/lib/client/download';

/** What POST /api/tools/:check answers (and what a saved run holds). */
export type ToolAnswer = { test: string; rules: unknown; results: ToolResult<unknown>[]; archive?: string | null };

/** Fills `box` with the results table; `onFix` opens the "How to fix this" window for a row. False if it could not. */
export function renderResults(box: HTMLElement, check: string, answer: ToolAnswer, onFix: (doc: FixDoc) => void): boolean {
  const table = TABLES[check];
  if (!table || !window.ToolsTable) return false;
  box.hidden = false;
  box.replaceChildren(); // a new table each time: the visible columns depend on the rules
  const rows = table.rows(answer.results, answer.rules);
  // The downloads (PDF, Excel, CSV) are built on the server from the saved run, so they need its id (the last part of the
  // archive address). A run that could not be saved falls back to the table's own CSV / Excel of what it shows.
  const runId = answer.archive?.split('/').pop();
  const downloads = runId ? { pdf: exportUrl('tool-runs', runId, 'pdf'), xlsx: exportUrl('tool-runs', runId, 'xlsx'), csv: exportUrl('tool-runs', runId, 'csv') } : undefined;
  window.ToolsTable.create(box, { columns: table.columns(window.ToolsTable), visible: table.visible(answer.rules), data: rows, fileName: `${check}-results`, downloads });
  box.onclick = (ev) => {
    const btn = (ev.target as Element).closest<HTMLElement>('[data-fix]');
    const row = btn && rows.find((r) => r.url === btn.dataset.fix);
    if (row?.fix) onFix(row.fix);
  };
  return true;
}

/** Waits for the table script (loaded by <TableScripts>), up to 15 seconds. */
export function whenTableReady(): Promise<boolean> {
  return new Promise((resolve) => {
    const started = Date.now();
    const tick = () => {
      if (window.ToolsTable) resolve(true);
      else if (Date.now() - started > 15_000) resolve(false);
      else setTimeout(tick, 100);
    };
    tick();
  });
}

/** The results table's styles and scripts (from the tools-page-table prototype). SheetJS is for the XLSX download. */
export function TableScripts({ strategy = 'lazyOnload' }: { strategy?: 'lazyOnload' | 'afterInteractive' }) {
  return (
    <>
      <link rel="stylesheet" href="/tools-table/css/tools-page-table.css" precedence="default" />
      <Script src="/tools-table/js/vendor/xlsx.full.min.js" strategy="lazyOnload" />
      <Script src="/tools-table/js/tools-page-table.js" strategy={strategy} />
    </>
  );
}
