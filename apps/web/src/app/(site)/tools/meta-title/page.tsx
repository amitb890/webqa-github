// Hand-written tool page (/tools/meta-title); the other tools use src/content/tools/<slug>.json.
import ToolLayout from '@/components/tools/ToolLayout';
import CodeBlock from '@/components/ui/CodeBlock';
import Img from '@/components/ui/Img';
import { pageMetadata } from '@/lib/seo';


// The article text comes from the live Meta Title tool page.
const sections = [
  { id: 'summary', title: 'Quick summary' },
  { id: 'what-is', title: 'What is a meta title?' },
  { id: 'examples', title: 'How meta titles look' },
  { id: 'why', title: 'Why a meta title matters' },
  { id: 'dos-donts', title: "Do's and don'ts" },
  { id: 'good-bad', title: 'Good vs bad examples' },
  { id: 'ranking', title: 'Is it a ranking factor?' },
  { id: 'conclusion', title: 'Conclusion' },
];

const dos = [
  ['Keep it crisp', 'Use 50–60 characters to avoid truncation in search results.'],
  ['Integrate keywords judiciously', 'Include exact match keywords naturally.'],
  ['Ensure accuracy', 'Make sure the title truly reflects the page content.'],
  ['Write for humans first', 'Prioritize clarity and appeal for real people, then fine-tune for search engines.'],
  ['Create curiosity (without clickbait)', 'Use benefit-driven language or a hook that encourages clicks while staying honest.'],
  ['Use action-oriented language', 'Words like learn, discover, get, compare, download can guide users toward taking action.'],
  ['Maintain a consistent style', 'Follow a consistent tone, capitalization style, and branding structure across your site.'],
  ['Test and refine', 'Use A/B testing (where possible) and performance data (CTR, rankings) to tweak underperforming titles.'],
];
const donts = [
  ['Avoid keyword overkill', 'Don’t stuff your meta title with repetitive or awkward keyword phrases.'],
  ['Don’t mislead users', 'Avoid clickbait promises your content doesn’t fulfill; this leads to higher bounces.'],
  ['Don’t duplicate titles', 'Don’t use identical or near-identical titles for multiple pages; it confuses both users and search engines.'],
  ['Don’t waste space', 'Skip vague phrases like “Home” or “Welcome”, which don’t add value.'],
  ['Don’t target everyone', 'Avoid targeting multiple topics in a single meta title.'],
  ['Don’t ignore your brand', 'If your brand has recognition and trust, don’t forget to include it.'],
  ['Don’t over-optimise', 'Excessive capitalization, emojis, or special characters can look spammy and hurt credibility.'],
];
const good = [
  ['Quick & Easy Vegan Chocolate Cake Recipe - Delightful Desserts', 'Clear, descriptive, and benefit-driven. It tells users exactly what they’ll get and adds a brand touch at the end.'],
  ['Top 10 Running Shoes of 2026: Expert Reviews', 'Uses a list format, includes a year for freshness, and highlights that the content is based on expert insights.'],
  ['Ultimate Guide to Growing Roses in Temperate Climates', 'Targets a specific topic and audience (“temperate climates”), thereby promising in-depth, helpful content.'],
  ['How to Build a Successful Freelance Business in 2026', 'The words “How to” signal that this is a guide and the content is instructional and educational in nature.'],
  ['Comparison of Best Budget Smartphones Under $300 – 2026', 'The title is focussed on a price range and year, appealing directly to cost-conscious users.'],
  ['Beginner’s Guide to Yoga Poses: Step by Step Instructions for Flexibility', 'Clear target audience (beginners) and clear benefits (flexibility).'],
];
const bad = [
  ['Vegan Chocolate, Chocolate Vegan, Vegan Cakes, Cakes Vegan', 'Keyword stuffing at its best. It’s repetitive, hard to read, and doesn’t feel trustworthy or user friendly. Moreover, this type of keyword stuffing is a violation of Google search essentials <a href="https://developers.google.com/search/docs/essentials" rel="noopener">quality guidelines</a>.'],
  ['Homepage', 'It doesn’t tell users or search engines anything about what the page is all about.'],
  ['Page 1 - WordPress Site', 'Generic, meaningless labels that provide no context or value in search results.'],
  ['CLICK HERE!!! Best Deals For Christmas - Click Here!', 'Spammy, desperate, and meaningless repetition or call to action without any value.'],
  ['Best Bags, Shoes, Apparel and Skirts for Women', 'Although there is content, the title tag is trying to do many jobs at once. It is oversaturated with broad terms and difficult for search engines to categorize by intent.'],
];
const faqs = [
  { q: 'Is the meta title the same as the H1 header?', a: 'No, while both are important for SEO, the meta title appears in SERPs and browser tabs, while the H1 header appears as the main heading on the page.' },
  { q: 'Does the meta title affect SEO?', a: 'Yes, a relevant and well-optimized meta title can improve rankings and click-through rates from SERPs.' },
  { q: 'What’s the difference between a meta title and a title?', a: 'A meta title is an essential HTML component for optimizing your website. It may differ from the visible title on the page.' },
  { q: 'Where is the meta title?', a: 'The meta title is located within the <code>&lt;head&gt;</code> section of a webpage’s HTML code and displays on the browser tab.' },
  { q: 'How do you write a meta title?', a: 'Make it clear and descriptive, align it with the page’s content, and include the main keyword within 50-60 characters.' },
  { q: 'Is meta title required?', a: 'While not technically required, it’s highly recommended for SEO and better user experience.' },
];

export const metadata = pageMetadata({
  path: '/tools/meta-title',
  title: 'Meta Title Tester: Length, Casing & H1 Checks | Webqa',
  description: 'Validate meta titles in seconds. Set min/max length, casing rules, and “must not equal H1.” Get clear Pass/Fail results and export findings.',
  ogImage: 'tools/meta-title-test.png',
});

export default function MetaTitleToolPage() {
  return (
    <ToolLayout slug="meta-title" sections={sections} faqs={faqs} faqTitle="FAQs on Meta Title" >

      <div className="summary-box" id="summary">
        <h2>Quick summary</h2>
        <p>A meta title, often called a “title tag,” is essentially the title of a webpage.</p>
        <ol>
          <li>The meta title tag content is shown in browser tabs, search results, and social share snippets.</li>
          <li>It strongly influences click-through rates by acting as the first impression and promise of what the page delivers.</li>
          <li>Search engines use the meta title to understand the page’s topic, and it contributes as a ranking factor in SEO.</li>
          <li>Good meta titles are clear, accurate, concise, naturally include key terms, and often reinforce your brand.</li>
          <li>Poor meta titles are vague, stuffed with keywords, duplicated across pages, or overly generic, which confuses both users and search engines.</li>
        </ol>
      </div>

      <h2 id="what-is">What is a Meta Title?</h2>
      <p>The meta title is an HTML element that denotes the title of a webpage. It appears prominently on search engine results pages (SERPs) and on the browser tab. A strategic meta title can significantly impact click-through rates from SERPs, making it essential for user engagement and SEO.</p>
      <p>HTML encapsulates the meta title within a webpage’s <code>&lt;head&gt;</code> section through the <code>&lt;title&gt;</code> tag. Here’s a simple code snippet to include the meta title tag in the <code>&lt;head&gt;</code> section of your HTML code:</p>
      <CodeBlock code="<title>Content of the Title Tag</title>" />

      <h2 id="examples">Examples of How Meta Titles Look</h2>
      <figure>
        <Img src="tool-articles/meta-title-browser-tab.png" alt="A meta title shown on a browser tab" sizes="(min-width: 64rem) 48rem, 100vw" zoomable />
        <figcaption>On the browser tab at the top of the page</figcaption>
      </figure>
      <figure>
        <Img src="tool-articles/meta-title-code-html.png" alt="The title tag inside a page's HTML markup" sizes="(min-width: 64rem) 48rem, 100vw" zoomable />
        <figcaption>In the page’s HTML markup</figcaption>
      </figure>
      <figure>
        <Img src="tool-articles/meta-title-serp.png" alt="Meta titles shown as the blue headlines on a search results page" sizes="(min-width: 64rem) 48rem, 100vw" zoomable />
        <figcaption>On the search results page</figcaption>
      </figure>

      <h2 id="why">Why Does a Meta Title Matter?</h2>
      <p>The meta title content is often the very first interaction a user has with your brand.</p>
      <p>It’s the clickable headline that appears in search results, on social media shares, and in browser tabs. Get it right, and you invite people in. Get it wrong, and they keep scrolling.</p>
      <p>Here is why meta title tag content is very important for websites:</p>
      <ul>
        <li><strong>First impressions count.</strong> A clear, compelling title can be the difference between someone clicking your link or skipping past it.</li>
        <li><strong>It tells search engines what your page is all about.</strong> Search engines rely on the meta title to understand what your page is about and decide when it should appear in results.</li>
        <li><strong>Sets expectations for visitors.</strong> A precise title tells users what they will get on the page, reducing bounce rates and improving engagement.</li>
        <li><strong>Supports your branding.</strong> Consistent, well crafted titles help reinforce your brand voice and make you more recognizable in crowded search results.</li>
        <li><strong>Drives qualified traffic.</strong> When your title aligns with search intent and includes relevant keywords, it attracts the right visitors who are more likely to convert.</li>
      </ul>
      <p>A strong meta title isn’t just “nice to have.” It’s one of the simplest, highest-impact optimizations you can make to boost visibility, earn more clicks, and set the tone for the rest of your on-page SEO.</p>

      <h2 id="dos-donts">Do’s and Don’ts of Meta Titles</h2>
      <div className="dos">
        <div>
          <h3><span className="dos-mark is-do" aria-hidden="true">✓</span>Do’s</h3>
          <ul>{dos.map(([t, d]) => <li key={t}><strong>{t}:</strong> {d}</li>)}</ul>
        </div>
        <div>
          <h3><span className="dos-mark is-dont" aria-hidden="true">✕</span>Don’ts</h3>
          <ul>{donts.map(([t, d]) => <li key={t}><strong>{t}:</strong> {d}</li>)}</ul>
        </div>
      </div>

      <h2 id="good-bad">Good vs Bad Meta Title Examples</h2>
      <p>Seeing real examples is one of the easiest ways to understand what separates a strong, high performing meta title from a weak one. Good titles are clear, specific, and aligned with search intent. Bad titles are usually vague, stuffed with keywords and so generic that they give users no reason to click.</p>
      <h3>Examples of good title tag content</h3>
      <div className="table-wrap is-good">
        <table>
          <thead><tr><th>Example</th><th>Why this is good</th></tr></thead>
          <tbody>{good.map(([t, d]) => <tr key={t}><td>{t}</td><td>{d}</td></tr>)}</tbody>
        </table>
      </div>
      <h3>Examples of bad title tag content</h3>
      <div className="table-wrap is-bad">
        <table>
          <thead><tr><th>Example</th><th>Why this is bad</th></tr></thead>
          <tbody>{bad.map(([t, d]) => <tr key={t}><td>{t}</td><td dangerouslySetInnerHTML={{ __html: d }} /></tr>)}</tbody>
        </table>
      </div>
      <p>When you’re crafting meta titles, aim to be clear, relevant, and compelling, while still honest about what’s on the page. The goal is not just to rank, but to earn the right click from the right user by setting accurate expectations from the very first glance.</p>

      <h2 id="ranking">Are Title Tags an SEO Ranking Factor for Google?</h2>
      <p>Yes, they are. Google’s John Mueller has emphasized the importance of title tags, stating, “Titles are important. They are important for SEO. They are used as a ranking factor.” However, it’s one of many factors that influence the ranking of web pages in Google search results.</p>

      <h2 id="conclusion">Conclusion</h2>
      <p>The meta title is more than just a label. It’s a powerful tool that, when used effectively, can improve website visibility, engage users, and enhance branding. Proper optimization of the meta title is crucial for SEO success and providing a better user experience.</p>
    </ToolLayout>
  );
}
