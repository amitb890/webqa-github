// One article in a list: title, short text, arrow. Used on category pages and search results.
import Link from 'next/link';
import { supportUrl, type SupportArticle } from '@/lib/support';

export default function SupportRow({ article, children }: { article: SupportArticle; children?: React.ReactNode }) {
  return (
    <Link href={supportUrl(article.slug)} className="sp-row">
      <span className="min-w-0">
        <span className="sp-row-title">{article.title}</span>
        <span className="sp-row-text">{children ?? article.excerpt}</span>
      </span>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>
    </Link>
  );
}
