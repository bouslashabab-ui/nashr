/* Nashr — landing page */
(function () {
  const L = {};

  const NAV = `
  <header class="nav">
    <div class="container nav-in">
      <a class="brand" href="#/"><span class="logo">ن</span> Nashr</a>
      <nav class="nav-links">
        <a href="#features">المميزات</a>
        <a href="#how">إزاي بيشتغل</a>
        <a href="#pricing">الأسعار</a>
        <a href="#faq">أسئلة</a>
      </nav>
      <div class="row">
        <button class="btn ghost sm" data-theme-toggle title="الوضع">${U.icon('moon')}</button>
        <a class="btn sm ghost" href="#/login">دخول</a>
        <a class="btn sm primary" href="#/signup">ابدأ مجاناً</a>
      </div>
    </div>
  </header>`;

  const FEATURES = [
    ['rocket', 'نشر في ثواني', 'ارفع ZIP أو مجلد الموقع، اضغط Deploy، وموقعك يبقى لايف على طول. مفيش إعدادات ولا سيرفرات.'],
    ['globe', 'رابط مباشر لكل مشروع', 'كل موقع بياخد رابطه الخاص اللي يشتغل من أي مكان في العالم، وتقدر تغيّر الاسم في أي وقت.'],
    ['refresh', 'كل نشر محفوظ', 'سجل كامل بكل عملية نشر: الوقت، المدة، الحجم، والأخطاء. ترجع لأي نسخة قديمة بضغطة.'],
    ['shield', 'HTTPS تلقائي', 'الروابط بتشتغل على HTTPS من أول لحظة، والدومينات الخاصة بتاخد شهادة SSL تلقائية.'],
    ['chart', 'تحليلات ومتابعة', 'تعرف مين فتح موقعك، آخر النشرات، وحالة كل موقع من لوحة واحدة.'],
    ['code', 'بيستوعب مشاريعك', 'HTML/CSS/JS، React، Vite، Next.js — بيكتشف نوع المشروع لوحده ويجهّز البناء.'],
    ['db', 'تخزين منظم', 'تشوف كل مشروع بياخد قد إيه من المساحة، وتحذف اللي مش محتاجه بضغطة.'],
    ['clock', 'حالة النشر لحظة بلحظة', 'Queued → Uploading → Building → Deploying → Success، وكل خطوة بتسجل في اللوج.'],
    ['life', 'دعم', 'أسئلة شائعة جاهزة، ولو احتجت حاجة بتكلمنا من نفس اللوحة.']
  ];

  const FAQ = [
    ['إيه أكتر حجم مسموح للمشروع؟', 'في الخطة المجانية 25 ميجا للمشروع، و1200 ملف. لو محتاج أكتر، خطة Pro هتكون متاحة قريب.'],
    ['الموقع بياخد وقت قد إيه لحد ما يشتغل؟', 'المواقع الثابتة بتشتغل في أقل من دقيقة بعد الرفع. المشاريع اللي محتاجة build بتاخد دقيقة إلى دقيقتين على GitHub Actions.'],
    ['أقدر أرفع مشروع React أو Next.js؟', 'أيوه. النظام بيكتشف package.json وأمر البناء لوحده. لو المشروع محتاج build بيتبني في بيئة معزولة (GitHub Actions) وبعدها بيتنشر. أو ارفع مجلد dist الجاهز وده أسرع.'],
    ['أقدر أوصل دومين خاص؟', 'أيوه، من صفحة Domains بتضيف الدومين، بنطلعلك سجلات DNS المطلوبة، والتحقق بيتم فعلياً عن طريق استعلام DNS. شهادة SSL بتتصدر تلقائي من GitHub Pages بعد التحقق.'],
    ['البيانات بتتخزن فين؟', 'ملفات مشاريعك بتتخزن عندك في المتصفح (IndexedDB) وبتتنشر على حساب GitHub بتاعك. مفيش سيرفر تاني بيشوف ملفاتك.'],
    ['الخدمة مجانية فعلاً؟', 'أيوه، الخطة المجانية بدون أي دفع أو كارت. بتستخدم استضافة GitHub Pages المجانية.'],
    ['أقدر أحذف حسابي وكل بياناتي؟', 'من Settings → Danger Zone. الحذف بيمسح كل المشاريع والنشرات من المتصفح. الملفات المنشورة على GitHub بتحذفها من المستودع.']
  ];

  L.render = function () {
    const feats = FEATURES.map(([ic, t, d], i) => `
      <div class="card reveal" style="transition-delay:${(i % 3) * 60}ms">
        <div class="ico">${U.icon(ic)}</div>
        <h3>${t}</h3><p>${d}</p>
      </div>`).join('');

    const faq = FAQ.map(([q, a]) => `
      <div class="qa">
        <button>${q}<span class="chev">▾</span></button>
        <div class="a">${a}</div>
      </div>`).join('');

    return `
    ${NAV}
    <section class="hero">
      <div class="container hero-grid">
        <div>
          <span class="eyebrow"><b>جديد</b> · نشر ثابت مجاني بالكامل · بدون كارت</span>
          <h1 class="display">ارفع موقعك.<br><span class="grad">خليه لايف في ثواني.</span></h1>
          <p class="lede">Nashr منصة استضافة بسيطة زي Vercel وNetlify: ارفع ملفات موقعك أو مشروعك، والنظام يتولى الباقي — بناء، نشر، رابط مباشر، وسجل نسخ ترجع له في أي وقت.</p>
          <div class="hero-cta">
            <a class="btn primary" href="#/signup">Start Building</a>
            <a class="btn" href="#/signup">Deploy Your Website ${U.icon('upload')}</a>
          </div>
          <div class="row small muted" style="margin-top:22px;gap:18px">
            <span>✓ مجاني للأبد للخطة الأساسية</span><span>✓ HTTPS تلقائي</span><span>✓ بدون كارت بنكي</span>
          </div>
        </div>
        <div class="term reveal in">
          <div class="term-bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span>
            <span class="tiny muted mono" style="margin-inline-start:8px">nashr · deploy</span></div>
          <div class="term-body" id="term"></div>
        </div>
      </div>
    </section>

    <section class="section" id="features">
      <div class="container">
        <h2>كل اللي محتاجه لنشر موقع</h2>
        <p class="sub">من أول رفع الملفات لحد الرابط اللايف — أدوات بسيطة وشغالة فعلاً، مش مجرد واجهة.</p>
        <div class="cards">${feats}</div>
      </div>
    </section>

    <section class="section" id="how">
      <div class="container">
        <h2>إزاي بيشتغل</h2>
        <p class="sub">تلات خطوات بس، من غير أي إعداد معقد.</p>
        <div class="steps">
          <div class="step reveal"><div class="n">01</div><h3>اعمل حساب</h3><p class="muted small">إيميل وكلمة سر. حسابك وبياناتك بتتخزن على جهازك، مش على سيرفر.</p></div>
          <div class="step reveal"><div class="n">02</div><h3>ارفع المشروع</h3><p class="muted small">ZIP أو مجلد أو ملفات. النظام يفك الضغط، يكتشف نوع المشروع، ويتأكد من الملفات.</p></div>
          <div class="step reveal"><div class="n">03</div><h3>Deploy</h3><p class="muted small">اضغط Deploy واستلم رابطك. تابع الحالة واللوج، وارجع لأي نسخة قديمة وقت ما تحب.</p></div>
        </div>
      </div>
    </section>

    <section class="section" id="pricing">
      <div class="container">
        <h2>خطط واضحة</h2>
        <p class="sub">ابدأ مجاناً. الدفع مش مطلوب في أي خطة دلوقتي.</p>
        <div class="pricing">
          <div class="plan">
            <div class="row between"><b>Free</b><span class="chip">الحالية</span></div>
            <div class="price">0 <span>ج.م / شهر</span></div>
            <p class="small muted">للمشاريع الشخصية والتجربة.</p>
            <ul><li>مواقع غير محدودة</li><li>25 ميجا لكل مشروع</li><li>رابط مباشر لكل موقع</li><li>HTTPS تلقائي</li><li>سجل نشر ونسخ سابقة</li></ul>
            <a class="btn block" href="#/signup">ابدأ مجاناً</a>
          </div>
          <div class="plan hot">
            <div class="row between"><b>Pro</b><span class="chip warn">قريباً</span></div>
            <div class="price">— <span>لسه بنجهزه</span></div>
            <p class="small muted">لمواقع أكبر ودومينات مخصصة بسهولة.</p>
            <ul><li>كل حاجة في Free</li><li>مساحة أكبر لكل مشروع</li><li>تحليلات مفصلة</li><li>دومينات متعددة</li><li>دعم أسرع</li></ul>
            <button class="btn block" disabled>قريباً</button>
          </div>
          <div class="plan">
            <div class="row between"><b>Team</b><span class="chip">قريباً</span></div>
            <div class="price">— <span>لسه بنجهزه</span></div>
            <p class="small muted">لفريق أو وكالة بتدير مواقع كتير.</p>
            <ul><li>كل حاجة في Pro</li><li>أعضاء وصلاحيات</li><li>سجلات تدقيق</li><li>مراجعة قبل النشر</li><li>دعم مخصص</li></ul>
            <button class="btn block" disabled>قريباً</button>
          </div>
        </div>
      </div>
    </section>

    <section class="section" id="faq">
      <div class="container">
        <h2>أسئلة شائعة</h2>
        <p class="sub">لو لقيت سؤالك مش موجود، ابعتلنا من صفحة Support جوه اللوحة.</p>
        <div class="faq">${faq}</div>
      </div>
    </section>

    <footer class="site">
      <div class="container">
        <div class="foot-grid">
          <div>
            <div class="brand" style="margin-bottom:10px"><span class="logo">ن</span> Nashr</div>
            <p class="small" style="max-width:280px">منصة نشر ومواقع بسيطة. ارفع، انشر، وشارك الرابط.</p>
          </div>
          <div><h4>المنتج</h4><a href="#features">المميزات</a><a href="#pricing">الأسعار</a><a href="#faq">الأسئلة</a></div>
          <div><h4>المنصة</h4><a href="#/login">تسجيل الدخول</a><a href="#/signup">إنشاء حساب</a><a href="#/app/overview">اللوحة</a></div>
          <div><h4>قانوني</h4><a href="#faq">الخصوصية</a><a href="#faq">الشروط</a><a href="#faq">الاستخدام العادل</a></div>
        </div>
        <div class="row between small" style="border-top:1px solid var(--line-soft);padding-top:18px">
          <span>© ${new Date().getFullYear()} Nashr. كل الحقوق محفوظة.</span>
          <span class="muted">Built for Ahmed Samy</span>
        </div>
      </div>
    </footer>`;
  };

  L.mount = function (root) {
    root.innerHTML = L.render();
    U.reveal();

    // FAQ accordion
    U.$$('.qa button', root).forEach(b => b.addEventListener('click', () => {
      const qa = b.parentElement;
      const open = qa.classList.contains('open');
      U.$$('.qa', root).forEach(x => x.classList.remove('open'));
      if (!open) qa.classList.add('open');
    }));

    // terminal typing
    const term = U.$('#term', root);
    const lines = [
      ['$ ', 'nashr deploy ./my-site', 'c-dim'],
      ['', '◇ Reading project… 42 files, 3.1 MB', ''],
      ['', '◇ index.html found ✓', ''],
      ['', '◇ Uploading files', ''],
      ['', '◇ Publishing to edge', ''],
      ['', '✔ Success!  https://nashr.dev/s/my-site', 'c-ok'],
      ['$ ', 'nashr open', 'c-dim']
    ];
    let li = 0;
    const typeLine = () => {
      if (!term) return;
      if (li >= lines.length) {
        setTimeout(() => { term.innerHTML = ''; li = 0; typeLine(); }, 3200);
        return;
      }
      const [pre, text, cls] = lines[li];
      const el = document.createElement('div');
      if (cls) el.className = cls;
      if (pre) el.innerHTML = '<span class="c-cy">' + pre + '</span>';
      term.appendChild(el);
      let i = 0;
      const span = document.createElement('span');
      el.appendChild(span);
      const caret = document.createElement('span');
      caret.className = 'caret';
      el.appendChild(caret);
      const tick = setInterval(() => {
        span.textContent = text.slice(0, ++i);
        if (i >= text.length) {
          clearInterval(tick); caret.remove(); li++; setTimeout(typeLine, 260);
        }
      }, 18);
    };
    setTimeout(typeLine, 400);
  };

  window.Landing = L;
})();
