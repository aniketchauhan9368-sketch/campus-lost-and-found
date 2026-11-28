// Lost items page, Found items page and the global Search page
(function () {
  const page = document.body.dataset.page;
  const fixedType = page === 'lost-items' ? 'lost' : page === 'found-items' ? 'found' : '';
  const grid = document.getElementById('results');
  const info = document.getElementById('resultInfo');
  const form = document.getElementById('filterForm');
  const typeSel = document.getElementById('fType');
  const qIn = document.getElementById('fQ');
  const catSel = document.getElementById('fCategory');
  const locIn = document.getElementById('fLocation');

  App.fillCategories(catSel, 'All categories');

  // Fill the form from the address bar (?q=...&category=...)
  const params = new URLSearchParams(window.location.search);
  qIn.value = params.get('q') || '';
  locIn.value = params.get('location') || '';
  catSel.value = params.get('category') || '';
  if (typeSel) typeSel.value = params.get('type') || '';
  let current = parseInt(params.get('page'), 10) || 1;

  async function load() {
    const type = fixedType || (typeSel ? typeSel.value : '');
    const q = new URLSearchParams();
    if (type) q.set('type', type);
    if (qIn.value.trim()) q.set('q', qIn.value.trim());
    if (catSel.value) q.set('category', catSel.value);
    if (locIn.value.trim()) q.set('location', locIn.value.trim());
    q.set('page', current);
    q.set('limit', 9);

    // keep the address bar in sync so the page can be shared / refreshed
    const shown = new URLSearchParams(q);
    shown.delete('limit');
    if (fixedType) shown.delete('type');
    if (current === 1) shown.delete('page');
    history.replaceState(null, '', window.location.pathname + (shown.toString() ? '?' + shown.toString() : ''));

    grid.innerHTML = '<p class="muted">Loading...</p>';
    try {
      const d = await App.api('/api/items?' + q.toString());
      info.textContent = d.total + ' result' + (d.total === 1 ? '' : 's') + ' found';
      if (!d.items.length) {
        grid.innerHTML = '<div class="empty" style="grid-column:1/-1"><h3>Nothing matches your search</h3><p>Try fewer words or clear a filter. You can also report the item yourself.</p>' +
          '<a class="btn btn-primary" href="/report-lost">Report lost item</a> <a class="btn btn-outline" href="/report-found">Report found item</a></div>';
      } else {
        grid.innerHTML = d.items.map(App.itemCard).join('');
      }
      App.pager(document.getElementById('pager'), d.page, d.pages, function (p) {
        current = p;
        load();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    } catch (e) {
      grid.innerHTML = '';
      info.textContent = '';
      App.toast(e.message, 'error');
    }
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); current = 1; load(); });
  form.addEventListener('reset', function () {
    setTimeout(function () { current = 1; load(); }, 0);
  });
  load();
})();
