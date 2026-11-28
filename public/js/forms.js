// Login, register, admin login and the two "report item" forms
(function () {
  const page = document.body.dataset.page;

  // Only allow redirects to pages inside this website.
  function safeNext() {
    const n = new URLSearchParams(window.location.search).get('next');
    return n && n.startsWith('/') && !n.startsWith('//') ? n : '';
  }

  function clearErrors(box) { box.classList.add('hidden'); }

  // ---------------- Login ----------------
  if (page === 'login' || page === 'admin-login') {
    const form = document.getElementById('authForm');
    const box = document.getElementById('formAlert');
    const isAdmin = page === 'admin-login';
    App.ready.then(function (user) {
      if (user && (!isAdmin || user.role === 'admin')) window.location.replace(isAdmin ? '/admin' : (safeNext() || '/dashboard'));
    });
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      clearErrors(box);
      const btn = form.querySelector('button[type=submit]');
      App.setBusy(btn, true, 'Signing in...');
      try {
        await App.api(isAdmin ? '/api/auth/admin-login' : '/api/auth/login', {
          method: 'POST',
          json: { email: form.email.value, password: form.password.value }
        });
        window.location.href = isAdmin ? '/admin' : (safeNext() || '/dashboard');
      } catch (err) {
        App.showAlert(box, err.message, 'error');
        App.setBusy(btn, false);
      }
    });
  }

  // ---------------- Register ----------------
  if (page === 'register') {
    const form = document.getElementById('authForm');
    const box = document.getElementById('formAlert');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      clearErrors(box);
      const v = form.elements;
      if (v.password.value !== v.confirmPassword.value) return App.showAlert(box, 'Password and confirm password do not match.', 'error');
      if (v.password.value.length < 8 || !/[A-Za-z]/.test(v.password.value) || !/[0-9]/.test(v.password.value)) {
        return App.showAlert(box, 'Password must be at least 8 characters and contain a letter and a number.', 'error');
      }
      const btn = form.querySelector('button[type=submit]');
      App.setBusy(btn, true, 'Creating account...');
      try {
        await App.api('/api/auth/register', {
          method: 'POST',
          json: {
            name: v.name.value, email: v.email.value, studentId: v.studentId.value,
            password: v.password.value, confirmPassword: v.confirmPassword.value
          }
        });
        window.location.href = safeNext() || '/dashboard';
      } catch (err) {
        App.showAlert(box, err.message, 'error');
        App.setBusy(btn, false);
      }
    });
  }

  // ---------------- Report lost / found ----------------
  if (page === 'report-lost' || page === 'report-found') {
    const type = page === 'report-lost' ? 'lost' : 'found';
    const form = document.getElementById('reportForm');
    const box = document.getElementById('formAlert');
    const done = document.getElementById('successPanel');
    App.fillCategories(form.category, 'Choose a category');
    form.date.max = App.todayISO();
    form.date.value = App.todayISO();

    App.ready.then(function (user) {
      if (!user) { window.location.href = '/login?next=' + encodeURIComponent(window.location.pathname); return; }
      form.contactInfo.value = user.email;
      if (form.finderName) form.finderName.value = user.name;
    });

    const preview = document.getElementById('imgPreview');
    form.image.addEventListener('change', function () {
      const f = form.image.files[0];
      preview.classList.add('hidden');
      if (!f) return;
      if (!/^image\/(jpeg|png|webp|gif)$/.test(f.type)) {
        form.image.value = '';
        return App.showAlert(box, 'Only JPG, PNG, WEBP or GIF images are allowed.', 'error');
      }
      if (f.size > 3 * 1024 * 1024) {
        form.image.value = '';
        return App.showAlert(box, 'Image is too large. Maximum size is 3 MB.', 'error');
      }
      clearErrors(box);
      preview.src = URL.createObjectURL(f);
      preview.classList.remove('hidden');
    });

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      clearErrors(box);
      const btn = form.querySelector('button[type=submit]');
      App.setBusy(btn, true, 'Submitting...');
      try {
        const data = await App.api('/api/items/' + type, { method: 'POST', form: new FormData(form) });
        form.classList.add('hidden');
        done.classList.remove('hidden');
        done.querySelector('[data-msg]').textContent = data.message;
        done.querySelector('[data-match]').classList.toggle('hidden', !data.hasPotentialMatch);
        done.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } catch (err) {
        App.showAlert(box, err.message, 'error');
        App.setBusy(btn, false);
      }
    });

    const again = document.getElementById('reportAnother');
    if (again) again.addEventListener('click', function () { window.location.reload(); });
  }
})();
