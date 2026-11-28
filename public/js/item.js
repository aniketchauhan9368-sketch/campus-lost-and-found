// Item details page
(function () {
  const host = document.getElementById('detail');
  const id = new URLSearchParams(window.location.search).get('id');

  App.ready.then(async function (user) {
    if (!id) { host.innerHTML = '<div class="empty"><h3>No item selected</h3></div>'; return; }
    try {
      const { item } = await App.api('/api/items/' + encodeURIComponent(id));
      document.title = item.itemName + ' - Campus Lost & Found';
      const isLost = item.type === 'Lost';
      let contact;
      if (item.status === 'Resolved') contact = '<div class="alert alert-info">This item has been recovered. No further action is needed.</div>';
      else if (user) contact = '<div class="contact-box"><strong>Contact</strong><p class="mt-1">' + App.esc(item.contactInfo) +
        '</p><p class="help">' + (isLost ? 'If you have found this item, please contact the owner.' : 'If this is your item, contact the finder and be ready to describe it (do not rely only on the photo).') + '</p></div>';
      else contact = '<div class="contact-box"><strong>Contact details are hidden</strong><p class="help">Please <a href="/login?next=' + encodeURIComponent('/item?id=' + item.id) + '">log in</a> to see how to contact the ' + (isLost ? 'owner' : 'finder') + '.</p></div>';

      host.innerHTML =
        '<div class="detail-media">' + App.media(item) + '</div>' +
        '<div><div class="row">' + App.typeChip(item) + App.statusChip(item) + '<span class="chip chip-cat">' + App.esc(item.category) + '</span></div>' +
          '<h1 class="mt-1">' + App.esc(item.itemName) + '</h1>' +
          '<p>' + App.esc(item.description).replace(/\n/g, '<br>') + '</p>' +
          '<dl class="facts">' +
            '<dt>' + (isLost ? 'Lost on' : 'Found on') + '</dt><dd>' + App.fmtDate(item.date) + '</dd>' +
            '<dt>' + (isLost ? 'Lost at' : 'Found at') + '</dt><dd>' + App.esc(item.location) + '</dd>' +
            (item.finderName ? '<dt>Finder</dt><dd>' + App.esc(item.finderName) + '</dd>' : '') +
            (item.reporter && !item.finderName ? '<dt>Reported by</dt><dd>' + App.esc(item.reporter) + '</dd>' : '') +
            '<dt>Reported</dt><dd>' + App.timeAgo(item.createdAt) + '</dd>' +
            '<dt>Status</dt><dd>' + App.esc(item.status === 'Resolved' ? 'Recovered' : item.status) + '</dd>' +
          '</dl>' + contact +
          (item.isOwner ? '<p class="mt-2"><a class="btn btn-primary" href="/dashboard">Manage this report</a></p>' : '') +
        '</div>';
    } catch (e) {
      host.innerHTML = '<div class="empty" style="grid-column:1/-1"><h3>' + App.esc(e.message) + '</h3><a class="btn btn-primary" href="/">Back to home</a></div>';
    }
  });
})();
