// Student dashboard
(function () {
  const TABS = ['overview', 'lost', 'found', 'matches', 'notifications'];
  const state = { user: null, items: [], matches: [], notes: [], unread: 0 };
  const panel = document.getElementById('panel');
  const editDlg = document.getElementById('editDialog');
  const editForm = document.getElementById('editForm');
  const editAlert = document.getElementById('editAlert');
  let tab = 'overview';

  App.fillCategories(editForm.category);

  async function loadAll() {
    const [items, matches, notes] = await Promise.all([
      App.api('/api/items/mine'), App.api('/api/matches/mine'), App.api('/api/notifications')
    ]);
    state.items = items.items;
    state.matches = matches.matches;
    state.notes = notes.notifications;
    state.unread = notes.unread;
    App.setUnread(state.unread);
  }

  function setTabBadges() {
    const open = state.matches.filter(function (m) { return m.status === 'Suggested'; }).length;
    document.getElementById('tabMatchesBadge').textContent = open || '';
    document.getElementById('tabNotesBadge').textContent = state.unread || '';
    document.getElementById('tabMatchesBadge').classList.toggle('hidden', !open);
    document.getElementById('tabNotesBadge').classList.toggle('hidden', !state.unread);
  }

  // ---------- views ----------
  function overview() {
    const u = state.user;
    const lost = state.items.filter(function (i) { return i.type === 'Lost'; });
    const found = state.items.filter(function (i) { return i.type === 'Found'; });
    const open = state.matches.filter(function (m) { return m.status === 'Suggested'; }).length;
    const counts = {};
    state.items.forEach(function (i) { const s = i.status === 'Resolved' ? 'Recovered' : i.status; counts[s] = (counts[s] || 0) + 1; });
    const statusHtml = Object.keys(counts).length
      ? Object.keys(counts).map(function (s) { return '<li>' + App.esc(s) + ': <strong>' + counts[s] + '</strong></li>'; }).join('')
      : '<li class="muted">You have no reports yet.</li>';
    return (
      '<div class="stat-grid">' +
        '<div class="stat-card"><div class="n">' + lost.length + '</div><div class="l">My lost reports</div></div>' +
        '<div class="stat-card"><div class="n">' + found.length + '</div><div class="l">My found reports</div></div>' +
        '<div class="stat-card"><div class="n">' + open + '</div><div class="l">Possible matches to review</div></div>' +
        '<div class="stat-card"><div class="n">' + state.unread + '</div><div class="l">Unread notifications</div></div>' +
      '</div>' +
      '<div class="profile-grid">' +
        '<div class="card"><div class="row"><div class="avatar">' + App.esc(u.name.charAt(0).toUpperCase()) + '</div><div><h3 style="margin:0">' + App.esc(u.name) + '</h3><span class="muted">' + (u.role === 'admin' ? 'Administrator' : 'Student') + '</span></div></div>' +
          '<dl class="facts"><dt>Email</dt><dd>' + App.esc(u.email) + '</dd><dt>Student ID</dt><dd>' + App.esc(u.studentId) + '</dd><dt>Member since</dt><dd>' + App.fmtDate(u.createdAt) + '</dd></dl></div>' +
        '<div class="card"><h3>Report status</h3><ul>' + statusHtml + '</ul>' +
          '<div class="row mt-2"><a class="btn btn-primary btn-sm" href="/report-lost">Report lost item</a><a class="btn btn-outline btn-sm" href="/report-found">Report found item</a></div></div>' +
      '</div>'
    );
  }

  function reportRow(i) {
    const resolved = i.status === 'Resolved';
    let actions = '<a class="btn btn-ghost btn-sm" href="/item?id=' + i.id + '">View</a>';
    if (!resolved) {
      actions += '<button class="btn btn-outline btn-sm" data-act="edit" data-id="' + i.id + '">Edit</button>';
      if (i.status !== 'Claimed') actions += '<button class="btn btn-outline btn-sm" data-act="claimed" data-id="' + i.id + '">Mark claimed</button>';
      actions += '<button class="btn btn-accent btn-sm" data-act="resolved" data-id="' + i.id + '">Mark recovered</button>';
      actions += '<button class="btn btn-ghost btn-sm" data-act="check" data-id="' + i.id + '">Check matches</button>';
    }
    actions += '<button class="btn btn-danger btn-sm" data-act="delete" data-id="' + i.id + '">Delete</button>';
    return (
      '<div class="report-row"><div class="thumb">' + App.media(i) + '</div>' +
      '<div><h3>' + App.esc(i.itemName) + '</h3>' +
        '<div class="row" style="gap:6px">' + App.typeChip(i) + App.statusChip(i) + '<span class="chip chip-cat">' + App.esc(i.category) + '</span></div>' +
        '<div class="muted" style="font-size:.88rem;margin-top:4px">' + App.fmtDate(i.date) + ' &middot; ' + App.esc(i.location) + '</div></div>' +
      '<div class="report-actions">' + actions + '</div></div>'
    );
  }

  function reports(type) {
    const list = state.items.filter(function (i) { return i.type === type; });
    const head = '<div class="section-head"><h2>My ' + type.toLowerCase() + ' reports</h2><a class="btn btn-primary btn-sm" href="/report-' + type.toLowerCase() + '">New ' + type.toLowerCase() + ' report</a></div>';
    if (!list.length) return head + '<div class="empty"><h3>No ' + type.toLowerCase() + ' reports yet</h3><p>Reports you submit will appear here.</p></div>';
    return head + list.map(reportRow).join('');
  }

  function matchCard(m) {
    const lostMine = m.lostItem.isOwner;
    const foundMine = m.foundItem.isOwner;
    const other = lostMine ? m.foundItem : foundMine ? m.lostItem : null;
    const side = function (it, label, mine) {
      return '<div class="match-side"><span class="muted">' + label + (mine ? ' (yours)' : '') + '</span><strong>' + App.esc(it.itemName) + '</strong>' +
        App.esc(it.location) + ' &middot; ' + App.fmtDate(it.date) + '<br><a href="/item?id=' + it.id + '">View details</a></div>';
    };
    let foot = '';
    if (m.status === 'Suggested') {
      foot = '<div class="row"><button class="btn btn-primary btn-sm" data-act="confirm" data-id="' + m.id + '">Yes, this looks right</button>' +
        '<button class="btn btn-outline btn-sm" data-act="reject" data-id="' + m.id + '">Not a match</button></div>';
    } else {
      foot = '<div class="alert alert-success" style="margin:0">Confirmed. ' +
        (other ? 'Contact: <strong>' + App.esc(other.contactInfo) + '</strong>. ' : '') + 'After the item is handed over, mark your report as recovered.</div>';
    }
    return (
      '<div class="match-card"><div class="row between"><span class="chip chip-potential">Potential Match Found</span><strong>' + m.score + '% similar</strong></div>' +
      '<div class="score-bar" aria-hidden="true"><span style="width:' + m.score + '%"></span></div>' +
      '<ul class="reasons">' + m.reasons.map(function (r) { return '<li>' + App.esc(r) + '</li>'; }).join('') + '</ul>' +
      '<div class="match-pair">' + side(m.lostItem, 'Lost item', lostMine) + side(m.foundItem, 'Found item', foundMine) + '</div>' +
      '<p class="help">This is only a suggestion based on similar details. Please verify the item before handing it over or collecting it.</p>' + foot + '</div>'
    );
  }

  function matches() {
    const head = '<div class="section-head"><div><h2>Possible matches</h2><p>The portal compares category, name, keywords, location and date.</p></div></div>';
    if (!state.matches.length) return head + '<div class="empty"><h3>No possible matches yet</h3><p>When someone reports a similar item, it will show up here and in your notifications.</p></div>';
    return head + state.matches.map(matchCard).join('');
  }

  function notifications() {
    const head = '<div class="section-head"><h2>Notifications</h2>' +
      (state.unread ? '<button class="btn btn-outline btn-sm" data-act="readall">Mark all as read</button>' : '') + '</div>';
    if (!state.notes.length) return head + '<div class="empty"><h3>No notifications yet</h3></div>';
    return head + state.notes.map(function (n) {
      return '<div class="note-item ' + (n.read ? '' : 'unread') + '"><span class="note-dot"></span><div style="flex:1"><p>' + App.esc(n.message) + '</p><small>' + App.timeAgo(n.createdAt) + '</small></div>' +
        (n.read ? '' : '<button class="btn btn-ghost btn-sm" data-act="read" data-id="' + n._id + '">Mark read</button>') + '</div>';
    }).join('');
  }

  function render() {
    setTabBadges();
    document.querySelectorAll('.tabs button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.tab === tab); });
    const views = { overview: overview, lost: function () { return reports('Lost'); }, found: function () { return reports('Found'); }, matches: matches, notifications: notifications };
    panel.innerHTML = views[tab]();
  }

  function go(t) {
    tab = TABS.indexOf(t) >= 0 ? t : 'overview';
    history.replaceState(null, '', '#' + tab);
    render();
  }

  async function refresh() { await loadAll(); render(); }

  // ---------- actions ----------
  async function run(promise, okMessage) {
    try {
      const d = await promise;
      App.toast(okMessage || d.message, 'success');
      await refresh();
    } catch (e) { App.toast(e.message, 'error'); }
  }

  panel.addEventListener('click', async function (e) {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const id = b.dataset.id;
    const act = b.dataset.act;
    const item = state.items.find(function (i) { return i.id === id; });

    if (act === 'edit') return openEdit(item);
    if (act === 'claimed') return run(App.api('/api/items/' + id + '/status', { method: 'PATCH', json: { status: 'Claimed' } }));
    if (act === 'resolved') {
      if (await App.confirm('Mark "' + item.itemName + '" as recovered? It will be removed from the public listings.', 'Mark recovered')) {
        run(App.api('/api/items/' + id + '/status', { method: 'PATCH', json: { status: 'Resolved' } }));
      }
      return;
    }
    if (act === 'check') return run(App.api('/api/matches/generate/' + id, { method: 'POST' }));
    if (act === 'delete') {
      if (await App.confirm('Delete the report "' + item.itemName + '"? This cannot be undone.', 'Delete', true)) {
        run(App.api('/api/items/' + id, { method: 'DELETE' }));
      }
      return;
    }
    if (act === 'confirm') {
      if (await App.confirm('Confirm that this match is correct? The other student will be notified.', 'Confirm match')) {
        run(App.api('/api/matches/' + id, { method: 'PATCH', json: { status: 'Confirmed' } }));
      }
      return;
    }
    if (act === 'reject') return run(App.api('/api/matches/' + id, { method: 'PATCH', json: { status: 'Rejected' } }));
    if (act === 'read') return run(App.api('/api/notifications/' + id + '/read', { method: 'PATCH' }), 'Marked as read.');
    if (act === 'readall') return run(App.api('/api/notifications/read-all', { method: 'PATCH' }));
  });

  document.querySelector('.tabs').addEventListener('click', function (e) {
    const b = e.target.closest('button[data-tab]');
    if (b) go(b.dataset.tab);
  });
  window.addEventListener('hashchange', function () { go(location.hash.slice(1)); });

  // ---------- edit dialog ----------
  function openEdit(item) {
    editAlert.classList.add('hidden');
    editForm.dataset.id = item.id;
    editForm.itemName.value = item.itemName;
    editForm.category.value = item.category;
    editForm.description.value = item.description;
    editForm.date.value = App.dateInputValue(item.date);
    editForm.date.max = App.todayISO();
    editForm.location.value = item.location;
    editForm.contactInfo.value = item.contactInfo || '';
    editForm.image.value = '';
    document.getElementById('editFinderField').classList.toggle('hidden', item.type !== 'Found');
    editForm.finderName.value = item.finderName || '';
    document.getElementById('editTitle').textContent = 'Edit ' + item.type.toLowerCase() + ' report';
    editDlg.showModal();
  }
  document.getElementById('editCancel').addEventListener('click', function () { editDlg.close(); });
  editForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    const btn = editForm.querySelector('button[type=submit]');
    App.setBusy(btn, true, 'Saving...');
    try {
      const d = await App.api('/api/items/' + editForm.dataset.id, { method: 'PUT', form: new FormData(editForm) });
      editDlg.close();
      App.toast(d.message, 'success');
      await refresh();
    } catch (err) {
      App.showAlert(editAlert, err.message, 'error');
    }
    App.setBusy(btn, false);
  });

  App.ready.then(async function (user) {
    if (!user) { window.location.href = '/login?next=/dashboard'; return; }
    state.user = user;
    document.getElementById('dashName').textContent = user.name;
    try { await loadAll(); } catch (e) { App.toast(e.message, 'error'); }
    go(location.hash.slice(1) || 'overview');
  });
})();
