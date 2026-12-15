// Admin: edit a support article, e.g. /admin/support/recover-or-change-your-password.
// Loads content/support/<slug>.json. TODO backend: load from the database instead.
import { notFound } from 'next/navigation';
import AdminPage from '@/components/admin/AdminPage';
import ArticleEditor from '@/components/admin/ArticleEditor';
import { allSupportArticles, supportCategories } from '@/lib/support';

export const metadata = { title: 'Edit support article' };
export const dynamicParams = false;
export const generateStaticParams = () => allSupportArticles.map((a) => ({ slug: a.slug }));

export default async function EditSupportArticle({ params }: PageProps<'/admin/support/[slug]'>) {
  const { slug } = await params;
  const article = allSupportArticles.find((a) => a.slug === slug);
  if (!article) notFound();
  return (
    <AdminPage title="Edit support article" crumbs={[{ label: 'Support', href: '/admin/support' }, { label: 'Edit' }]}>
      <ArticleEditor base="support" item={article} categories={supportCategories.map((c) => ({ value: c.slug, label: c.name }))} faqs={article.faqs} />
    </AdminPage>
  );
}
