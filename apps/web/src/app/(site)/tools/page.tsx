import { toolGroups } from '@webqa/config';
import ToolsBrowser from '@/components/tools/ToolsBrowser';
import ToolsCta from '@/components/tools/ToolsCta';
import { pageMetadata } from '@/lib/seo';

// The four groups and their tools come from packages/config/src/tools.json.
export const metadata = pageMetadata({
  path: '/tools',
  title: 'Free SEO Tools For Your Website | Webqa',
  description: 'Free SEO tools to extract data from your website: meta tags, images, headings, page speed, coding best practices, security headers and sitemaps.',
});

export default function ToolsPage() {
  return (
    <>
      <section className="container-x pb-8 pt-14 text-center md:pt-20">
        <h1 className="h-display mx-auto max-w-3xl"><span className="text-brand-600">Free SEO Tools</span> to Extract Data from Your Website</h1>
        <p className="lead mx-auto mt-5 max-w-3xl">Use our range of free seo tools to extract seo data for your website. From meta tags, to images, to headings, page speed, coding best practices to sitemaps, we have got you covered.</p>
      </section>
      <ToolsBrowser groups={toolGroups} />
      <ToolsCta />
    </>
  );
}
