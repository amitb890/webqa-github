// "Run another test": the call to action at the end of a report (and under a page that could not be tested).
// Same look as the homepage's closing call to action (light gradient, the WebQA W in the corner).
// Styles: .rp-again in styles/report.css.
import AuditForm from '@/components/forms/AuditForm';
import Img from '@/components/ui/Img';

const POINTS = ['Free to use', 'No sign-up needed', 'PDF, Excel and CSV downloads'];

export default function RunAnotherTest({ text }: { text: string }) {
  return (
    <section className="rp-again" aria-labelledby="rp-again-title">
      <Img src="home/w.png" alt="" width={300} className="rp-again-w" />
      <div className="rp-again-copy">
        <h2 id="rp-again-title" className="h-section">Run another test</h2>
        <p>{text}</p>
      </div>
      <AuditForm inputId="again-url" variant="hero" source="report" placeholder="Enter a URL to conduct a test" className="rp-again-form" />
      <ul className="rp-again-points">
        {POINTS.map((p) => (
          <li key={p}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
            {p}
          </li>
        ))}
      </ul>
    </section>
  );
}
