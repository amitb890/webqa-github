/* eslint-disable @next/next/no-img-element -- article pictures are served as they are from public/articles */
import Link from 'next/link';
import { articleUrl, type Article } from '@/lib/articles';
import ArticleTags from './ArticleTags';

export default function ArticleCard({ article }: { article: Article }) {
  return (
    <article className="art-card">
      <Link href={articleUrl(article)} className="art-card-img" tabIndex={-1} aria-hidden="true">
        {article.image && <img src={article.image.src} width={article.image.width} height={article.image.height} alt="" loading="lazy" decoding="async" />}
      </Link>
      <ArticleTags article={article} />
      <h3><Link href={articleUrl(article)}>{article.title}</Link></h3>
    </article>
  );
}
