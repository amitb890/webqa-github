// @ts-nocheck -- a direct port of the Astro site's admin.js and admin-table.js, kept as DOM code because the admin
// section only shows SAMPLE DATA. TODO backend: once there is a database, move filtering and paging to the server
// (the filter fields become query parameters) and rewrite this as React state.
//
// What it does: toast ("Not connected yet: ..."), the shared pop-up (URL lists, error logs), the Actions dropdowns,
// and the filter row + pagination of admin tables:
//   <div data-admin-table>
//     <form data-filters>
//       <input name="q" data-rule="contains">                    matches row data-search (lower case)
//       <select name="result" data-rule="eq">                      matches row data-result
//       <input type="date" data-rule="from" data-field="day">      row data-day >= value
//       <input type="date" data-rule="to" data-field="day">        row data-day <= value
//     </form>
//     <table><tbody><tr data-search="..." data-result="..." data-day="YYYY-MM-DD">...</tr></tbody></table>
//     <p data-empty hidden>No rows</p>
//     <div data-pager><select data-size>...</select><span data-info></span><div data-pages></div></div>
//   </div>

/** The shared toast, also used by the article editor. */
export function adminToast(text: string) {
  (window as any).adminToast?.(text);
}

/** Wires up the current admin page; returns a function that removes the document listeners again. */
export function mountAdmin() {
  // Toast. Exported on window so the other admin scripts can use it.
  const toast = document.getElementById('admin-toast');
  let toastTimer;
  function showToast(text) {
    if (!toast) return;
    toast.textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast.hidden = true), 3500);
  }
  window.adminToast = showToast;

  // Shared pop-up. Buttons with data-urls (JSON list) show a numbered list of links;
  // buttons with data-log show an error log.
  const dialog = document.getElementById('admin-dialog');
  const dTitle = document.getElementById('admin-dialog-title');
  const dBody = document.getElementById('admin-dialog-body');
  function openDialog(title, fill) {
    dTitle.textContent = title;
    dBody.replaceChildren();
    fill(dBody);
    dialog.showModal();
  }
  dialog?.querySelectorAll('[data-dialog-close]').forEach((b) => b.addEventListener('click', () => dialog.close()));
  dialog?.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  document.addEventListener('click', onClick);
  function onClick(e) {
    const urlsBtn = e.target.closest('[data-urls]');
    if (urlsBtn) {
      const urls = JSON.parse(urlsBtn.dataset.urls);
      openDialog(urlsBtn.dataset.title || `${urls.length} URLs`, (body) => {
        const ol = document.createElement('ol');
        urls.forEach((u) => {
          const li = document.createElement('li');
          const a = document.createElement('a');
          a.href = u; a.target = '_blank'; a.rel = 'nofollow noopener'; a.textContent = u;
          li.append(a); ol.append(li);
        });
        body.append(ol);
      });
      return;
    }
    const logBtn = e.target.closest('[data-log]');
    if (logBtn) {
      openDialog(logBtn.dataset.title || 'Error log', (body) => {
        const pre = document.createElement('pre');
        pre.textContent = logBtn.dataset.log;
        body.append(pre);
      });
      return;
    }
    // Any control with data-todo is not connected to a backend yet.
    const todo = e.target.closest('[data-todo]');
    if (todo) {
      e.preventDefault();
      if (todo.dataset.confirm && !window.confirm(todo.dataset.confirm)) return;
      showToast(`Not connected yet: ${todo.dataset.todo}`);
      todo.closest('details')?.removeAttribute('open');
    }
  }

  // Actions dropdowns (<details class="admin-dd">). Only one open at a time; the menu is placed with
  // position: fixed next to its button so a scrolling table never cuts it off.
  const dds = [...document.querySelectorAll('.admin-dd')];
  function place(dd) {
    const menu = dd.querySelector('.admin-dd-menu');
    const r = dd.querySelector('summary').getBoundingClientRect();
    menu.style.visibility = 'hidden';
    const mh = menu.offsetHeight, mw = menu.offsetWidth;
    const below = r.bottom + 6 + mh < window.innerHeight;
    menu.style.top = `${below ? r.bottom + 6 : Math.max(8, r.top - mh - 6)}px`;
    menu.style.left = `${Math.max(8, Math.min(r.right - mw, window.innerWidth - mw - 8))}px`;
    menu.style.visibility = '';
  }
  dds.forEach((dd) => dd.addEventListener('toggle', () => {
    if (!dd.open) return;
    dds.forEach((o) => o !== dd && o.removeAttribute('open'));
    place(dd);
  }));
  const closeAll = () => dds.forEach((d) => d.removeAttribute('open'));
  const outside = (e) => { if (!e.target.closest('.admin-dd')) closeAll(); };
  document.addEventListener('click', outside);
  const onKey = (e) => { if (e.key === 'Escape') closeAll(); };
  document.addEventListener('keydown', onKey);
  window.addEventListener('scroll', closeAll, { passive: true });
  document.querySelectorAll('.admin-scroll').forEach((s) => s.addEventListener('scroll', closeAll, { passive: true }));
  window.addEventListener('resize', closeAll);

  return () => {
    document.removeEventListener('click', onClick);
    document.removeEventListener('click', outside);
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('scroll', closeAll);
    window.removeEventListener('resize', closeAll);
    clearTimeout(toastTimer);
  };
}

/** Filters and pages every admin table on the page. */
export function mountAdminTables() {
  document.querySelectorAll('[data-admin-table]').forEach((box) => {
    const form = box.querySelector('[data-filters]');
    const rows = [...box.querySelectorAll('tbody tr')];
    const empty = box.querySelector('[data-empty]');
    const sizeSel = box.querySelector('[data-size]');
    const info = box.querySelector('[data-info]');
    const pagesEl = box.querySelector('[data-pages]');
    const countEl = box.querySelector('[data-count]');
    let page = 1;
    let matched = rows;

    const fields = form ? [...form.querySelectorAll('[data-rule]')] : [];
    // Links such as /admin/tests?q=name@example.com open the page already filtered.
    const params = new URLSearchParams(location.search);
    fields.forEach((f) => { if (f.name && params.has(f.name)) f.value = params.get(f.name); });

    function filter() {
      const active = fields.filter((f) => f.value.trim() !== '');
      matched = rows.filter((r) => active.every((f) => {
        const v = f.value.trim();
        switch (f.dataset.rule) {
          case 'contains': return (r.dataset.search || '').includes(v.toLowerCase());
          case 'eq': return r.dataset[f.name] === v;
          case 'from': return (r.dataset[f.dataset.field] || '') >= v;
          case 'to': return (r.dataset[f.dataset.field] || '') <= v;
          default: return true;
        }
      }));
      page = 1;
      render();
    }

    function button(label, target, opts = {}) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      if (opts.label) b.setAttribute('aria-label', opts.label);
      if (opts.current) b.setAttribute('aria-current', 'page');
      b.disabled = !!opts.disabled;
      b.addEventListener('click', () => { page = target; render(); box.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
      return b;
    }

    function render() {
      const size = Number(sizeSel?.value ?? 20);
      const total = matched.length;
      const pages = size ? Math.max(1, Math.ceil(total / size)) : 1;
      page = Math.min(page, pages);
      const start = size ? (page - 1) * size : 0;
      const end = size ? start + size : total;
      const show = new Set(matched.slice(start, end));
      rows.forEach((r) => (r.hidden = !show.has(r)));
      if (empty) empty.hidden = total > 0;
      if (countEl) countEl.textContent = String(total);
      if (info) info.textContent = total ? `Showing ${start + 1}–${Math.min(end, total)} of ${total}` : 'No rows';

      if (!pagesEl) return;
      pagesEl.replaceChildren();
      if (pages <= 1) return;
      pagesEl.append(button('‹', page - 1, { label: 'Previous page', disabled: page === 1 }));
      // First, last, and two either side of the current page.
      let last = 0;
      for (let p = 1; p <= pages; p++) {
        if (p === 1 || p === pages || Math.abs(p - page) <= 2) {
          if (p - last > 1) {
            const gap = document.createElement('span');
            gap.className = 'is-gap'; gap.textContent = '…';
            pagesEl.append(gap);
          }
          pagesEl.append(button(String(p), p, { current: p === page, label: `Page ${p}` }));
          last = p;
        }
      }
      pagesEl.append(button('›', page + 1, { label: 'Next page', disabled: page === pages }));
    }

    form?.addEventListener('submit', (e) => { e.preventDefault(); filter(); });
    form?.addEventListener('reset', () => setTimeout(filter));
    fields.forEach((f) => f.addEventListener(f.tagName === 'SELECT' || f.type === 'date' ? 'change' : 'input', filter));
    sizeSel?.addEventListener('change', () => { page = 1; render(); });
    filter();
  });
}
