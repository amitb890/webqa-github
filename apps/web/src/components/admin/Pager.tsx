// Pager under an admin table. Driven by admin-ui.ts. 20 rows per page by default.
export default function Pager({ label = 'rows' }: { label?: string }) {
  return (
    <div className="admin-pager" data-pager>
      <label className="admin-pager-size">
        Show
        <select className="admin-select" data-size aria-label={`${label} per page`} defaultValue="20">
          <option value="20">20</option>
          <option value="50">50</option>
          <option value="100">100</option>
          <option value="0">All</option>
        </select>
        {label}
      </label>
      <span data-info />
      <div className="admin-pages" data-pages />
    </div>
  );
}
