// "Let our team fix these issues for you": the call to action at the end of a report that found issues.
// Links to /services (a placeholder page until the services page is written). Styles: .fix-cta in styles/report.css.
// The card lists this report's own failing tests (up to four) as they would look after a fix and a retest. It is an
// illustration, so it is hidden from screen readers; the real results are in the report above it.
// TODO (Amit): confirm the wording against the actual service offer before going live.
import Link from 'next/link';

const MAX_ITEMS = 4;

type Issue = { key: string; label: string; status: 'warn' | 'fail' | 'pass' };

export default function FixServicesCta({ issues }: { issues: Issue[] }) {
  const shown = issues.slice(0, MAX_ITEMS);
  const more = issues.length - shown.length;

  return (
    <section className="fix-cta" aria-labelledby="fix-cta-title">
      <div className="fix-cta-copy">
        <p className="fix-cta-eyebrow">Webqa fix service</p>
        <h2 id="fix-cta-title">Let our team fix these issues for you.</h2>
        <p className="fix-cta-text">
          You have the list of what needs fixing. If you don’t have the time or a developer to work through it, our team makes the changes
          and tests your pages again, so you get a new report that shows every fix.
        </p>
        <Link href="/services" className="fix-cta-btn">
          See how it works
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
        </Link>
      </div>

      <div className="fix-cta-card" aria-hidden="true">
        <div className="fix-cta-card-head">
          <p className="fix-cta-card-title">After our fixes</p>
          <p className="fix-cta-card-sub">This page, tested again</p>
        </div>
        <ul>
          {shown.map((i) => (
            <li key={i.key}>
              <span className="fix-cta-item">{i.label}</span>
              <span className={`rt-badge is-${i.status} fix-cta-before`}>{i.status === 'warn' ? 'Warning' : 'Fail'}</span>
              <svg className="fix-cta-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              <span className="rt-badge is-pass">Pass</span>
            </li>
          ))}
        </ul>
        {more > 0 && <p className="fix-cta-more">and {more} more</p>}
      </div>
    </section>
  );
}
