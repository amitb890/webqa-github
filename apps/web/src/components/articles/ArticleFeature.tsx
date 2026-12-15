/* eslint-disable @next/next/no-img-element -- article pictures are served as they are from public/articles */
// The large article at the top of /articles and of each category page.
import Link from 'next/link';
import { articleUrl, type Article } from '@/lib/articles';
import ArticleTags from './ArticleTags';

export default function ArticleFeature({ article }: { article: Article }) {
  return (
    <article className="art-feature">
      <Link href={articleUrl(article)} className="art-feature-img" tabIndex={-1} aria-hidden="true">
        {article.image && <img src={article.image.src} width={article.image.width} height={article.image.height} alt="" fetchPriority="high" decoding="async" />}
      </Link>
      <div>
        <ArticleTags article={article} />
        <h2><Link href={articleUrl(article)}>{article.title}</Link></h2>
        <p className="mt-4 text-body">{article.excerpt}</p>
        <Link href={articleUrl(article)} className="link-arrow mt-5" aria-label={`Read article: ${article.title}`}>Read article</Link>
      </div>
    </article>
  );
}
