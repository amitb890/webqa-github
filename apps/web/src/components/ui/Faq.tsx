// Questions open and close with the native <details> element (one open at a time): no JavaScript needed.
import './faq.css';

export type FaqItem = { q: string; a: string; list?: string[] };

export default function Faq({ title = 'Frequently Asked Questions', items }: { title?: string; items: FaqItem[] }) {
  return (
    <section className="section">
      <div className="container-x">
        <h2 className="h-section text-center">{title}</h2>
        <div className="mx-auto mt-10 grid max-w-3xl gap-3">
          {items.map((it) => (
            <details key={it.q} className="faq card px-5 py-1 shadow-none open:bg-brand-50/60 md:px-6" name="faq">
              <summary className="flex items-center justify-between gap-4 py-4 font-medium text-ink">
                {it.q}
                <span className="faq-caret" aria-hidden="true" />
              </summary>
              <div className="pb-5 text-[0.9875rem]">
                <p>{it.a}</p>
                {it.list && <ul className="mt-3 list-disc space-y-1.5 pl-5">{it.list.map((li) => <li key={li}>{li}</li>)}</ul>}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
