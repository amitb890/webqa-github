// Hand-written tool page (/tools/mobile-friendliness); the other tools use src/content/tools/<slug>.json.
import ToolLayout from '@/components/tools/ToolLayout';
import CodeBlock from '@/components/ui/CodeBlock';
import { pageMetadata } from '@/lib/seo';


// Hand-written page. The live site's article for this tool was one paragraph, so this one was
// written new (2026-11-13), following the structure of the other tool articles: summary,
// what / why, what the test checks, fixes, do's and don'ts, good vs bad, steps, conclusion.
// It has not been reviewed by the Webqa team yet.
const sections = [
  { id: 'summary', title: 'Quick summary' },
  { id: 'what-is', title: 'What is mobile friendliness?' },
  { id: 'why', title: 'Why mobile friendliness matters' },
  { id: 'checks', title: 'What a mobile friendliness test checks' },
  { id: 'building-blocks', title: 'The building blocks of a mobile friendly page' },
  { id: 'issues', title: 'Common issues and how to fix them' },
  { id: 'dos-donts', title: "Do's and don'ts" },
  { id: 'good-bad', title: 'Good vs bad practices' },
  { id: 'related', title: 'Mobile friendly, responsive and fast' },
  { id: 'how-to-pass', title: 'How to pass the test' },
  { id: 'conclusion', title: 'Conclusion' },
];

const checks = [
  ['Viewport', 'The page has a meta viewport tag that sets the width to the device width, so the browser does not render a zoomed-out desktop layout.'],
  ['Content width', 'Everything fits within the screen. Nothing forces the visitor to scroll sideways to read a line or reach a button.'],
  ['Text size', 'Body text is large enough to read without pinching to zoom.'],
  ['Tap targets', 'Buttons, links and form fields are big enough, and far enough apart, to tap with a finger without hitting the wrong one.'],
  ['Unsupported content', 'The page does not depend on plugins or technologies that phones do not run.'],
  ['Blocked resources', 'The CSS, JavaScript and images the layout needs can be loaded, so the page renders as intended.'],
];
const issues = [
  ['Viewport tag is missing', 'Phones show the desktop layout shrunk to fit, with tiny text.', 'Add a meta viewport tag with <code>width=device-width, initial-scale=1</code> to the <code>&lt;head&gt;</code>.'],
  ['Content is wider than the screen', 'Visitors have to scroll sideways, and often miss content altogether.', 'Replace fixed widths with relative ones, and set <code>max-width: 100%</code> on images, videos and embeds.'],
  ['Text is too small to read', 'Visitors must zoom in to read, then pan around the page.', 'Use a base font size of about 16 pixels for body text and keep line length comfortable.'],
  ['Tap targets are too close together', 'Visitors tap the wrong link, which is frustrating and can trigger unwanted actions.', 'Make targets about 48 by 48 CSS pixels and leave space between them.'],
  ['Large tables and wide code samples', 'They stretch the page beyond the screen.', 'Put them in a container that scrolls sideways by itself, so the page stays put.'],
  ['Pop-ups that cover the page', 'On a small screen they hide the content the visitor came for, and can be hard to close.', 'Use a small banner, or delay the prompt until the visitor has engaged with the page.'],
  ['Zooming is disabled', 'Visitors with low vision cannot enlarge the page.', 'Remove <code>user-scalable=no</code> and <code>maximum-scale=1</code> from the viewport tag.'],
];
const dos = [
  ['Start with the small screen', 'Design the phone layout first, then add columns and extras as the screen gets wider.'],
  ['Use a responsive layout', 'Let one page adapt with flexible grids and media queries, so every device gets the same content.'],
  ['Keep content the same on mobile', 'Search engines mostly index the mobile version, so anything missing there may not be indexed at all.'],
  ['Make tapping easy', 'Give buttons and links generous size and spacing, especially in menus and forms.'],
  ['Size images for the screen', 'Serve smaller images to smaller screens so phones do not download desktop-sized files.'],
  ['Simplify forms', 'Ask for less, use the right input types so the correct keyboard appears, and label every field.'],
  ['Test on real devices', 'Emulators are useful, but a real phone shows how the page feels in the hand.'],
];
const donts = [
  ['Don’t rely on hover', 'There is no mouse pointer on a phone. Menus and tooltips that only appear on hover are unreachable.'],
  ['Don’t use fixed pixel widths', 'A 1,000 pixel wide block will overflow every phone screen.'],
  ['Don’t hide important content', 'Content removed on mobile is content your mobile visitors, and search engines, never see.'],
  ['Don’t block CSS or JavaScript', 'If crawlers cannot load the files that build your layout, they cannot see the page as visitors do.'],
  ['Don’t cover the page with pop-ups', 'Full-screen prompts on arrival are a common reason visitors leave.'],
  ['Don’t disable zoom', 'Preventing pinch-to-zoom makes the page harder to use for many people.'],
  ['Don’t maintain a separate mobile site', 'A separate “m.” site doubles the upkeep and often drifts out of step with the main one.'],
];
const good = [
  ['A single-column layout on phones that widens to two or three columns on larger screens', 'The same content reflows to suit each screen, with no sideways scrolling.'],
  ['Body text at 16 pixels with clear spacing between lines', 'Readable at arm’s length without zooming.'],
  ['A full-width “Add to cart” button with space above and below', 'Easy to hit with a thumb, and hard to tap by mistake.'],
  ['Images that scale down to the width of the screen', 'Nothing overflows, and the page keeps its shape.'],
  ['A menu that collapses behind a clearly labelled button', 'Navigation stays available without taking over the screen.'],
];
const bad = [
  ['A desktop layout that simply shrinks on phones', 'Text and buttons become too small to read or tap.'],
  ['Footer links in small text, packed tightly together', 'Visitors tap the wrong link, or give up.'],
  ['A wide data table that stretches the whole page', 'The page scrolls sideways and content falls off the screen.'],
  ['A full-screen newsletter prompt the moment the page loads', 'It hides the content before the visitor has read a word.'],
  ['A dropdown menu that opens only on hover', 'It never opens on a touch screen.'],
];
// The eight questions are from the live site. Two answers were reworded: the live text said the
// tool uses "Google's Mobile-Friendly Test API", which Google has retired.
const faqs = [
  { q: 'What is a Mobile-Friendly Test?', a: 'A Mobile-Friendly Test checks whether a webpage is easy to use on mobile devices. It looks at factors like viewport configuration, text readability, tap target spacing, and whether content fits the screen without horizontal scrolling.' },
  { q: 'How does this tool check if a page is mobile-friendly?', a: 'It loads the URL you enter as a mobile device would and reports whether the page meets mobile usability requirements, along with the key issues if any are found.' },
  { q: 'Why is mobile friendliness important for SEO?', a: 'Mobile friendliness improves user experience on phones and tablets, and it aligns with Google’s mobile-first indexing approach. Pages that are difficult to use on mobile can struggle to perform well for mobile search users.' },
  { q: 'My page is “mobile-friendly” but still feels slow — why?', a: 'Mobile-friendly primarily relates to layout and usability, not speed. A page can pass mobile usability checks while still loading slowly due to heavy images, large scripts, slow servers, or render-blocking resources.' },
  { q: 'What are the most common mobile usability issues?', a: 'Common issues include missing or incorrect viewport tags, content wider than the screen, text that is too small to read, tap targets that are too close together, intrusive pop-ups, and blocked resources that prevent proper rendering.' },
  { q: 'Does the Mobile-Friendly result differ for mobile vs desktop?', a: 'Yes. Mobile friendliness is evaluated from a mobile device perspective. A page can look fine on desktop but fail on mobile due to responsive design issues or mobile-specific rendering problems.' },
  { q: 'Why does the tool show different results than what I see in my browser?', a: 'The test loads the page from a server, not from your phone. Differences can happen due to blocked resources, geo/IP-based content changes, cookie or login requirements, or scripts that behave differently outside a normal browser session.' },
  { q: 'What should I fix first if my page is not mobile-friendly?', a: 'Start with fundamentals: add a proper viewport meta tag, ensure responsive layouts, remove horizontal scrolling, increase font sizes for readability, and improve tap target spacing. After that, address any blocked CSS/JS resources and intrusive overlays.' },
];

export const metadata = pageMetadata({
  path: '/tools/mobile-friendliness',
  title: 'Mobile Friendliness Tester: Responsive & Viewport Checks | Webqa',
  description: 'Check if a page is mobile-friendly. Verify viewport, layout, tap targets, and rendering on small screens. Get clear Pass/Fail results and export findings.',
  ogImage: 'tools/mobile-friendliness-test.png',
});

export default function MobileFriendlinessToolPage() {
  return (
    <ToolLayout slug="mobile-friendliness" sections={sections} faqs={faqs} faqTitle="FAQs on Mobile Friendliness" >

      <div className="summary-box" id="summary">
        <h2>Quick summary</h2>
        <p>Mobile friendliness is how easy a webpage is to read and use on a phone or tablet.</p>
        <ol>
          <li>A mobile friendly page fits the screen, has readable text, and has buttons and links that are easy to tap.</li>
          <li>Google mostly uses the mobile version of a page for indexing and ranking, so the mobile experience is the one that counts for search.</li>
          <li>The most common causes of failure are a missing viewport tag, content wider than the screen, small text, and tap targets that are too close together.</li>
          <li>A responsive layout, where one page adapts to every screen size, is the simplest way to stay mobile friendly.</li>
          <li>Mobile friendly does not mean fast. A page can pass a mobile usability check and still load slowly.</li>
        </ol>
      </div>

      <h2 id="what-is">What is Mobile Friendliness?</h2>
      <p>Mobile friendliness is the quality of a website or application that enables users to have a seamless and enjoyable experience when accessing it on their mobile devices. It involves adapting the design, layout, and functionality to accommodate the smaller screens, touch-based interactions, and slower network speeds commonly associated with mobile devices.</p>
      <p>In practice, a page is mobile friendly when a visitor can do three things without effort: read the text without zooming, reach everything without scrolling sideways, and tap the right button or link the first time.</p>
      <p>A page that fails any of these is still reachable on a phone, but it is tiring to use, and visitors tend to leave.</p>

      <h2 id="why">Why Does Mobile Friendliness Matter?</h2>
      <p>For many websites, phones are where most visitors arrive. If the page is hard to use there, the rest of your work on content and SEO has less effect.</p>
      <ul>
        <li><strong>It is the version search engines look at.</strong> Google uses mobile-first indexing, which means it mostly crawls and evaluates the mobile version of a page. Problems on mobile are problems for your search visibility.</li>
        <li><strong>Visitors stay longer.</strong> A page that reads well and responds to taps keeps people engaged. One that needs pinching and panning sends them back to the search results.</li>
        <li><strong>It supports conversions.</strong> Forms, checkouts and sign-up buttons are where mobile visitors most often give up. Clear fields and easy tap targets remove that friction.</li>
        <li><strong>It helps accessibility.</strong> Readable text, generous tap targets and the ability to zoom help everyone, and especially people with low vision or limited dexterity.</li>
        <li><strong>It protects your brand.</strong> A broken layout on a phone looks careless, however good the desktop site is.</li>
      </ul>

      <h2 id="checks">What a Mobile Friendliness Test Checks</h2>
      <p>A mobile friendliness test loads a page the way a phone would and looks for the things that make it hard to use on a small touch screen.</p>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Check</th><th>What it looks for</th></tr></thead>
          <tbody>{checks.map(([t, d]) => <tr key={t}><td>{t}</td><td>{d}</td></tr>)}</tbody>
        </table>
      </div>
      <p>The result is a simple pass or fail, with the reasons listed when a page fails, so you know what to fix.</p>

      <h2 id="building-blocks">The Building Blocks of a Mobile Friendly Page</h2>
      <p>Most mobile usability problems come down to three pieces of code. Getting these right fixes the majority of failures.</p>

      <h3>1. The viewport tag</h3>
      <p>The meta viewport tag tells the browser to match the page width to the width of the device. Without it, a phone assumes the page is a desktop page and shrinks it to fit.</p>
      <CodeBlock code={'<meta name="viewport" content="width=device-width, initial-scale=1">'} />
      <p>It belongs in the <code>&lt;head&gt;</code> section of every page. You can check it across many pages at once with the <a href="/tools/meta-viewport">Meta Viewport test</a>.</p>

      <h3>2. A responsive layout</h3>
      <p>A responsive layout uses CSS media queries to change the design as the screen gets wider. The usual approach is to write the phone layout first, then add columns for larger screens.</p>
      <CodeBlock code={`/* Phones: one column */
.cards { display: grid; grid-template-columns: 1fr; gap: 16px; }

/* Tablets and wider: three columns */
@media (min-width: 768px) {
      .cards { grid-template-columns: repeat(3, 1fr); }
}`} />

      <h3>3. Flexible images and media</h3>
      <p>An image with a fixed width will push past the edge of a small screen. One rule keeps images, videos and embeds inside their container.</p>
      <CodeBlock code={`img, video, iframe {
      max-width: 100%;
      height: auto;
}`} />

      <h2 id="issues">Common Mobile Usability Issues and How to Fix Them</h2>
      <p>These are the problems that cause most pages to fail, with what each one means for a visitor and how to fix it.</p>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Issue</th><th>What the visitor experiences</th><th>How to fix it</th></tr></thead>
          <tbody>{issues.map(([t, w, f]) => <tr key={t}><td>{t}</td><td>{w}</td><td dangerouslySetInnerHTML={{ __html: f }} /></tr>)}</tbody>
        </table>
      </div>

      <h2 id="dos-donts">Do’s and Don’ts of Mobile Friendliness</h2>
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

      <h2 id="good-bad">Good vs Bad Mobile Friendliness Practices</h2>
      <p>The difference between a page that works on a phone and one that does not is usually a handful of small decisions. These examples show what each looks like.</p>
      <h3>Examples of good practice</h3>
      <div className="table-wrap is-good">
        <table>
          <thead><tr><th>Example</th><th>Why this is good</th></tr></thead>
          <tbody>{good.map(([t, d]) => <tr key={t}><td>{t}</td><td>{d}</td></tr>)}</tbody>
        </table>
      </div>
      <h3>Examples of bad practice</h3>
      <div className="table-wrap is-bad">
        <table>
          <thead><tr><th>Example</th><th>Why this is bad</th></tr></thead>
          <tbody>{bad.map(([t, d]) => <tr key={t}><td>{t}</td><td>{d}</td></tr>)}</tbody>
        </table>
      </div>

      <h2 id="related">Mobile Friendly, Responsive and Fast: What’s the Difference?</h2>
      <p>These three terms are often used as if they mean the same thing. They are related, but each describes something different.</p>
      <ul>
        <li><strong>Mobile friendly</strong> is the result: the page is easy to read and use on a phone.</li>
        <li><strong>Responsive design</strong> is a method: one page whose layout adapts to the screen. It is the most common way to become mobile friendly, but not the only one.</li>
        <li><strong>Fast</strong> is about loading and responsiveness, not layout. A page can fit a phone screen perfectly and still take too long to appear.</li>
      </ul>
      <p>A good mobile experience needs all three. Once a page passes this test, check its speed with the <a href="/tools/google-page-speed-insights">Page Speed</a> and <a href="/tools/google-core-web-vitals">Core Web Vitals</a> tests.</p>

      <h2 id="how-to-pass">How to Pass the Mobile Friendliness Test</h2>
      <p>Websites can be made mobile friendly with easy navigation, readable text, and buttons and links that are the right size. Work through these steps in order; the early ones fix the most.</p>
      <ol>
        <li><strong>Add the viewport tag</strong> to every page, set to the device width.</li>
        <li><strong>Remove sideways scrolling.</strong> Find the element that is wider than the screen, often an image, table or fixed-width block, and make it flexible.</li>
        <li><strong>Raise the text size</strong> so body text is readable without zooming.</li>
        <li><strong>Enlarge and space out tap targets,</strong> starting with the navigation, buttons and form fields.</li>
        <li><strong>Check that CSS and JavaScript can be crawled,</strong> and are not blocked in <a href="/tools/robotstxt">robots.txt</a>.</li>
        <li><strong>Remove or soften pop-ups</strong> that cover the page on arrival.</li>
        <li><strong>Test again,</strong> on this tool and on a real phone, after each round of changes.</li>
      </ol>

      <h2 id="conclusion">Conclusion</h2>
      <p>Mobile friendliness is not an extra to add once the desktop site is finished. For most visitors, and for search engines, the mobile page is the page. A correct viewport tag, a layout that adapts to the screen, readable text and easy tap targets cover most of what a page needs. Test regularly, especially after design changes, so small layout problems are caught before your visitors find them.</p>
    </ToolLayout>
  );
}
