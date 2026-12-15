// Edit button and "More" menu on an article or support-article row. The menu items are not connected yet
// (data-todo: admin-ui.ts shows a message).
import Link from 'next/link';

type Props = { editHref: string; viewHref: string; title: string; status: string; where: string };

export default function RowMenu({ editHref, viewHref, title, status, where }: Props) {
  const pub = status === 'published';
  return (
    <div className="admin-row-actions">
      <Link href={editHref} className="btn btn-light">Edit</Link>
      <details className="admin-dd">
        <summary aria-label={`More actions for ${title}`}>More</summary>
        <div className="admin-dd-menu">
          {pub && <a href={viewHref} target="_blank" rel="noopener">View on website</a>}
          {pub
            ? <button type="button" data-todo={`move “${title}” to draft`} data-confirm={`Move “${title}” to draft? It will disappear from ${where}.`}>Move to draft</button>
            : <button type="button" className="is-green" data-todo={`publish “${title}”`}>Publish</button>}
          <hr />
          <button type="button" className="is-red" data-todo={`delete “${title}”`} data-confirm={`Delete “${title}”? It will be removed from ${where}. This cannot be undone.`}>Delete</button>
        </div>
      </details>
    </div>
  );
}
