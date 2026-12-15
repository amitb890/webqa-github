// Admin: write a new article. The editor itself is components/admin/ArticleEditor.tsx.
import AdminPage from '@/components/admin/AdminPage';
import ArticleEditor from '@/components/admin/ArticleEditor';
import { categories } from '@/lib/admin-sample';

export const metadata = { title: 'New article' };

export default function NewArticle() {
  return (
    <AdminPage title="New article" crumbs={[{ label: 'Articles', href: '/admin/articles' }, { label: 'New article' }]}>
      <ArticleEditor categories={categories.map((c) => ({ value: c, label: c }))} />
    </AdminPage>
  );
}
