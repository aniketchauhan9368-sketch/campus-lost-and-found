/* ============================================================
   app.js - shared code used by every page
   (API helper, navigation bar, footer, item cards, toasts ...)
   ============================================================ */
(function () {
  'use strict';

  const CATEGORIES = ['Electronics', 'ID Cards', 'Books and Notes', 'Bags', 'Clothing', 'Accessories', 'Water Bottles', 'Keys', 'Other'];
  const ICONS = {
    'Electronics': '💻', 'ID Cards': '🪪', 'Books and Notes': '📚', 'Bags': '🎒', 'Clothing': '👕',
    'Accessories': '⌚', 'Water Bottles': '🧴', 'Keys': '🔑', 'Other': '📦'
  };

  const App = { CATEGORIES, ICONS, user: null };

  // ---------- helpers ----------
  App.esc = function (value) {
    return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  App.fmtDate = function (d) {
    if (!d) return '';
    return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  App.timeAgo = function (d) {
    const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' hr ago';
    if (s < 86400 * 30) return Math.floor(s / 86400) + ' day(s) ago';
    return App.fmtDate(d);
  };

  App.todayISO = function () {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  };

  App.dateInputValue = function (d) {
    const x = new Date(d);
    x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
    return x.toISOString().slice(0, 10);
  };

  // Talks to the backend. Throws an Error with a friendly message when something fails.
  App.api = async function (url, options) {
    const o = options || {};
    const init = { method: o.method || 'GET', headers: {}, credentials: 'same-origin' };
    if (o.json !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(o.json);
    } else if (o.form) {
      init.body = o.form; // FormData (used for image upload)
    }
    let res;
    try {
      res = await fetch(url, init);
    } catch (e) {
      throw new Error('Cannot reach the server. Is it running?');
    }
    let data = {};
    try { data = await res.json(); } catch (e) { /* no body */ }
    if (!res.ok) {
      const err = new Error(data.message || 'Something went wrong. Please try again.');
      err.status = res.status;
      throw err;
    }
    return data;
  };

  // ---------- toast ----------
  App.toast = function (message, type) {
    let host = document.querySelector('.toast-host');
    if (!host) {
      host = document.createElement('div');
      host.className = 'toast-host';
      host.setAttribute('role', 'status');
      host.setAttribute('aria-live', 'polite');
      document.body.appendChild(host);
    }
    const t = document.createElement('div');
    t.className = 'toast ' + (type || '');
    t.textContent = message;
    host.appendChild(t);
    setTimeout(function () { t.remove(); }, 4500);
  };

  // ---------- confirm dialog ----------
  App.confirm = function (message, okLabel, danger) {
    return new Promise(function (resolve) {
      const dlg = document.createElement('dialog');
      dlg.innerHTML =
        '<div class="dialog-body"><h3>Please confirm</h3><p>' + App.esc(message) + '</p>' +
        '<div class="dialog-actions"><button class="btn btn-ghost" data-v="0">Cancel</button>' +
        '<button class="btn ' + (danger ? 'btn-danger' : 'btn-primary') + '" data-v="1">' + App.esc(okLabel || 'Confirm') + '</button></div></div>';
      document.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) {
        const b = e.target.closest('button[data-v]');
        if (!b) return;
        dlg.close();
        dlg.remove();
        resolve(b.dataset.v === '1');
      });
      dlg.addEventListener('cancel', function () { dlg.remove(); resolve(false); });
      dlg.showModal();
    });
  };

  // ---------- status / cards ----------
  App.statusChip = function (item) {
    const map = {
      'Potential Match': ['chip-potential', 'Potential Match'],
      'Claimed': ['chip-claimed', 'Claimed'],
      'Resolved': ['chip-resolved', 'Recovered']
    };
    const m = map[item.status];
    return m ? '<span class="chip ' + m[0] + '">' + m[1] + '</span>' : '';
  };

  App.typeChip = function (item) {
    return '<span class="chip ' + (item.type === 'Lost' ? 'chip-lost' : 'chip-found') + '">' + item.type + '</span>';
  };

  App.media = function (item) {
    return item.image
      ? '<img src="' + App.esc(item.image) + '" alt="' + App.esc(item.itemName) + '" loading="lazy">'
      : '<span aria-hidden="true">' + (App.ICONS[item.category] || '📦') + '</span>';
  };

  App.itemCard = function (item) {
    const dateLabel = item.type === 'Lost' ? 'Lost on ' : 'Found on ';
    const placeLabel = item.type === 'Lost' ? 'Lost at ' : 'Found at ';
    return (
      '<article class="item-card">' +
        '<a class="item-media" href="/item?id=' + item.id + '" aria-label="View ' + App.esc(item.itemName) + '">' +
          App.media(item) +
          '<span class="item-chips">' + App.typeChip(item) + App.statusChip(item) + '</span>' +
        '</a>' +
        '<div class="item-body">' +
          '<h3><a href="/item?id=' + item.id + '">' + App.esc(item.itemName) + '</a></h3>' +
          '<div class="item-meta"><span>' + App.esc(item.category) + '</span>' +
            '<span>' + dateLabel + App.fmtDate(item.date) + '</span>' +
            '<span>' + placeLabel + App.esc(item.location) + '</span></div>' +
          '<p class="item-desc">' + App.esc(item.description) + '</p>' +
          '<div class="item-foot"><a class="btn btn-outline btn-sm" href="/item?id=' + item.id + '">View details</a></div>' +
        '</div>' +
      '</article>'
    );
  };

  App.fillCategories = function (select, placeholder) {
    if (!select) return;
    const first = placeholder !== undefined ? '<option value="">' + placeholder + '</option>' : '';
    select.innerHTML = first + CATEGORIES.map(function (c) { return '<option value="' + c + '">' + c + '</option>'; }).join('');
  };

  // Simple pagination buttons
  App.pager = function (el, page, pages, onChange) {
    if (!el) return;
    if (pages <= 1) { el.innerHTML = ''; return; }
    const btn = function (label, p, opts) {
      const o = opts || {};
      return '<button type="button" data-p="' + p + '"' + (o.disabled ? ' disabled' : '') + (o.current ? ' aria-current="true"' : '') + '>' + label + '</button>';
    };
    let html = btn('Previous', page - 1, { disabled: page <= 1 });
    const start = Math.max(1, page - 2);
    const end = Math.min(pages, start + 4);
    for (let i = start; i <= end; i++) html += btn(i, i, { current: i === page });
    html += btn('Next', page + 1, { disabled: page >= pages });
    el.innerHTML = html;
    el.onclick = function (e) {
      const b = e.target.closest('button[data-p]');
      if (b && !b.disabled) onChange(parseInt(b.dataset.p, 10));
    };
  };

  App.setBusy = function (button, busy, text) {
    if (!button) return;
    if (busy) { button.dataset.label = button.textContent; button.textContent = text || 'Please wait...'; button.disabled = true; }
    else { button.textContent = button.dataset.label || button.textContent; button.disabled = false; }
  };

  App.showAlert = function (el, message, type) {
    if (!el) return;
    el.className = 'alert alert-' + (type || 'error');
    el.textContent = message;
    el.classList.remove('hidden');
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  // ---------- navbar + footer ----------
  function renderNav(user) {
    const host = document.getElementById('navbar');
    if (!host) return;
    const page = document.body.dataset.page || '';
    const active = function (p) { return page === p ? ' class="active" aria-current="page"' : ''; };

    let right = '';
    if (user) {
      right =
        '<a href="/dashboard"' + active('dashboard') + '>Dashboard</a>' +
        (user.role === 'admin' ? '<a href="/admin"' + active('admin') + '>Admin</a>' : '') +
        '<a class="nav-bell" href="/dashboard#notifications">Notifications <span class="badge hidden" id="navUnread">0</span></a>' +
        '<button class="btn btn-outline" id="logoutBtn" type="button">Log out</button>';
    } else {
      right = '<a class="btn btn-outline" href="/login">Login</a><a class="btn btn-primary" href="/register">Register</a>';
    }

    host.innerHTML =
      '<header class="navbar"><div class="container nav-inner">' +
        '<a class="brand" href="/"><img src="/images/logo.svg" alt="" width="38" height="38"><span>Campus Lost &amp; Found<small>Student help portal</small></span></a>' +
        '<button class="nav-toggle" id="navToggle" type="button" aria-label="Open menu" aria-expanded="false"><span></span><span></span><span></span></button>' +
        '<nav class="nav-links" id="navLinks" aria-label="Main">' +
          '<a href="/"' + active('home') + '>Home</a>' +
          '<a href="/lost-items"' + active('lost-items') + '>Lost Items</a>' +
          '<a href="/found-items"' + active('found-items') + '>Found Items</a>' +
          '<details class="nav-dropdown"><summary>Report Item</summary><div class="menu">' +
            '<a href="/report-lost">I lost something</a><a href="/report-found">I found something</a></div></details>' +
          right +
        '</nav>' +
      '</div></header>';

    document.getElementById('navToggle').addEventListener('click', function () {
      const links = document.getElementById('navLinks');
      const open = links.classList.toggle('open');
      this.setAttribute('aria-expanded', open);
    });
    const lo = document.getElementById('logoutBtn');
    if (lo) lo.addEventListener('click', async function () {
      try { await App.api('/api/auth/logout', { method: 'POST' }); } catch (e) { /* ignore */ }
      window.location.href = '/';
    });
    if (user) {
      App.api('/api/notifications').then(function (d) { App.setUnread(d.unread); }).catch(function () {});
    }
  }

  App.setUnread = function (n) {
    const b = document.getElementById('navUnread');
    if (!b) return;
    b.textContent = n;
    b.classList.toggle('hidden', !n);
  };

  function renderFooter() {
    const host = document.getElementById('footer');
    if (!host) return;
    host.innerHTML =
      '<footer class="footer"><div class="container footer-grid">' +
        '<div><h4>The Campus Lost &amp; Found Portal</h4>' +
          '<p>A BCA minor project that helps students report lost belongings, share found items and reconnect with their possessions.</p>' +
          '<p>Built with HTML, CSS, JavaScript, Node.js, Express.js and MongoDB.</p></div>' +
        '<div><h4>Quick links</h4><a href="/lost-items">Lost items</a><a href="/found-items">Found items</a><a href="/report-lost">Report lost item</a><a href="/report-found">Report found item</a></div>' +
        '<div><h4>Account</h4><a href="/login">Login</a><a href="/register">Register</a><a href="/dashboard">My dashboard</a><a href="/admin-login">Administrator login</a></div>' +
      '</div><div class="footer-bottom">Academic project for learning purposes. Matches are only suggestions - always verify an item before handing it over.</div></footer>';
  }

  // ---------- start ----------
  App.ready = (async function () {
    let user = null;
    try { user = (await App.api('/api/auth/me')).user; } catch (e) { /* server offline */ }
    App.user = user;
    renderNav(user);
    renderFooter();
    return user;
  })();

  window.App = App;
})();
