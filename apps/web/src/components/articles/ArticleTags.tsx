// Tag pills. The category pill links to its category page; other tags are labels only.
import Link from 'next/link';
import { categoryUrl, type Article } from '@/lib/articles';

export default function ArticleTags({ article }: { article: Article }) {
  return (
    <div className="art-tags">
      <Link href={categoryUrl(article.category)} className="art-tag">{article.category}</Link>
      {article.tags.filter((t) => t !== article.category).map((t) => <span key={t} className="art-tag">{t}</span>)}
    </div>
  );
}
