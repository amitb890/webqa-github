// Blue "Hi, how can we help?" banner with the search box, on every support page.
// The search box sends the visitor to /support/search?q=...
import Img from '@/components/ui/Img';

export default function SupportHero({ headingLevel = 'h1', query = '' }: { headingLevel?: 'h1' | 'p'; query?: string }) {
  const Heading = headingLevel;
  return (
    <section className="pt-6 md:pt-8">
      <div className="container-x">
        <div className="sp-hero">
          <Img src="support/banner.png" alt="" sizes="(min-width: 76rem) 72rem, 100vw" className="sp-hero-bg" eager />
          <div className="sp-hero-inner">
            <Heading className="sp-hero-title">Hi, how can we help?</Heading>
            <form action="/support/search" method="get" role="search" className="sp-search">
              <label htmlFor="sp-q" className="sr-only">Search the help centre</label>
              <input id="sp-q" name="q" type="search" placeholder="Search the topic…" autoComplete="off" defaultValue={query} maxLength={200} />
              <button type="submit" aria-label="Search">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
