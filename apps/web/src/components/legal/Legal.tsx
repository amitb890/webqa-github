// Layout for long text pages (privacy policy, terms of use): a contents list beside the text.
import './legal.css';

type Props = { heading: string; updated: string; draft?: boolean; sections: { id: string; title: string }[]; children: React.ReactNode };

export default function Legal({ heading, updated, draft = false, sections, children }: Props) {
  return (
    <>
      <section className="bg-white">
        <div className="container-x py-12 md:py-16">
          <h1 className="h-display !text-[clamp(2rem,1.3rem+3vw,3.25rem)]">{heading}</h1>
          <p className="mt-3 text-muted">Last updated: {updated}</p>
          {draft && (
            <p className="mt-6 max-w-3xl rounded-xl bg-amber-soft px-5 py-4 text-[0.9375rem] text-amber-ink">
              <strong className="font-medium">Draft, not yet reviewed.</strong> This text was written from how the product works and has not been checked by a lawyer.
              Highlighted items in square brackets still need to be filled in.
            </p>
          )}
        </div>
      </section>
      <section className="section pt-10 md:pt-14">
        <div className="container-x grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
          <nav className="lg:sticky lg:top-24 lg:self-start" aria-label="On this page">
            <p className="mb-3 text-xs font-medium uppercase tracking-wider text-muted">On this page</p>
            <ol className="grid gap-1 text-[0.9375rem]">
              {sections.map((s, i) => (
                <li key={s.id}><a href={`#${s.id}`} className="block rounded-lg px-3 py-1.5 text-body no-underline hover:bg-brand-50 hover:text-brand-600">{i + 1}. {s.title}</a></li>
              ))}
            </ol>
          </nav>
          <article className="legal max-w-3xl">{children}</article>
        </div>
      </section>
    </>
  );
}
