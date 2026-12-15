// A report address with an id that is not known.
import Link from 'next/link';
import '@/styles/report.css';

export default function ReportNotFound() {
  return (
    <section className="section rp-section">
      <div className="container-x">
        <div className="card rp-missing">
          <h1>We could not find this test</h1>
          <p>This report does not exist. Check the address, or find the test in Previous Tests.</p>
          <div className="rp-missing-links">
            <Link className="btn btn-primary" href="/">Test a page</Link>
            <Link className="btn btn-outline" href="/test-archive">Previous tests</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
