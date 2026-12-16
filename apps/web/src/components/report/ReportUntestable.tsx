// A test whose page could not be tested (e.g. it was down when the test ran again).
import RunAnotherTest from './RunAnotherTest';
import '@/styles/report.css';

export default function ReportUntestable({ url, message }: { url: string; message: string }) {
  return (
    <div className="container-x">
      <div className="card rp-missing">
        <h1>This page could not be tested</h1>
        <p className="rp-url"><span>{url}</span></p>
        <p>{message}</p>
      </div>
      <RunAnotherTest text="Test the page again, or test another page." />
    </div>
  );
}
