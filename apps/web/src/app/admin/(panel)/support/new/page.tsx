// Admin: write a new support article. Same editor as articles, with FAQs and no featured image.
import AdminPage from '@/components/admin/AdminPage';
import ArticleEditor from '@/components/admin/ArticleEditor';
import { supportCategories } from '@/lib/support';

export const metadata = { title: 'New support article' };

export default function NewSupportArticle() {
  return (
    <AdminPage title="New support article" crumbs={[{ label: 'Support', href: '/admin/support' }, { label: 'New article' }]}>
      <ArticleEditor base="support" categories={supportCategories.map((c) => ({ value: c.slug, label: c.name }))} faqs={[]} />
    </AdminPage>
  );
}
