// Help centre home: https://webqa.co/support. Design: Design/version-1/website/support/support-home.png
import Link from 'next/link';
import ArticlesCta from '@/components/articles/ArticlesCta';
import SupportHero from '@/components/support/SupportHero';
import SupportIcon from '@/components/support/SupportIcon';
import { inCategory, supportCategories, supportUrl } from '@/lib/support';
import { pageMetadata } from '@/lib/seo';
import '@/styles/articles.css';
import '@/styles/support.css';

export const metadata = pageMetadata({
  path: '/support',
  title: 'Support | Webqa',
  description: 'Help with Webqa: getting started, your account, billing, the free SEO tools and answers to common questions.',
});

export default function SupportPage() {
  return (
    <>
      <SupportHero />
      <section className="section pt-10 md:pt-12">
        <div className="container-x">
          <h2 className="sr-only">Help topics</h2>
          <div className="sp-cats">
            {supportCategories.map((c) => {
              const n = inCategory(c.slug).length;
              return (
                <Link key={c.slug} href={supportUrl(c.slug)} className="sp-cat">
                  <SupportIcon name={c.icon} className="sp-cat-icon" />
                  <span>
                    <span className="sp-cat-title">{c.name}</span>
                    <span className="sp-cat-text">{c.description}</span>
                    <span className="sp-cat-count">{n} article{n === 1 ? '' : 's'}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>
      <ArticlesCta />
    </>
  );
}
