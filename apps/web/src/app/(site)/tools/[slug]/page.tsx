// One page for every tool whose article is in src/content/tools/<slug>.json (pre-rendered at build time).
import { notFound } from 'next/navigation';
import ToolLayout from '@/components/tools/ToolLayout';
import { toolArticle, toolArticleSlugs } from '@/lib/tool-articles';
import { pageMetadata } from '@/lib/seo';

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => toolArticleSlugs().map((slug) => ({ slug }));

export async function generateMetadata({ params }: Props) {
  const a = toolArticle((await params).slug);
  if (!a) return {};
  return pageMetadata({ path: `/tools/${a.slug}`, title: a.title, description: a.description, ogImage: a.ogImage ?? undefined });
}

export default async function ToolPage({ params }: Props) {
  const a = toolArticle((await params).slug);
  if (!a) notFound();
  return (
    <ToolLayout slug={a.slug} sections={a.sections} faqs={a.faqs} faqTitle={a.faqTitle}>
      <div dangerouslySetInnerHTML={{ __html: a.html }} />
    </ToolLayout>
  );
}
