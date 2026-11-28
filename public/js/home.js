// Home page: statistics, latest items, search box
(function () {
  const form = document.getElementById('homeSearch');
  App.fillCategories(document.getElementById('homeCategory'), 'All categories');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const q = new URLSearchParams();
    const text = document.getElementById('homeQ').value.trim();
    const cat = document.getElementById('homeCategory').value;
    if (text) q.set('q', text);
    if (cat) q.set('category', cat);
    window.location.href = '/search' + (q.toString() ? '?' + q.toString() : '');
  });

  function row(item) {
    return '<a class="recent-row" href="/item?id=' + item.id + '"><span class="recent-icon">' + App.media(item) + '</span><span>' +
      '<strong>' + App.esc(item.itemName) + '</strong><span>' + item.type + ' &middot; ' + App.esc(item.location) + ' &middot; ' + App.timeAgo(item.createdAt) + '</span></span></a>';
  }
  function cards(el, items, emptyText) {
    el.innerHTML = items.length ? items.map(App.itemCard).join('') : '<div class="empty" style="grid-column:1/-1"><h3>' + emptyText + '</h3></div>';
  }

  (async function load() {
    try {
      const [stats, recent, lost, found] = await Promise.all([
        App.api('/api/stats'),
        App.api('/api/items?limit=6'),
        App.api('/api/items?type=lost&limit=3'),
        App.api('/api/items?type=found&limit=3')
      ]);
      document.getElementById('statLost').textContent = stats.lost;
      document.getElementById('statFound').textContent = stats.found;
      document.getElementById('statResolved').textContent = stats.resolved;
      document.getElementById('statUsers').textContent = stats.users;
      const r = document.getElementById('recentList');
      r.innerHTML = recent.items.length ? recent.items.map(row).join('') : '<div class="empty"><h3>No reports yet</h3></div>';
      cards(document.getElementById('latestLost'), lost.items, 'No lost items reported yet');
      cards(document.getElementById('latestFound'), found.items, 'No found items reported yet');
    } catch (e) {
      App.toast(e.message, 'error');
    }
  })();
})();
