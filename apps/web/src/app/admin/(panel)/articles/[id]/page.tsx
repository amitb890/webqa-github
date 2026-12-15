// Admin: edit an article, e.g. /admin/articles/3. The list is content/admin/articles.json; the article text comes
// from content/articles/<slug>.json (the imported live articles).
// TODO backend: load the article from the database by id.
import { notFound } from 'next/navigation';
import AdminPage from '@/components/admin/AdminPage';
import ArticleEditor from '@/components/admin/ArticleEditor';
import { articles, categories } from '@/lib/admin-sample';
import { articles as content } from '@/lib/articles';

export const metadata = { title: 'Edit article' };
export const dynamicParams = false;
export const generateStaticParams = () => articles.map((a) => ({ id: String(a.id) }));

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export default async function EditArticle({ params }: PageProps<'/admin/articles/[id]'>) {
  const { id } = await params;
  const article = articles.find((a) => String(a.id) === id);
  if (!article) notFound();
  const html = content.find((c) => c.slug === article.slug)?.html ?? `<p>${escape(article.excerpt)}</p>`;
  return (
    <AdminPage title="Edit article" crumbs={[{ label: 'Articles', href: '/admin/articles' }, { label: 'Edit' }]}>
      <ArticleEditor item={{ ...article, html }} categories={categories.map((c) => ({ value: c, label: c }))} />
    </AdminPage>
  );
}
