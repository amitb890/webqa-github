'use client';
// The results table of a saved tool run (/tools/<slug>/archive/<id>).
import { useEffect, useRef, useState } from 'react';
import type { FixDoc } from '@webqa/checks/advice-types';
import FixDialog from '@/components/report/FixDialog';
import { renderResults, TableScripts, whenTableReady, type ToolAnswer } from './results';

export default function ArchivedResults({ check, answer }: { check: string; answer: ToolAnswer }) {
  const box = useRef<HTMLDivElement>(null);
  const [fix, setFix] = useState<FixDoc | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    whenTableReady().then((ok) => {
      if (live && !(ok && box.current && renderResults(box.current, check, answer, setFix))) setFailed(true);
    });
    return () => { live = false; };
  }, [check, answer]);

  return (
    <>
      <TableScripts strategy="afterInteractive" />
      <div ref={box} className="tool-results mt-6" />
      {failed && <p className="form-error mt-6" role="alert">The results table could not be loaded. Reload the page to try again.</p>}
      {fix && <FixDialog doc={fix} onClose={() => setFix(null)} />}
    </>
  );
}
