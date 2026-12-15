'use client';
// Shown when a report is opened before its test has finished: follows the progress, then shows the report.
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client/api';
import '@/styles/report.css';

export default function ReportPending({ id, url }: { id: number; url: string }) {
  const router = useRouter();
  useEffect(() => {
    let stop = false;
    const poll = async () => {
      while (!stop) {
        await new Promise((r) => setTimeout(r, 1500));
        const res = await api<{ status: string }>(`/api/tests/${id}`);
        if (res.ok && !['queued', 'running'].includes(res.data.status)) { router.refresh(); return; }
      }
    };
    poll();
    return () => { stop = true; };
  }, [id, router]);
  return (
    <div className="container-x">
      <div className="card rp-missing" role="status">
        <h1>We are running your test, please wait…</h1>
        <p className="rp-url"><span>{url}</span></p>
        <p>This page shows the report as soon as every check is done.</p>
      </div>
    </div>
  );
}
