'use client';
// Editor for articles (/admin/articles/new, /admin/articles/<id>) and support articles (/admin/support/new,
// /admin/support/<slug>). `base` says which: it sets the public address (webqa.co/<base>/<slug>) and which boxes
// appear (featured image for articles, FAQs for support). A plain rich-text box (headings, bold, italic, links,
// lists, quote) keeps the body as HTML.
// TODO backend: "Save" / "Update" / "Delete" only check the fields and show a "not connected yet" message.
// Swap the submit handler for a server action that validates with a zod schema in @webqa/validation.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { slugify } from '@/lib/slugify';
import { cx } from '@/lib/cx';
import { adminToast } from './admin-ui';

export type EditorItem = {
  title: string; slug: string; excerpt: string; status: string; category: string; tags: string[];
  published?: string | null; updated: string; author?: string; html?: string;
};
type Props = {
  base?: 'articles' | 'support';
  item?: EditorItem;
  /** Category choices: value is what is saved, label what is shown. */
  categories: { value: string; label: string }[];
  /** Support articles: the question-and-answer list under the article. */
  faqs?: { q: string; a: string }[];
};

const TODAY = new Date().toISOString().slice(0, 10);
const NEW_CATEGORY = '__new';

const TOOLBAR: { cmd: string; val?: string; title: string; label: React.ReactNode }[] = [
  { cmd: 'formatBlock', val: 'h2', title: 'Heading', label: 'H2' },
  { cmd: 'formatBlock', val: 'h3', title: 'Sub-heading', label: 'H3' },
  { cmd: 'formatBlock', val: 'p', title: 'Paragraph', label: '¶' },
  { cmd: '|', title: '', label: '' },
  { cmd: 'bold', title: 'Bold', label: <b>B</b> },
  { cmd: 'italic', title: 'Italic', label: <i>I</i> },
  { cmd: 'createLink', title: 'Link', label: 'Link' },
  { cmd: '|', title: '', label: '' },
  { cmd: 'insertUnorderedList', title: 'Bulleted list', label: '• List' },
  { cmd: 'insertOrderedList', title: 'Numbered list', label: '1. List' },
  { cmd: 'formatBlock', val: 'blockquote', title: 'Quote', label: '“ ”' },
  { cmd: 'removeFormat', title: 'Clear formatting', label: 'Clear' },
];

function Counter({ value, max }: { value: string; max: number }) {
  return <span className={cx('counter', value.length > max && 'is-over')}>{value.length} / {max}</span>;
}

export default function ArticleEditor({ base = 'articles', item, categories, faqs }: Props) {
  const isSupport = base === 'support';
  const noun = isSupport ? 'support article' : 'article';
  const isNew = !item;

  const [title, setTitle] = useState(item?.title ?? '');
  const [slug, setSlug] = useState(item?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(!!item);
  const [slugError, setSlugError] = useState('');
  const [titleInvalid, setTitleInvalid] = useState(false);
  const [excerpt, setExcerpt] = useState(item?.excerpt ?? '');
  const [metaTitle, setMetaTitle] = useState(item ? `${item.title} | Webqa` : '');
  const [metaDesc, setMetaDesc] = useState(item?.excerpt ?? '');
  const [status, setStatus] = useState(item?.status ?? 'draft');
  const [category, setCategory] = useState(item?.category ?? '');
  const [newCategory, setNewCategory] = useState('');
  const [rows, setRows] = useState(() => (faqs ?? []).map((f, i) => ({ ...f, key: i })));
  const [image, setImage] = useState<string | null>(null);
  const area = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const newCatRef = useRef<HTMLInputElement>(null);
  const nextKey = useRef(rows.length);

  // The body is set once; after that the browser owns the editable box.
  useEffect(() => { if (area.current) area.current.innerHTML = item?.html ?? ''; }, [item?.html]);
  useEffect(() => () => { if (image) URL.revokeObjectURL(image); }, [image]);

  const catName = category === NEW_CATEGORY ? newCategory : category;
  const published = status === 'published';

  function run(cmd: string, val?: string) {
    let value = val ?? null;
    if (cmd === 'createLink') { value = window.prompt('Link address', 'https://'); if (!value) return; }
    area.current?.focus();
    document.execCommand(cmd, false, value ?? undefined);
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const t = title.trim();
    setTitleInvalid(!t);
    if (!t) titleRef.current?.focus();
    const s = slugify(slug || title);
    setSlug(s);
    setSlugError(s ? '' : 'Add an address for the article.');
    if (!t || !s) return;
    const verb = published ? 'publish' : 'save as draft';
    adminToast(`Not connected yet: ${verb} “${t}” at /${base}/${s}`);
  }

  return (
    <form className="editor-grid" noValidate onSubmit={submit}>
      <div className="space-y-4">
        <section className="admin-panel admin-panel-body">
          <div className="editor-field">
            <label className="admin-label" htmlFor="ae-title">Title</label>
            <textarea id="ae-title" ref={titleRef} name="title" className="admin-textarea editor-title" rows={1} required
              placeholder={isSupport ? 'Support article title' : 'Article title'} value={title} aria-invalid={titleInvalid}
              onChange={(e) => { setTitle(e.target.value); if (!slugTouched) setSlug(slugify(e.target.value)); }}
              // The title box grows with long titles but stays one paragraph: Enter does not add a new line.
              onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} />
          </div>
          <div className="editor-field">
            <label className="admin-label" htmlFor="ae-slug">Address</label>
            <div className="slug-box">
              <span>webqa.co/{base}/</span>
              <input id="ae-slug" name="slug" value={slug} placeholder="article-url" required
                onChange={(e) => { setSlug(e.target.value); setSlugTouched(true); }} onBlur={() => setSlug(slugify(slug))} />
            </div>
            <p className="auth-error" hidden={!slugError}>{slugError}</p>
          </div>
          <div className="editor-field">
            <label className="admin-label" htmlFor="ae-excerpt">Excerpt <Counter value={excerpt} max={200} /></label>
            <textarea id="ae-excerpt" name="excerpt" className="admin-textarea" rows={3} value={excerpt} onChange={(e) => setExcerpt(e.target.value)}
              placeholder={isSupport ? 'One sentence shown in lists and search results.' : 'One or two sentences shown on the articles page.'} />
          </div>
        </section>

        <section className="admin-panel admin-panel-body">
          <span className="admin-label" id="ae-body-label">Article</span>
          <div className="rte">
            <div className="rte-bar" role="toolbar" aria-label="Formatting">
              {TOOLBAR.map((b, i) => b.cmd === '|'
                ? <span key={i} className="sep" aria-hidden="true" />
                // mousedown + preventDefault keeps the text selection in the editable box.
                : <button key={i} type="button" title={b.title} onMouseDown={(e) => { e.preventDefault(); run(b.cmd, b.val); }}>{b.label}</button>)}
            </div>
            <div ref={area} className="rte-area" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true"
              aria-labelledby="ae-body-label" data-placeholder="Start writing…"
              // Paste as plain text so formatting from other sites does not come along.
              onPaste={(e) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); }} />
          </div>
        </section>

        {isSupport && (
          <section className="admin-panel">
            <div className="admin-panel-head">
              <h2>FAQs</h2>
              <span className="admin-sub ml-auto">Shown under the article</span>
            </div>
            <div className="admin-panel-body">
              <div className="faq-rows">
                {rows.map((f) => (
                  <div key={f.key} className="faq-row">
                    <input className="admin-input" name="faqQ" defaultValue={f.q} placeholder="Question" aria-label="Question" autoFocus={!f.q && !f.a} />
                    <textarea className="admin-textarea" name="faqA" rows={2} defaultValue={f.a} placeholder="Answer" aria-label="Answer" />
                    <button type="button" className="btn btn-light btn-sm" onClick={() => setRows((rs) => rs.filter((r) => r.key !== f.key))}>Remove</button>
                  </div>
                ))}
              </div>
              <button type="button" className="btn btn-light btn-sm mt-3" onClick={() => { const key = nextKey.current++; setRows((rs) => [...rs, { q: '', a: '', key }]); }}>+ Add question</button>
            </div>
          </section>
        )}

        <section className="admin-panel">
          <div className="admin-panel-head"><h2>Search engines</h2></div>
          <div className="admin-panel-body">
            <div className="editor-field">
              <label className="admin-label" htmlFor="ae-mt">Meta title <Counter value={metaTitle} max={60} /></label>
              <input id="ae-mt" name="metaTitle" className="admin-input" value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} placeholder="Defaults to the title" />
            </div>
            <div className="editor-field">
              <label className="admin-label" htmlFor="ae-md">Meta description <Counter value={metaDesc} max={160} /></label>
              <textarea id="ae-md" name="metaDescription" className="admin-textarea" rows={3} value={metaDesc} onChange={(e) => setMetaDesc(e.target.value)} placeholder="Defaults to the excerpt" />
            </div>
          </div>
        </section>
      </div>

      <aside className="editor-side space-y-4">
        <section className="admin-panel">
          <div className="admin-panel-head">
            <h2>Publish</h2>
            <span className={cx('badge ml-auto', published ? 'badge-green' : 'badge-amber')}>{published ? 'Published' : 'Draft'}</span>
          </div>
          <div className="admin-panel-body">
            <div className="editor-field">
              <label className="admin-label" htmlFor="ae-status">Status</label>
              <select id="ae-status" name="status" className="admin-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
            <div className="editor-field">
              <label className="admin-label" htmlFor="ae-date">Publish date</label>
              <input id="ae-date" name="published" type="date" className="admin-input" defaultValue={item?.published ?? TODAY} />
            </div>
            <p className="mt-3 text-sm text-muted">
              {item && item.status === 'published'
                ? <>Live at <a className="admin-link" href={`/${base}/${item.slug}`} target="_blank" rel="noopener">webqa.co/{base}/{item.slug}</a></>
                : 'Not on the website yet.'}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="submit" className="btn btn-primary btn-sm flex-1">{isNew ? 'Save' : 'Update'}</button>
              {!isNew && <Link href={`/admin/${base}`} className="btn btn-light btn-sm">Cancel</Link>}
            </div>
            {item && <p className="mt-3 text-xs text-muted">Last updated {item.updated}{item.author ? ` by ${item.author}` : ''}</p>}
            {item && (
              <button type="button" className="admin-link mt-3 text-sm" style={{ color: 'var(--color-error)' }}
                data-todo={`delete the ${noun} “${item.title}”`}
                data-confirm={`Delete the ${noun} “${item.title}”? It will be removed from the website. This cannot be undone.`}>
                Delete {noun}
              </button>
            )}
          </div>
        </section>

        <section className="admin-panel admin-panel-body">
          <div className="editor-field">
            <label className="admin-label" htmlFor="ae-cat">Category</label>
            <select id="ae-cat" name="category" className="admin-select" value={category}
              onChange={(e) => { setCategory(e.target.value); if (e.target.value === NEW_CATEGORY) setTimeout(() => newCatRef.current?.focus()); }}>
              {!item && <option value="">Choose a category</option>}
              {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              <option value={NEW_CATEGORY}>+ New category…</option>
            </select>
            <input ref={newCatRef} className="admin-input mt-2" name="newCategory" placeholder="New category name" aria-label="New category name"
              hidden={category !== NEW_CATEGORY} value={newCategory} onChange={(e) => setNewCategory(e.target.value)} />
            <p className="mt-1 text-xs text-muted">{catName && !isSupport ? `Category page: webqa.co/articles/${slugify(catName)}` : ''}</p>
          </div>
          <div className="editor-field">
            <label className="admin-label" htmlFor="ae-tags">Tags</label>
            <input id="ae-tags" name="tags" className="admin-input" defaultValue={item?.tags.join(', ') ?? ''} placeholder="SEO, Meta Title" />
            <p className="mt-1 text-xs text-muted">Separate tags with commas.</p>
          </div>
        </section>

        {!isSupport && (
          <section className="admin-panel admin-panel-body">
            <span className="admin-label">Featured image</span>
            <label className="img-drop">
              <input type="file" name="image" accept="image/png, image/jpeg, image/webp" className="sr-only"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) setImage(URL.createObjectURL(f)); }} />
              {image
                // eslint-disable-next-line @next/next/no-img-element -- a local preview of a file the user picked
                ? <img alt="" src={image} />
                : <span>Choose an image<br /><span className="text-xs">1200 × 630 px works best</span></span>}
            </label>
          </section>
        )}
      </aside>
    </form>
  );
}
