// A test whose page could not be tested (e.g. it was down when the test ran again).
import AuditForm from '@/components/forms/AuditForm';
import '@/styles/report.css';

export default function ReportUntestable({ url, message }: { url: string; message: string }) {
  return (
    <div className="container-x">
      <div className="card rp-missing">
        <h1>This page could not be tested</h1>
        <p className="rp-url"><span>{url}</span></p>
        <p>{message}</p>
      </div>
      <div className="card rp-again">
        <div className="rp-again-copy">
          <h2>Run another test</h2>
          <p>Test the page again, or test another page.</p>
        </div>
        <AuditForm inputId="again-url" source="report" className="rp-again-form" />
      </div>
    </div>
  );
}
