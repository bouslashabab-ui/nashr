/* Nashr — router, auth, boot */
(function () {
  const root = document.getElementById('root');

  async function loadSettings() {
    window.__settings = await DB.store.settings();
    if (!window.__settings.github) window.__settings.github = {};
    const theme = localStorage.getItem('nashr.theme') || 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    return window.__settings;
  }

  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('nashr.theme', t); } catch (e) {}
    document.querySelectorAll('[data-theme-toggle]').forEach(b => {
      b.innerHTML = t === 'dark' ? U.icon('moon') : U.icon('sun');
    });
  }

  function nav(to) { location.hash = to; }

  /* ---------------- auth screens ---------------- */
  const AUTH_SIDE = `
    <div class="auth-side">
      <a class="brand" href="#/"><span class="logo">ن</span> Nashr</a>
      <div style="position:relative;z-index:2">
        <h2 style="font-size:26px;letter-spacing:-.02em;margin:0 0 10px">موقعك على الإنترنت<br>في أقل من دقيقة.</h2>
        <p class="muted small" style="max-width:340px">ارفع ملفات موقعك، اضغط Deploy، وخد رابطك. من غير سيرفرات ولا إعدادات معقدة.</p>
        <div class="code" style="margin-top:18px;max-width:340px">$ nashr deploy ./site
✔ 42 files · 3.1 MB
✔ https://nashr.dev/s/my-site</div>
      </div>
      <div class="small muted" style="position:relative;z-index:2">مجاني · HTTPS تلقائي · بدون كارت</div>
    </div>`;

  function authPage(inner) {
    return `<div class="auth-wrap">${AUTH_SIDE}<div class="auth-main"><div class="auth-card">${inner}</div></div></div>`;
  }

  async function viewLogin() {
    root.innerHTML = authPage(`
      <h1>تسجيل الدخول</h1>
      <p class="muted small" style="margin:0 0 22px">أهلاً بيك تاني.</p>
      <div id="loginErr"></div>
      <div class="field"><label>الإيميل</label><input class="input" id="email" type="email" dir="ltr" style="text-align:left" autocomplete="username"></div>
      <div class="field"><label>كلمة السر</label><input class="input" id="pass" type="password" dir="ltr" style="text-align:left" autocomplete="current-password"></div>
      <div class="row between" style="margin-bottom:16px">
        <label class="row small muted" style="gap:6px"><input type="checkbox" id="remember" checked> فاكرني</label>
        <a class="small" href="#/forgot" style="color:var(--acc-2)">نسيت كلمة السر؟</a>
      </div>
      <button class="btn primary block" id="go">دخول</button>
      <p class="center small muted" style="margin-top:18px">مفيش حساب؟ <a href="#/signup" style="color:var(--acc-2)">اعمل حساب مجاني</a></p>`);

    const submit = async () => {
      const email = U.$('#email').value.trim(), pass = U.$('#pass').value;
      const err = U.$('#loginErr');
      err.innerHTML = '';
      if (!email || !pass) { err.innerHTML = '<div class="alert err">اكتب الإيميل وكلمة السر</div>'; return; }
      const u = await DB.store.userByEmail(email);
      if (!u) { err.innerHTML = '<div class="alert err">مفيش حساب بالإيميل ده</div>'; return; }
      const h = await DB.hashPassword(pass, u.salt);
      if (h.hash !== u.hash) { err.innerHTML = '<div class="alert err">كلمة السر غلط</div>'; return; }
      DB.session.set(u.id);
      await DB.store.log('تسجيل دخول', 'ok');
      nav('#/app/overview');
    };
    U.$('#go').addEventListener('click', submit);
    U.$('#pass').addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
  }

  async function viewSignup() {
    root.innerHTML = authPage(`
      <h1>اعمل حساب</h1>
      <p class="muted small" style="margin:0 0 22px">مجاني، ومن غير كارت بنكي.</p>
      <div id="signErr"></div>
      <div class="field"><label>الاسم</label><input class="input" id="name" autocomplete="name" placeholder="اسمك"></div>
      <div class="field"><label>الإيميل</label><input class="input" id="email" type="email" dir="ltr" style="text-align:left" autocomplete="email"></div>
      <div class="field"><label>كلمة السر</label><input class="input" id="pass" type="password" dir="ltr" style="text-align:left" autocomplete="new-password" placeholder="8 حروف على الأقل">
        <div class="hint">بتتخزن مشفرة (PBKDF2) على جهازك، مش على سيرفر.</div></div>
      <div class="field"><label>تأكيد كلمة السر</label><input class="input" id="pass2" type="password" dir="ltr" style="text-align:left"></div>
      <label class="row small muted" style="gap:8px;margin:4px 0 16px"><input type="checkbox" id="terms"> موافق على شروط الاستخدام</label>
      <button class="btn primary block" id="go">إنشاء الحساب</button>
      <p class="center small muted" style="margin-top:18px">عندك حساب؟ <a href="#/login" style="color:var(--acc-2)">دخول</a></p>`);

    U.$('#go').addEventListener('click', async () => {
      const name = U.$('#name').value.trim(), email = U.$('#email').value.trim();
      const p1 = U.$('#pass').value, p2 = U.$('#pass2').value;
      const err = U.$('#signErr');
      const fail = (m) => { err.innerHTML = '<div class="alert err">' + m + '</div>'; };
      if (!name) return fail('اكتب اسمك');
      if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email)) return fail('الإيميل مش صحيح');
      if (p1.length < 8) return fail('كلمة السر لازم 8 حروف على الأقل');
      if (p1 !== p2) return fail('كلمتين السر مش متطابقين');
      if (!U.$('#terms').checked) return fail('لازم توافق على الشروط');
      if (await DB.store.userByEmail(email)) return fail('فيه حساب بالإيميل ده بالفعل');
      const h = await DB.hashPassword(p1);
      const user = {
        id: DB.uid('usr'), name, email, hash: h.hash, salt: h.salt,
        createdAt: new Date().toISOString(), verified: false, plan: 'free'
      };
      await DB.store.saveUser(user);
      DB.session.set(user.id);
      await DB.store.log('اتعمل حساب جديد', 'ok');
      nav('#/verify');
    });
  }

  async function viewVerify() {
    const user = await DB.session.user();
    if (!user) return nav('#/login');
    if (!user.code) { user.code = String(Math.floor(100000 + Math.random() * 900000)); await DB.store.saveUser(user); }
    root.innerHTML = authPage(`
      <h1>تأكيد الإيميل</h1>
      <p class="muted small" style="margin:0 0 18px">بعتنا كود 6 أرقام على <b>${U.esc(user.email)}</b>.</p>
      <div class="alert info" style="margin-bottom:16px">${U.icon('bell')}<div>مفيش سيرفر إيميل في النسخة المجانية، فالكود ظاهر هنا: <b class="mono" style="font-size:16px">${user.code}</b></div></div>
      <div class="field"><label>الكود</label><input class="input mono" id="code" dir="ltr" style="text-align:center;letter-spacing:6px;font-size:18px" maxlength="6"></div>
      <button class="btn primary block" id="go">تأكيد</button>
      <button class="btn ghost block sm" id="skip" style="margin-top:10px">أكمل من غير تأكيد</button>`);
    U.$('#go').addEventListener('click', async () => {
      if (U.$('#code').value.trim() !== user.code) { U.toast('الكود غلط'); return; }
      user.verified = true; await DB.store.saveUser(user);
      U.toast('اتأكد ✓'); nav('#/app/overview');
    });
    U.$('#skip').addEventListener('click', () => nav('#/app/overview'));
  }

  async function viewForgot() {
    root.innerHTML = authPage(`
      <h1>استعادة كلمة السر</h1>
      <p class="muted small" style="margin:0 0 20px">اكتب إيميلك وهنطلعلك كود إعادة التعيين.</p>
      <div class="field"><label>الإيميل</label><input class="input" id="email" type="email" dir="ltr" style="text-align:left"></div>
      <button class="btn primary block" id="go">إرسال الكود</button>
      <div id="out" style="margin-top:14px"></div>
      <p class="center small muted" style="margin-top:18px"><a href="#/login" style="color:var(--acc-2)">رجوع للدخول</a></p>`);
    U.$('#go').addEventListener('click', async () => {
      const email = U.$('#email').value.trim();
      const u = await DB.store.userByEmail(email);
      const out = U.$('#out');
      if (!u) { out.innerHTML = '<div class="alert err">مفيش حساب بالإيميل ده</div>'; return; }
      u.code = String(Math.floor(100000 + Math.random() * 900000));
      await DB.store.saveUser(u);
      out.innerHTML = `
        <div class="alert info" style="margin-bottom:10px">الكود: <b class="mono">${u.code}</b> (ظاهر هنا لأن مفيش سيرفر إيميل)</div>
        <div class="field"><label>كلمة السر الجديدة</label><input class="input" type="password" id="np" dir="ltr" style="text-align:left"></div>
        <button class="btn block" id="reset">تعيين كلمة السر</button>`;
      U.$('#reset').addEventListener('click', async () => {
        const np = U.$('#np').value;
        if (np.length < 8) { U.toast('8 حروف على الأقل'); return; }
        const h = await DB.hashPassword(np);
        u.hash = h.hash; u.salt = h.salt; delete u.code;
        await DB.store.saveUser(u);
        U.toast('اتغيرت ✓'); nav('#/login');
      });
    });
  }

  /* ---------------- dashboard router ---------------- */
  const PAGES = {
    overview: { title: 'Overview', render: Dash.overview },
    projects: { title: 'My Projects', render: Dash.projects },
    deployments: { title: 'Deployments', render: Dash.deployments, init: Dash.deploymentsInit },
    domains: { title: 'Domains', render: Dash.domains, init: Dash.domainsInit },
    analytics: { title: 'Analytics', render: Dash.analytics },
    storage: { title: 'Storage', render: Dash.storage },
    billing: { title: 'Billing', render: Dash.billing },
    settings: { title: 'Settings', render: Dash.settings, init: Dash.settingsInit },
    support: { title: 'Support', render: Dash.support, init: Dash.supportInit }
  };

  async function viewApp(key, param) {
    const user = await DB.session.user();
    if (!user) { nav('#/login'); return; }
    let inner = '';
    let active = key;

    if (key === 'new') { inner = await Dash.newProject(user); }
    else if (key === 'projects' && param) { inner = await Dash.project(user, param); active = 'projects'; }
    else if (PAGES[key]) { inner = await PAGES[key].render(user); }
    else { inner = await Dash.overview(user); active = 'overview'; }

    root.innerHTML = Dash.shell(user, active, inner);
    document.title = (PAGES[active] ? PAGES[active].title : 'Nashr') + ' · Nashr';

    // mobile sidebar
    const sb = U.$('#sidebar'), toggle = U.$('#sbToggle');
    if (toggle) {
      toggle.style.display = window.innerWidth <= 960 ? 'inline-flex' : 'none';
      toggle.addEventListener('click', () => sb.classList.toggle('open'));
    }

    if (key === 'new') Dash.newProjectInit(user, nav);
    else if (key === 'projects' && param) Dash.projectInit(user, param, nav);
    else if (PAGES[key] && PAGES[key].init) PAGES[key].init(user, nav);

    // notifications
    const nb = U.$('#notifBtn');
    if (nb) nb.addEventListener('click', async () => {
      const acts = (await DB.store.activity()).slice(0, 12);
      U.modal({
        title: 'الإشعارات',
        body: acts.length ? acts.map(a => '<div class="row" style="gap:10px;padding:8px 0;border-bottom:1px solid var(--line-soft)"><div class="grow"><div class="small">' + U.esc(a.text) + '</div><div class="tiny muted">' + U.ago(a.ts) + '</div></div></div>').join('') : '<div class="empty small">مفيش إشعارات.</div>',
        actions: [{ label: 'قفل', value: true }]
      });
    });
  }

  /* ---------------- router ---------------- */
  async function route() {
    const hash = location.hash.replace(/^#/, '') || '/';
    const parts = hash.split('/').filter(Boolean);
    setTheme(document.documentElement.getAttribute('data-theme') || 'dark');

    if (!parts.length) { document.title = 'Nashr — انشر موقعك في ثواني'; Landing.mount(root); return; }
    if (parts[0] === 'login') return viewLogin();
    if (parts[0] === 'signup') return viewSignup();
    if (parts[0] === 'verify') return viewVerify();
    if (parts[0] === 'forgot') return viewForgot();
    if (parts[0] === 'app') return viewApp(parts[1] || 'overview', parts[2]);
    document.title = 'Nashr';
    Landing.mount(root);
  }

  /* ---------------- global handlers ---------------- */
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-theme-toggle]');
    if (t) {
      const cur = document.documentElement.getAttribute('data-theme');
      setTheme(cur === 'dark' ? 'light' : 'dark');
      return;
    }
    const c = e.target.closest('[data-copy]');
    if (c) { U.copy(c.dataset.copy); }
  });

  window.addEventListener('hashchange', () => { route(); window.scrollTo(0, 0); });

  /* service worker powers local previews (/pv/<projectId>/…) */
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {});
  }

  loadSettings().then(route);
})();
