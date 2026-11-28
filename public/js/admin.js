// Administrator dashboard
(function () {
  const main = document.getElementById('adminMain');
  const side = document.getElementById('adminSide');
  let section = 'overview';
  const reportState = { page: 1, q: '', type: '', status: '' };
  let usersCache = [];

  const STATUSES = ['Lost', 'Found', 'Potential Match', 'Claimed', 'Resolved'];

  function statCard(n, label) { return '<div class="stat-card"><div class="n">' + n + '</div><div class="l">' + label + '</div></div>'; }

  // ---------- Overview ----------
  async function overview() {
    const s = await App.api('/api/admin/stats');
    const max = Math.max.apply(null, s.byCategory.map(function (c) { return c.count; }).concat([1]));
    main.innerHTML =
      '<div class="section-head"><h1 style="margin:0">Overview</h1></div>' +
      '<div class="stat-grid">' + statCard(s.totalUsers, 'Total users') + statCard(s.totalLost, 'Total lost items') + statCard(s.totalFound, 'Total found items') + statCard(s.totalResolved, 'Total resolved cases') + '</div>' +
      '<div class="stat-grid">' + statCard(s.activeReports, 'Active reports') + statCard(s.openMatches, 'Potential matches to verify') + '</div>' +
      '<div class="card cat-bars"><h3>Reports by category</h3>' +
      (s.byCategory.length ? s.byCategory.map(function (c) {
        return '<div class="bar-row"><span>' + App.esc(c.category) + '</span><div class="score-bar" style="margin:0"><span style="width:' + Math.round((c.count / max) * 100) + '%"></span></div><strong>' + c.count + '</strong></div>';
      }).join('') : '<p class="muted">No reports yet.</p>') + '</div>';
  }

  // ---------- Reports ----------
  async function reports() {
    if (!document.getElementById('rq')) {
      main.innerHTML =
        '<div class="section-head"><h1 style="margin:0">Manage reports</h1></div>' +
        '<form class="toolbar" id="reportFilter">' +
          '<input id="rq" type="search" placeholder="Search by item, category, location..." aria-label="Search reports">' +
          '<select id="rtype" aria-label="Type"><option value="">Lost and found</option><option value="lost">Lost only</option><option value="found">Found only</option></select>' +
          '<select id="rstatus" aria-label="Status"><option value="">Any status</option>' + STATUSES.map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select>' +
          '<button class="btn btn-primary btn-sm" type="submit">Search</button></form>' +
        '<div id="reportTable"></div><div class="pagination" id="rpager"></div>';
      document.getElementById('rq').value = reportState.q;
      document.getElementById('rtype').value = reportState.type;
      document.getElementById('rstatus').value = reportState.status;
      document.getElementById('reportFilter').addEventListener('submit', function (e) {
        e.preventDefault();
        reportState.q = document.getElementById('rq').value.trim();
        reportState.type = document.getElementById('rtype').value;
        reportState.status = document.getElementById('rstatus').value;
        reportState.page = 1;
        loadReports();
      });
    }
    loadReports();
  }

  async function loadReports() {
    const q = new URLSearchParams({ page: reportState.page, limit: 10 });
    if (reportState.q) q.set('q', reportState.q);
    if (reportState.type) q.set('type', reportState.type);
    if (reportState.status) q.set('status', reportState.status);
    const d = await App.api('/api/admin/items?' + q.toString());
    const rows = d.items.map(function (i) {
      const opts = STATUSES.map(function (s) { return '<option' + (s === i.status ? ' selected' : '') + '>' + s + '</option>'; }).join('');
      return '<tr><td><strong>' + App.esc(i.itemName) + '</strong><br>' + App.typeChip(i) + '</td><td>' + App.esc(i.category) + '</td>' +
        '<td>' + App.esc(i.reporter || '') + '</td><td>' + App.fmtDate(i.date) + '<br><span class="muted">' + App.esc(i.location) + '</span></td>' +
        '<td><select data-act="status" data-id="' + i.id + '" aria-label="Status of ' + App.esc(i.itemName) + '">' + opts + '</select></td>' +
        '<td><div class="row" style="gap:6px;flex-wrap:nowrap">' +
          (i.status !== 'Resolved' ? '<button class="btn btn-accent btn-sm" data-act="recover" data-id="' + i.id + '">Mark recovered</button>' : '') +
          '<a class="btn btn-ghost btn-sm" href="/item?id=' + i.id + '">View</a>' +
          '<button class="btn btn-danger btn-sm" data-act="delete-item" data-id="' + i.id + '" data-name="' + App.esc(i.itemName) + '">Delete</button></div></td></tr>';
    }).join('');
    document.getElementById('reportTable').innerHTML =
      '<p class="result-info">' + d.total + ' report(s)</p><div class="table-wrap"><table class="data"><thead><tr><th>Item</th><th>Category</th><th>Reported by</th><th>Date / place</th><th>Status</th><th>Actions</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="6" class="muted">No reports found.</td></tr>') + '</tbody></table></div>';
    App.pager(document.getElementById('rpager'), d.page, d.pages, function (p) { reportState.page = p; loadReports(); });
  }

  // ---------- Users ----------
  async function users(q) {
    const d = await App.api('/api/admin/users' + (q ? '?q=' + encodeURIComponent(q) : ''));
    usersCache = d.users;
    const me = App.user._id;
    const rows = d.users.map(function (u) {
      const self = u._id === me;
      return '<tr><td><strong>' + App.esc(u.name) + '</strong></td><td>' + App.esc(u.email) + '</td><td>' + App.esc(u.studentId) + '</td>' +
        '<td><span class="chip ' + (u.role === 'admin' ? 'chip-claimed' : 'chip-cat') + '">' + (u.role === 'admin' ? 'Administrator' : 'Student') + '</span></td>' +
        '<td>' + u.reports + '</td><td>' + App.fmtDate(u.createdAt) + '</td><td>' +
        (self ? '<span class="muted">This is you</span>' :
          '<div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn btn-outline btn-sm" data-act="role" data-id="' + u._id + '" data-role="' + (u.role === 'admin' ? 'user' : 'admin') + '">' + (u.role === 'admin' ? 'Make student' : 'Make admin') + '</button>' +
          '<button class="btn btn-danger btn-sm" data-act="delete-user" data-id="' + u._id + '" data-name="' + App.esc(u.name) + '">Delete</button></div>') + '</td></tr>';
    }).join('');
    main.innerHTML =
      '<div class="section-head"><h1 style="margin:0">Manage users</h1></div>' +
      '<form class="toolbar" id="userFilter"><input id="uq" type="search" placeholder="Search by name, email or student ID" aria-label="Search users" value="' + App.esc(q || '') + '"><button class="btn btn-primary btn-sm" type="submit">Search</button></form>' +
      '<div class="table-wrap"><table class="data"><thead><tr><th>Name</th><th>Email</th><th>Student ID</th><th>Role</th><th>Reports</th><th>Joined</th><th>Actions</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="7" class="muted">No users found.</td></tr>') + '</tbody></table></div>';
    document.getElementById('userFilter').addEventListener('submit', function (e) {
      e.preventDefault();
      users(document.getElementById('uq').value.trim());
    });
  }

  // ---------- Matches ----------
  async function matches() {
    const d = await App.api('/api/admin/matches');
    const rows = d.matches.map(function (m) {
      return '<tr><td><strong>' + m.score + '%</strong></td><td>' + App.esc(m.lostItem.itemName) + '<br><span class="muted">' + App.esc(m.lostItem.location) + '</span></td>' +
        '<td>' + App.esc(m.foundItem.itemName) + '<br><span class="muted">' + App.esc(m.foundItem.location) + '</span></td>' +
        '<td>' + App.esc(m.status) + '</td><td style="min-width:220px">' + m.reasons.map(App.esc).join('; ') + '</td></tr>';
    }).join('');
    main.innerHTML =
      '<div class="section-head"><div><h1 style="margin:0">Potential matches</h1><p class="muted" style="margin:4px 0 0">Suggestions only. Students verify them from their dashboard.</p></div>' +
      '<button class="btn btn-primary" data-act="generate">Generate matches now</button></div>' +
      '<div class="table-wrap"><table class="data"><thead><tr><th>Score</th><th>Lost item</th><th>Found item</th><th>Status</th><th>Why it was suggested</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="5" class="muted">No matches yet.</td></tr>') + '</tbody></table></div>';
  }

  // ---------- Send update ----------
  async function updates() {
    const d = await App.api('/api/admin/users');
    const options = '<option value="all">All students</option>' + d.users.filter(function (u) { return u.role === 'user'; }).map(function (u) {
      return '<option value="' + u._id + '">' + App.esc(u.name) + ' (' + App.esc(u.studentId) + ')</option>';
    }).join('');
    main.innerHTML =
      '<div class="section-head"><h1 style="margin:0">Send an update</h1></div>' +
      '<div class="form-card" style="max-width:640px"><div id="updAlert" class="hidden" role="alert"></div>' +
      '<form id="updForm"><div class="field"><label for="updTo">Send to</label><select id="updTo">' + options + '</select></div>' +
      '<div class="field"><label for="updMsg">Message</label><textarea id="updMsg" maxlength="400" required placeholder="Example: Found items can be collected from the Help Desk between 10 AM and 4 PM."></textarea></div>' +
      '<button class="btn btn-primary" type="submit">Send update</button></form></div>';
    document.getElementById('updForm').addEventListener('submit', async function (e) {
      e.preventDefault();
      const box = document.getElementById('updAlert');
      try {
        const r = await App.api('/api/admin/notify', { method: 'POST', json: { userId: document.getElementById('updTo').value, message: document.getElementById('updMsg').value } });
        App.showAlert(box, r.message, 'success');
        document.getElementById('updMsg').value = '';
      } catch (err) { App.showAlert(box, err.message, 'error'); }
    });
  }

  // ---------- navigation ----------
  const views = { overview: overview, reports: reports, users: function () { return users(''); }, matches: matches, updates: updates };
  async function show(name) {
    section = views[name] ? name : 'overview';
    history.replaceState(null, '', '#' + section);
    side.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.section === section); });
    main.innerHTML = '<p class="muted">Loading...</p>';
    try { await views[section](); } catch (e) { main.innerHTML = '<div class="alert alert-error">' + App.esc(e.message) + '</div>'; }
  }
  side.addEventListener('click', function (e) {
    const b = e.target.closest('button[data-section]');
    if (b) show(b.dataset.section);
  });

  async function act(promise) {
    try { const d = await promise; App.toast(d.message, 'success'); await show(section); }
    catch (err) { App.toast(err.message, 'error'); await show(section); }
  }

  main.addEventListener('change', function (e) {
    const sel = e.target.closest('select[data-act="status"]');
    if (sel) act(App.api('/api/admin/items/' + sel.dataset.id + '/status', { method: 'PATCH', json: { status: sel.value } }));
  });

  main.addEventListener('click', async function (e) {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const a = b.dataset.act;
    if (a === 'recover') act(App.api('/api/admin/items/' + b.dataset.id + '/status', { method: 'PATCH', json: { status: 'Resolved' } }));
    if (a === 'delete-item' && await App.confirm('Delete the report "' + b.dataset.name + '"? The owner will be notified.', 'Delete report', true)) {
      act(App.api('/api/admin/items/' + b.dataset.id, { method: 'DELETE' }));
    }
    if (a === 'role') act(App.api('/api/admin/users/' + b.dataset.id + '/role', { method: 'PATCH', json: { role: b.dataset.role } }));
    if (a === 'delete-user' && await App.confirm('Delete the user "' + b.dataset.name + '" and all of their reports?', 'Delete user', true)) {
      act(App.api('/api/admin/users/' + b.dataset.id, { method: 'DELETE' }));
    }
    if (a === 'generate') act(App.api('/api/matches/generate', { method: 'POST' }));
  });

  App.ready.then(function (user) {
    if (!user || user.role !== 'admin') { window.location.href = '/admin-login'; return; }
    show(location.hash.slice(1) || 'overview');
  });
})();
