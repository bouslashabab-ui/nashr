/* Nashr — dashboard */
(function () {
  const Dsh = {};
  const esc = U.esc;

  const RESERVED = ['api', 'app', 'admin', 'www', 'mail', 'dashboard', 'static', 'assets', 's', 'pv', 'src', 'login', 'signup', 'support', 'docs', 'blog', 'status'];

  /* ---------------- helpers ---------------- */
  async function myProjects(user) {
    const all = await DB.store.projects();
    return all.filter(p => p.ownerId === user.id).sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  }
  async function myDeployments(user) {
    const projs = await myProjects(user);
    const ids = new Set(projs.map(p => p.id));
    const all = await DB.store.deployments();
    return all.filter(d => ids.has(d.projectId)).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }
  async function myDomains(user) {
    const projs = await myProjects(user);
    const ids = new Set(projs.map(p => p.id));
    return (await DB.store.domains()).filter(d => ids.has(d.projectId) || d.ownerId === user.id);
  }

  const STATUS_CHIP = {
    success: '<span class="chip ok">Success</span>',
    failed: '<span class="chip err">Failed</span>',
    queued: '<span class="chip run"><i class="pulse"></i>Queued</span>',
    uploading: '<span class="chip run"><i class="pulse"></i>Uploading</span>',
    building: '<span class="chip run"><i class="pulse"></i>Building</span>',
    deploying: '<span class="chip run"><i class="pulse"></i>Deploying</span>'
  };
  const PROJ_CHIP = {
    live: '<span class="chip ok">Live</span>',
    stopped: '<span class="chip warn">Stopped</span>',
    draft: '<span class="chip">Draft</span>',
    failed: '<span class="chip err">Failed</span>'
  };

  const NAV_ITEMS = [
    ['overview', 'grid', 'Overview', 'نظرة عامة'],
    ['projects', 'folder', 'My Projects', 'مشاريعي'],
    ['deployments', 'rocket', 'Deployments', 'النشرات'],
    ['domains', 'globe', 'Domains', 'الدومينات'],
    ['analytics', 'chart', 'Analytics', 'التحليلات'],
    ['storage', 'db', 'Storage', 'التخزين'],
    ['billing', 'card', 'Billing', 'الاشتراك'],
    ['settings', 'gear', 'Settings', 'الإعدادات'],
    ['support', 'life', 'Support', 'الدعم']
  ];

  /* ---------------- shell ---------------- */
  Dsh.shell = function (user, active, inner) {
    const items = NAV_ITEMS.map(([key, ic, en, ar]) => `
      <a class="sb-item ${active === key ? 'active' : ''}" href="#/app/${key}">
        <span class="i">${U.icon(ic)}</span><span>${en}</span>
      </a>`).join('');
    const initials = (user.name || user.email || '?').trim().slice(0, 1).toUpperCase();
    return `
    <div class="shell">
      <aside class="sidebar" id="sidebar">
        <a class="sb-brand" href="#/"><span class="logo" style="width:26px;height:26px;border-radius:8px;background:var(--grad);display:grid;place-items:center;color:#08080a;font-weight:900;font-size:14px">ن</span> Nashr</a>
        <a class="btn primary sm block" href="#/app/new" style="margin:4px 4px 12px">${U.icon('plus')} مشروع جديد</a>
        ${items}
        <div class="sb-foot">
          <div class="sb-item" style="font-size:12px;color:var(--fg-mute)">الخطة: Free · 25MB</div>
          <a class="sb-item" href="#/"><span class="i">${U.icon('external')}</span><span>الموقع الرئيسي</span></a>
        </div>
      </aside>
      <div class="main">
        <div class="topbar">
          <button class="btn ghost sm" id="sbToggle" style="display:none">${U.icon('menu')}</button>
          <div class="grow"></div>
          <button class="btn ghost sm" data-theme-toggle title="الوضع">${U.icon('moon')}</button>
          <button class="btn ghost sm" id="notifBtn" title="الإشعارات">${U.icon('bell')}</button>
          <div class="row" style="gap:8px;padding-inline-start:6px">
            <div style="width:30px;height:30px;border-radius:50%;background:var(--grad);display:grid;place-items:center;color:#08080a;font-weight:800;font-size:13px">${esc(initials)}</div>
            <div class="tiny" style="line-height:1.2">
              <div style="font-weight:600">${esc(user.name || 'مستخدم')}</div>
              <div class="muted" style="font-size:11px">${esc(user.email)}</div>
            </div>
          </div>
        </div>
        <div class="content" id="page">${inner}</div>
      </div>
    </div>`;
  };

  /* ---------------- overview ---------------- */
  Dsh.overview = async function (user) {
    const projs = await myProjects(user);
    const deps = await myDeployments(user);
    const acts = (await DB.store.activity()).slice(0, 8);
    const live = projs.filter(p => p.status === 'live').length;
    const stopped = projs.filter(p => p.status !== 'live').length;
    const used = projs.reduce((a, p) => a + (p.size || 0), 0);
    const pct = Math.min(100, Math.round(used / D.MAX_BYTES * 100));

    const recent = deps.slice(0, 6).map(d => `
      <tr>
        <td><a href="#/app/projects/${d.projectId}"><b>${esc(d.projectName || 'مشروع')}</b></a></td>
        <td>${STATUS_CHIP[d.status] || d.status}</td>
        <td class="mono tiny">${d.commit ? esc(d.commit.slice(0, 7)) : '—'}</td>
        <td class="tiny muted">${U.ago(d.createdAt)}</td>
        <td class="tiny mono">${U.dur(d.duration)}</td>
      </tr>`).join('') || `<tr><td colspan="5"><div class="empty small">لسه مفيش نشرات. ابدأ بأول مشروع.</div></td></tr>`;

    const actList = acts.map(a => `
      <div class="row" style="gap:10px;padding:9px 0;border-bottom:1px solid var(--line-soft)">
        <span style="color:${a.kind === 'err' ? 'var(--err)' : a.kind === 'ok' ? 'var(--ok)' : 'var(--fg-mute)'}">${U.icon(a.kind === 'err' ? 'x' : 'check')}</span>
        <div class="grow"><div class="small">${esc(a.text)}</div><div class="tiny muted">${U.ago(a.ts)}</div></div>
      </div>`).join('') || '<div class="empty small">مفيش نشاط لسه.</div>';

    return `
      <div class="page-head">
        <div><h1>أهلاً ${esc((user.name || '').split(' ')[0] || 'بيك')} 👋</h1><p>ده ملخص حسابك على Nashr.</p></div>
        <div class="row"><a class="btn" href="#/app/projects">كل المشاريع</a><a class="btn primary" href="#/app/new">${U.icon('plus')} مشروع جديد</a></div>
      </div>
      <div class="grid-4" style="margin-bottom:14px">
        <div class="stat"><div class="k">مواقع منشورة</div><div class="v">${live}</div><div class="d">شغالة دلوقتي</div></div>
        <div class="stat"><div class="k">مواقع متوقفة</div><div class="v">${stopped}</div><div class="d">محتاجة نشر أو فيها مشكلة</div></div>
        <div class="stat"><div class="k">المساحة المستخدمة</div><div class="v">${U.bytes(used)}</div><div class="d">من ${U.bytes(D.MAX_BYTES)}</div></div>
        <div class="stat"><div class="k">عمليات النشر</div><div class="v">${deps.length}</div><div class="d">آخرها ${deps[0] ? U.ago(deps[0].createdAt) : '—'}</div></div>
      </div>
      <div class="grid-2" style="grid-template-columns:1.5fr 1fr">
        <div class="panel">
          <div class="panel-head"><h3>آخر عمليات النشر</h3><a class="small muted" href="#/app/deployments">الكل →</a></div>
          <table class="t"><thead><tr><th>المشروع</th><th>الحالة</th><th>Commit</th><th>الوقت</th><th>المدة</th></tr></thead><tbody>${recent}</tbody></table>
        </div>
        <div style="display:grid;gap:14px">
          <div class="panel">
            <div class="panel-head"><h3>الخطة الحالية</h3><span class="chip ok">Free</span></div>
            <div class="panel-body">
              <div class="row between small" style="margin-bottom:6px"><span class="muted">التخزين</span><span class="mono">${U.bytes(used)} / ${U.bytes(D.MAX_BYTES)}</span></div>
              <div class="bar"><i style="width:${pct}%"></i></div>
              <div class="tiny muted" style="margin-top:8px">مواقع غير محدودة · 25 ميجا لكل مشروع · HTTPS تلقائي</div>
              <a class="btn block sm" style="margin-top:12px" href="#/app/billing">تفاصيل الخطة</a>
            </div>
          </div>
          <div class="panel">
            <div class="panel-head"><h3>آخر نشاط</h3></div>
            <div class="panel-body" style="padding-top:4px">${actList}</div>
          </div>
        </div>
      </div>`;
  };

  /* ---------------- projects ---------------- */
  Dsh.projects = async function (user) {
    const projs = await myProjects(user);
    const cards = projs.map(p => `
      <div class="proj">
        <div class="thumb">${p.framework ? '<span class="mono tiny" style="color:#a48bff">' + esc(p.framework) + '</span>' : U.icon('globe')}</div>
        <div class="row between"><h3>${esc(p.name)}</h3>${PROJ_CHIP[p.status] || ''}</div>
        <a class="url" href="${esc(p.url || '#')}" target="_blank" rel="noopener">${esc((p.url || '').replace(/^https?:\/\//, ''))}</a>
        <div class="row between tiny muted">
          <span>${U.bytes(p.size)} · ${p.deployCount || 0} نشر</span>
          <span>${U.ago(p.updatedAt)}</span>
        </div>
        <div class="row" style="gap:6px;margin-top:2px">
          <a class="btn sm grow" href="#/app/projects/${p.id}">إدارة</a>
          ${p.url ? `<a class="btn sm" href="${esc(p.url)}" target="_blank" rel="noopener" title="فتح">${U.icon('external')}</a>` : ''}
          ${p.url ? `<button class="btn sm" data-copy="${esc(p.url)}" title="نسخ الرابط">${U.icon('copy')}</button>` : ''}
        </div>
      </div>`).join('');

    return `
      <div class="page-head">
        <div><h1>My Projects</h1><p>${projs.length} مشروع · ${projs.filter(p => p.status === 'live').length} لايف</p></div>
        <a class="btn primary" href="#/app/new">${U.icon('plus')} مشروع جديد</a>
      </div>
      ${projs.length ? `<div class="grid-3">${cards}</div>` : `
        <div class="panel"><div class="empty">
          <div class="big">${U.icon('rocket')}</div>
          <h3 style="margin:6px 0">ابدأ أول موقع ليك</h3>
          <p class="small muted">ارفع ملفات موقعك أو مشروعك، وهننشره برابط يشتغل من أي مكان.</p>
          <a class="btn primary" href="#/app/new" style="margin-top:8px">${U.icon('plus')} مشروع جديد</a>
        </div></div>`}`;
  };

  /* ---------------- new project ---------------- */
  Dsh.newProject = async function (user) {
    return `
      <div class="page-head"><div><h1>مشروع جديد</h1><p>ارفع موقعك وهننشره برابط مباشر.</p></div></div>
      <div class="grid-2" style="grid-template-columns:1.35fr 1fr;align-items:start">
        <div class="panel">
          <div class="panel-head"><h3>1 · بيانات المشروع</h3></div>
          <div class="panel-body">
            <div class="field"><label>اسم المشروع</label>
              <input class="input" id="pName" placeholder="مثال: موقعي الشخصي" autocomplete="off"></div>
            <div class="field"><label>اسم الرابط (Slug)</label>
              <div class="row" style="gap:8px">
                <input class="input mono" id="pSlug" placeholder="my-site" dir="ltr" autocomplete="off" style="text-align:left">
              </div>
              <div class="hint" id="slugHint">هيظهر في الرابط: <span class="mono">…/s/my-site/</span></div>
            </div>
          </div>
          <div class="panel-head"><h3>2 · ملفات الموقع</h3></div>
          <div class="panel-body">
            <div class="drop" id="drop">
              <div class="big">${U.icon('upload')}</div>
              <b>اسحب ملف ZIP هنا</b>
              <div class="small muted" style="margin:6px 0 14px">أو اختار مجلد/ملفات الموقع — حتى 25 ميجا و1200 ملف</div>
              <div class="row" style="justify-content:center">
                <button class="btn sm" id="pickZip">اختار ZIP</button>
                <button class="btn sm ghost" id="pickFolder">اختار مجلد</button>
                <button class="btn sm ghost" id="pickFiles">اختار ملفات</button>
              </div>
              <input type="file" id="fileZip" accept=".zip" class="hide">
              <input type="file" id="fileFolder" webkitdirectory directory multiple class="hide">
              <input type="file" id="fileMany" multiple class="hide">
            </div>
            <div id="analysis" style="margin-top:14px"></div>
            <div id="progressBox" class="hide" style="margin-top:14px"></div>
          </div>
        </div>
        <div class="panel">
          <div class="panel-head"><h3>نشر</h3></div>
          <div class="panel-body">
            <div class="kv" style="grid-template-columns:1fr;gap:12px">
              <div><div class="tiny muted">الوجهة</div><div class="small">GitHub Pages ${window.__settings.github && window.__settings.github.token ? '<span class="chip ok">متوصل</span>' : '<span class="chip warn">مش متوصل</span>'}</div></div>
              <div><div class="tiny muted">الرابط المتوقع</div><div class="small mono" id="expectUrl" dir="ltr" style="text-align:left">—</div></div>
              <div><div class="tiny muted">الخطة</div><div class="small">Free · 25 ميجا · مواقع غير محدودة</div></div>
            </div>
            <div id="deployNote" class="small muted" style="margin-top:14px"></div>
            <button class="btn primary block" id="deployBtn" style="margin-top:14px" disabled>${U.icon('rocket')} Deploy Website</button>
            <a class="btn block sm ghost" href="#/app/settings" style="margin-top:8px">إعداد النشر على GitHub</a>
          </div>
        </div>
      </div>`;
  };

  Dsh.newProjectInit = function (user, nav) {
    let analysis = null;
    const nameEl = U.$('#pName'), slugEl = U.$('#pSlug'), hintEl = U.$('#slugHint');
    const analysisEl = U.$('#analysis'), deployBtn = U.$('#deployBtn'), expectEl = U.$('#expectUrl');
    const drop = U.$('#drop'), progBox = U.$('#progressBox');

    const gh = window.__settings.github || {};
    const base = gh.owner && gh.repo ? 'https://' + gh.owner + '.github.io/' + gh.repo + '/s/' : location.origin + location.pathname + 'pv/';

    function slugOK(slug) {
      if (!slug) return { ok: false, msg: 'اكتب اسم للرابط' };
      if (!/^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/.test(slug)) return { ok: false, msg: 'حروف إنجليزي صغيرة وأرقام وشرطات، من 3 لـ 40 حرف' };
      if (RESERVED.includes(slug)) return { ok: false, msg: 'الاسم ده محجوز للنظام' };
      return { ok: true, msg: 'متاح ✓' };
    }

    async function checkSlug() {
      const slug = slugEl.value.trim().toLowerCase();
      const res = slugOK(slug);
      if (res.ok) {
        const projs = await DB.store.projects();
        if (projs.some(p => p.slug === slug)) { hintEl.innerHTML = '<span style="color:var(--err)">الاسم مستخدم عندك بالفعل</span>'; expectEl.textContent = '—'; return false; }
        hintEl.innerHTML = '<span style="color:var(--ok)">' + res.msg + '</span> · <span class="mono">' + base + slug + '/</span>';
        expectEl.textContent = base + slug + '/';
        return true;
      }
      hintEl.innerHTML = '<span style="color:var(--err)">' + res.msg + '</span>';
      expectEl.textContent = '—';
      return false;
    }

    nameEl.addEventListener('input', () => {
      if (!slugEl.dataset.touched) {
        slugEl.value = U.slugify(nameEl.value) || '';
        checkSlug();
      }
    });
    slugEl.addEventListener('input', () => { slugEl.dataset.touched = '1'; slugEl.value = U.slugify(slugEl.value); checkSlug(); });

    U.$('#pickZip').addEventListener('click', () => U.$('#fileZip').click());
    U.$('#pickFolder').addEventListener('click', () => U.$('#fileFolder').click());
    U.$('#pickFiles').addEventListener('click', () => U.$('#fileMany').click());

    ['dragover', 'dragenter'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('hot'); }));
    ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('hot'); }));
    drop.addEventListener('drop', async (e) => {
      const f = e.dataTransfer.files;
      if (!f || !f.length) return;
      if (f.length === 1 && /\.zip$/i.test(f[0].name)) await handleZip(f[0]);
      else await handleFiles(f);
    });

    U.$('#fileZip').addEventListener('change', (e) => { if (e.target.files[0]) handleZip(e.target.files[0]); });
    U.$('#fileFolder').addEventListener('change', (e) => { if (e.target.files.length) handleFiles(e.target.files); });
    U.$('#fileMany').addEventListener('change', (e) => { if (e.target.files.length) handleFiles(e.target.files); });

    function showProgress(pct, label) {
      progBox.classList.remove('hide');
      progBox.innerHTML = '<div class="row between small" style="margin-bottom:6px"><span>' + label + '</span><span class="mono">' + pct + '%</span></div><div class="progress"><i style="width:' + pct + '%"></i></div>';
    }

    async function handleZip(file) {
      if (!/\.zip$/i.test(file.name)) { U.toast('الملف لازم يكون ZIP'); return; }
      if (!nameEl.value.trim()) { nameEl.value = file.name.replace(/\.zip$/i, ''); nameEl.dispatchEvent(new Event('input')); }
      analysisEl.innerHTML = '';
      showProgress(0, 'بنفك ضغط ' + file.name);
      try {
        analysis = await D.analyzeZip(file, (p) => showProgress(p, 'بنفك الضغط…'));
        progBox.classList.add('hide');
        renderAnalysis();
      } catch (err) {
        progBox.classList.add('hide');
        analysisEl.innerHTML = '<div class="alert err">مش عارفين نقرا الملف: ' + esc(err.message) + '</div>';
      }
    }

    async function handleFiles(list) {
      if (!nameEl.value.trim()) {
        const first = list[0].webkitRelativePath ? list[0].webkitRelativePath.split('/')[0] : 'my-site';
        nameEl.value = first; nameEl.dispatchEvent(new Event('input'));
      }
      analysisEl.innerHTML = '';
      showProgress(0, 'بنقرا الملفات');
      analysis = await D.analyzeFiles(list, (p) => showProgress(p, 'بنقرا الملفات…'));
      progBox.classList.add('hide');
      renderAnalysis();
    }

    function renderAnalysis() {
      const a = analysis;
      const fw = a.framework ? a.framework.name : (a.hasDist ? 'مشروع جاهز (dist)' : 'موقع ثابت');
      const rows = [
        ['الملفات', a.files.length + ' ملف'],
        ['الحجم', U.bytes(a.totalSize)],
        ['النوع', fw],
        ['index.html', a.index ? '✓ ' + a.index : '✗ مش موجود'],
        ['package.json', a.pkg ? '✓ ' + (a.pkg.name || '') : '—'],
        ['Build', a.needsBuild ? (a.buildCmd + ' → ' + a.outDir) : 'مش محتاج']
      ];
      analysisEl.innerHTML = `
        <div class="panel" style="border-color:#2a2a33">
          <div class="panel-head"><h3>3 · مراجعة المشروع</h3><span class="chip ${a.index || a.needsBuild ? 'ok' : 'err'}">${a.index || a.needsBuild ? 'جاهز' : 'ناقص'}</span></div>
          <div class="panel-body">
            <div class="kv">${rows.map(r => '<dt>' + r[0] + '</dt><dd class="mono tiny">' + esc(r[1]) + '</dd>').join('')}</div>
            ${a.warnings.length ? '<div class="alert warn" style="margin-top:12px">' + a.warnings.map(esc).join('<br>') + '</div>' : ''}
            <div class="small muted" style="margin-top:12px">${a.needsBuild
              ? 'المشروع محتاج build. هنرفع المصدر على GitHub Actions اللي يبني الموقع وينشره تلقائياً (دقيقة تقريباً).'
              : 'موقع ثابت — هيتنشر زي ما هو.'}</div>
          </div>
        </div>`;
      deployBtn.disabled = !(a.files.length && (a.index || a.needsBuild));
    }

    deployBtn.addEventListener('click', async () => {
      const name = nameEl.value.trim() || 'موقعي';
      const slug = slugEl.value.trim().toLowerCase();
      if (!(await checkSlug())) { U.toast('اختار اسم رابط صحيح'); return; }
      if (!analysis) { U.toast('ارفع ملفات الموقع الأول'); return; }
      deployBtn.disabled = true;
      const project = {
        id: DB.uid('prj'), ownerId: user.id, name, slug,
        createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        status: 'draft', url: '', size: 0, deployCount: 0, framework: ''
      };
      await DB.store.saveProject(project);

      progBox.classList.remove('hide');
      progBox.innerHTML = `
        <div class="panel"><div class="panel-head"><h3>Deploy</h3><span id="depStatus"></span></div>
        <div class="panel-body">
          <div class="row between small" style="margin-bottom:6px"><span id="depLabel">Queued</span><span class="mono" id="depPct">0%</span></div>
          <div class="progress"><i id="depBar" style="width:0"></i></div>
          <div class="code" id="depLog" style="margin-top:14px;max-height:220px;overflow:auto"></div>
        </div></div>`;
      const bar = U.$('#depBar'), pctEl = U.$('#depPct'), label = U.$('#depLabel'), statusEl = U.$('#depStatus'), logEl = U.$('#depLog');
      const stages = { queued: 8, uploading: 35, building: 62, deploying: 82, success: 100, failed: 100 };
      const seen = new Set();

      const dep = await D.pipeline({
        project, analysis,
        onUpdate: (d) => {
          const pct = stages[d.status] || 0;
          bar.style.width = pct + '%'; pctEl.textContent = pct + '%';
          label.textContent = d.status.charAt(0).toUpperCase() + d.status.slice(1);
          statusEl.innerHTML = STATUS_CHIP[d.status] || '';
          logEl.innerHTML = d.logs.map(l => '<div><span class="c-dim">[' + (l.t / 1000).toFixed(1) + 's]</span> ' + esc(l.text) + '</div>').join('');
          logEl.scrollTop = logEl.scrollHeight;
        }
      });

      if (dep.status === 'success') {
        U.toast('الموقع اتنشر ✓');
        setTimeout(() => nav('#/app/projects/' + project.id), 900);
      } else {
        deployBtn.disabled = false;
      }
    });
  };

  /* ---------------- project detail ---------------- */
  Dsh.project = async function (user, id) {
    const projs = await myProjects(user);
    const p = projs.find(x => x.id === id);
    if (!p) return '<div class="panel"><div class="empty">المشروع مش موجود. <a href="#/app/projects">ارجع للمشاريع</a></div></div>';
    const deps = (await myDeployments(user)).filter(d => d.projectId === id);
    const fileList = await DB.files.list(id);
    const rows = deps.map(d => `
      <tr>
        <td>${STATUS_CHIP[d.status] || d.status}</td>
        <td class="tiny mono">${d.commit ? esc(d.commit.slice(0, 7)) : '—'}</td>
        <td class="tiny">${U.date(d.createdAt)}</td>
        <td class="tiny mono">${U.dur(d.duration)}</td>
        <td class="tiny mono">${U.bytes(d.size)}</td>
        <td class="tiny">${d.error ? '<span style="color:var(--err)">' + esc(d.error.slice(0, 40)) + '</span>' : '—'}</td>
      </tr>`).join('') || '<tr><td colspan="6"><div class="empty small">مفيش نشرات.</div></td></tr>';

    const filesHtml = fileList.slice(0, 40).map(f => `<div class="row between tiny" style="padding:6px 0;border-bottom:1px solid var(--line-soft)"><span class="mono" dir="ltr" style="text-align:left">${esc(f.path)}</span><span class="muted">${U.bytes(f.size)}</span></div>`).join('');

    return `
      <div class="page-head">
        <div>
          <div class="row" style="gap:10px"><h1>${esc(p.name)}</h1>${PROJ_CHIP[p.status] || ''}</div>
          <p class="mono tiny" dir="ltr" style="text-align:left">${esc(p.url || 'لسه ماتنشرش')}</p>
        </div>
        <div class="row">
          ${p.url ? `<a class="btn" href="${esc(p.url)}" target="_blank" rel="noopener">${U.icon('external')} Open Website</a>
          <button class="btn" data-copy="${esc(p.url)}">${U.icon('copy')} Copy Link</button>` : ''}
          <button class="btn danger" id="delProject">${U.icon('trash')}</button>
        </div>
      </div>
      <div class="grid-4" style="margin-bottom:14px">
        <div class="stat"><div class="k">الحالة</div><div class="v" style="font-size:18px">${p.status === 'live' ? 'Live' : p.status}</div><div class="d">${p.status === 'live' ? 'شغال على الإنترنت' : 'محتاج نشر'}</div></div>
        <div class="stat"><div class="k">الحجم</div><div class="v">${U.bytes(p.size)}</div><div class="d">${fileList.length} ملف</div></div>
        <div class="stat"><div class="k">النشرات</div><div class="v">${p.deployCount || 0}</div><div class="d">آخرها ${p.lastDeployAt ? U.ago(p.lastDeployAt) : '—'}</div></div>
        <div class="stat"><div class="k">النوع</div><div class="v" style="font-size:18px">${esc(p.framework || 'Static')}</div><div class="d">اكتشاف تلقائي</div></div>
      </div>
      <div class="grid-2" style="grid-template-columns:1.4fr 1fr;align-items:start">
        <div class="panel">
          <div class="panel-head"><h3>سجل النشر</h3><button class="btn sm" id="redeploy">${U.icon('refresh')} إعادة نشر</button></div>
          <table class="t"><thead><tr><th>الحالة</th><th>Commit</th><th>التاريخ</th><th>المدة</th><th>الحجم</th><th>خطأ</th></tr></thead><tbody>${rows}</tbody></table>
        </div>
        <div style="display:grid;gap:14px">
          <div class="panel">
            <div class="panel-head"><h3>الملفات</h3><span class="tiny muted">${fileList.length}</span></div>
            <div class="panel-body" style="max-height:260px;overflow:auto">${filesHtml || '<div class="empty small">مفيش ملفات محفوظة محلياً.</div>'}</div>
          </div>
          <div class="panel">
            <div class="panel-head"><h3>المعاينة المحلية</h3></div>
            <div class="panel-body">
              <p class="small muted" style="margin-top:0">تقدر تفتح نسخة من الموقع من المتصفح بتاعك بدون إنترنت.</p>
              <a class="btn block sm" href="${location.origin}${location.pathname}pv/${p.id}/" target="_blank" rel="noopener">${U.icon('external')} افتح المعاينة</a>
            </div>
          </div>
        </div>
      </div>`;
  };

  Dsh.projectInit = function (user, id, nav) {
    const del = U.$('#delProject');
    if (del) del.addEventListener('click', async () => {
      const ok = await U.confirm('حذف المشروع', 'هيتحذف المشروع وكل نشراته وملفاته من المتصفح. الملفات المنشورة على GitHub مش هتتحذف.', 'احذف');
      if (!ok) return;
      await DB.store.deleteProject(id);
      U.toast('اتحذف');
      nav('#/app/projects');
    });
    const re = U.$('#redeploy');
    if (re) re.addEventListener('click', async () => {
      const list = await DB.files.list(id);
      if (!list.length) { U.toast('مفيش ملفات محفوظة لإعادة النشر'); return; }
      const projs = await myProjects(user);
      const p = projs.find(x => x.id === id);
      const analysis = {
        files: list.map(f => ({ path: f.path, blob: f.blob, size: f.size })),
        totalSize: list.reduce((a, f) => a + f.size, 0),
        warnings: [], index: list.find(f => /index\.html?$/i.test(f.path)) ? list.find(f => /index\.html?$/i.test(f.path)).path : null,
        pkg: null, framework: null, needsBuild: false, hasDist: false
      };
      U.toast('جاري إعادة النشر…');
      const dep = await D.pipeline({ project: p, analysis, message: 'Redeploy from dashboard' });
      U.toast(dep.status === 'success' ? 'اتنشر ✓' : 'فشل: ' + (dep.error || ''));
      nav('#/app/projects/' + id);
    });
  };

  /* ---------------- deployments ---------------- */
  Dsh.deployments = async function (user) {
    const deps = await myDeployments(user);
    const rows = deps.map(d => `
      <tr>
        <td><a href="#/app/projects/${d.projectId}"><b>${esc(d.projectName || '')}</b></a></td>
        <td>${STATUS_CHIP[d.status] || d.status}</td>
        <td class="tiny mono">${d.commit ? esc(d.commit.slice(0, 7)) : '—'}</td>
        <td class="tiny">${U.date(d.createdAt)}</td>
        <td class="tiny mono">${U.dur(d.duration)}</td>
        <td class="tiny mono">${U.bytes(d.size)}</td>
        <td class="tiny">${d.url ? `<a class="url" href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.url.replace(/^https?:\/\//, ''))}</a>` : '—'}</td>
        <td><button class="btn sm ghost" data-logs="${d.id}">لوج</button></td>
      </tr>`).join('') || '<tr><td colspan="8"><div class="empty">مفيش عمليات نشر لسه.</div></td></tr>';

    return `
      <div class="page-head"><div><h1>Deployments</h1><p>${deps.length} عملية نشر</p></div><a class="btn primary" href="#/app/new">${U.icon('plus')} نشر جديد</a></div>
      <div class="panel"><table class="t">
        <thead><tr><th>المشروع</th><th>الحالة</th><th>Commit</th><th>التاريخ</th><th>المدة</th><th>الحجم</th><th>الرابط</th><th></th></tr></thead>
        <tbody>${rows}</tbody></table></div>`;
  };

  Dsh.deploymentsInit = async function (user) {
    const deps = await myDeployments(user);
    U.$$('[data-logs]').forEach(b => b.addEventListener('click', () => {
      const d = deps.find(x => x.id === b.dataset.logs);
      U.modal({
        title: 'لوج النشر · ' + (d.projectName || ''),
        body: '<div class="code" style="max-height:340px;overflow:auto">' +
          (d.logs || []).map(l => '[' + (l.t / 1000).toFixed(1) + 's] ' + esc(l.text)).join('\n') +
          (d.error ? '\n\nخطأ: ' + esc(d.error) : '') + '</div>',
        actions: [{ label: 'قفل', value: true }]
      });
    }));
  };

  /* ---------------- domains ---------------- */
  Dsh.domains = async function (user) {
    const doms = await myDomains(user);
    const projs = await myProjects(user);
    const gh = window.__settings.github || {};
    const rows = doms.map(d => {
      const p = projs.find(x => x.id === d.projectId);
      return `<tr>
        <td class="mono" dir="ltr" style="text-align:left">${esc(d.domain)}</td>
        <td class="small">${esc(p ? p.name : '—')}</td>
        <td>${d.status === 'active' ? '<span class="chip ok">Active</span>' : '<span class="chip warn">Pending</span>'}</td>
        <td>${d.ssl === 'active' ? '<span class="chip ok">SSL ✓</span>' : '<span class="chip">—</span>'}</td>
        <td class="tiny muted">${d.verifiedAt ? U.ago(d.verifiedAt) : 'لسه'}</td>
        <td><button class="btn sm ghost" data-verify="${d.id}">تحقق</button> <button class="btn sm ghost danger" data-deldom="${d.id}">حذف</button></td>
      </tr>`;
    }).join('') || '<tr><td colspan="6"><div class="empty small">مفيش دومينات مضافة.</div></td></tr>';

    return `
      <div class="page-head"><div><h1>Domains</h1><p>اربط دومينك بموقعك.</p></div>
        <button class="btn primary" id="addDomain">${U.icon('plus')} إضافة دومين</button></div>
      <div class="alert info" style="margin-bottom:14px">
        ${U.icon('shield')} <div>الدومين بيشتغل بعد ما تحط سجلات DNS وتتحقق. شهادة HTTPS بتتصدر تلقائياً من GitHub Pages بعد ما الدومين يبقى صح. لو الدومين متسجل عند Namecheap أو GoDaddy أو Cloudflare، التعديل بيتم من لوحة المزود.</div>
      </div>
      <div class="panel"><table class="t">
        <thead><tr><th>الدومين</th><th>المشروع</th><th>الحالة</th><th>SSL</th><th>آخر تحقق</th><th></th></tr></thead>
        <tbody>${rows}</tbody></table></div>
      <div class="panel" style="margin-top:14px">
        <div class="panel-head"><h3>سجلات DNS المطلوبة</h3></div>
        <div class="panel-body">
          <div class="code">Type    Name                Value
CNAME   www                 ${esc(gh.owner || 'USER')}.github.io
A       @                   185.199.108.153
A       @                   185.199.109.153
A       @                   185.199.110.153
A       @                   185.199.111.153</div>
          <p class="tiny muted" style="margin-bottom:0">السجلات دي بتخلي الدومين يوجه على GitHub Pages. بعد إضافتها، اضغط "تحقق" وهنستعلم DNS فعلياً.</p>
        </div>
      </div>`;
  };

  Dsh.domainsInit = async function (user, nav) {
    const projs = await myProjects(user);
    U.$('#addDomain').addEventListener('click', async () => {
      if (!projs.length) { U.toast('اعمل مشروع الأول'); return; }
      const res = await U.modal({
        title: 'إضافة دومين',
        body: `
          <div class="field"><label>الدومين</label><input class="input mono" id="domName" dir="ltr" placeholder="example.com" style="text-align:left"></div>
          <div class="field"><label>المشروع</label><select class="input" id="domProj">${projs.map(p => '<option value="' + p.id + '">' + esc(p.name) + '</option>').join('')}</select></div>
          <div class="alert info">بعد الإضافة هنطلعلك سجلات DNS اللي تحطها عند مزود الدومين.</div>`,
        actions: [{ label: 'إلغاء', value: null }, {
          label: 'إضافة', cls: 'primary', onClick: (m) => {
            const name = U.$('#domName', m).value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
            if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(name)) { U.toast('اكتب دومين صحيح'); return false; }
            return name;
          }
        }]
      });
      if (!res) return;
      const projId = U.$('#domProj') ? U.$('#domProj').value : projs[0].id;
      await DB.store.saveDomain({
        id: DB.uid('dom'), ownerId: user.id, domain: res, projectId: projId,
        status: 'pending', ssl: 'pending', createdAt: new Date().toISOString()
      });
      await DB.store.log('اتضاف الدومين ' + res, 'ok');
      U.toast('اتضاف — حط سجلات DNS وبعدها اضغط تحقق');
      nav('#/app/domains');
    });

    U.$$('[data-verify]').forEach(b => b.addEventListener('click', async () => {
      const all = await DB.store.domains();
      const d = all.find(x => x.id === b.dataset.verify);
      b.textContent = '…';
      try {
        const answers = await GH.dnsLookup(d.domain, 'A');
        const cname = await GH.dnsLookup('www.' + d.domain, 'CNAME').catch(() => []);
        const ok = answers.length > 0 || cname.length > 0;
        d.status = ok ? 'active' : 'pending';
        d.ssl = ok ? 'active' : 'pending';
        d.verifiedAt = new Date().toISOString();
        d.dns = { a: answers.map(x => x.data), cname: cname.map(x => x.data) };
        await DB.store.saveDomain(d);
        U.toast(ok ? 'الدومين متحقق ✓' : 'لسه مفيش سجلات DNS — استنى شوية وجرب تاني', ok ? 'ok' : 'warn');
      } catch (e) {
        U.toast('فشل التحقق: ' + e.message);
      }
      nav('#/app/domains');
    }));

    U.$$('[data-deldom]').forEach(b => b.addEventListener('click', async () => {
      const all = (await DB.store.domains()).filter(x => x.id !== b.dataset.deldom);
      await DB.kv.set('domains', all);
      nav('#/app/domains');
    }));
  };

  /* ---------------- analytics ---------------- */
  Dsh.analytics = async function (user) {
    const projs = await myProjects(user);
    const deps = await myDeployments(user);
    const views = await DB.kv.get('views', {});
    const totalViews = Object.values(views).reduce((a, b) => a + b, 0);
    const rows = projs.map(p => `
      <tr><td><b>${esc(p.name)}</b></td><td class="mono tiny">${esc(p.slug)}</td>
      <td class="mono">${views[p.id] || 0}</td>
      <td class="tiny">${p.lastDeployAt ? U.ago(p.lastDeployAt) : '—'}</td>
      <td>${PROJ_CHIP[p.status] || ''}</td></tr>`).join('') || '<tr><td colspan="5"><div class="empty small">مفيش بيانات.</div></td></tr>';

    return `
      <div class="page-head"><div><h1>Analytics</h1><p>متابعة بسيطة لمواقعك.</p></div></div>
      <div class="grid-3" style="margin-bottom:14px">
        <div class="stat"><div class="k">فتحات المعاينة</div><div class="v">${totalViews}</div><div class="d">من اللوحة دي</div></div>
        <div class="stat"><div class="k">مواقع لايف</div><div class="v">${projs.filter(p => p.status === 'live').length}</div><div class="d">من ${projs.length}</div></div>
        <div class="stat"><div class="k">إجمالي النشرات</div><div class="v">${deps.length}</div><div class="d">${deps.filter(d => d.status === 'success').length} ناجحة</div></div>
      </div>
      <div class="alert info" style="margin-bottom:14px">${U.icon('chart')}<div>الأرقام دي محلية (من المتصفح). تحليلات الزوار الحقيقية (زيارات، مصادر، دول) محتاجة سيرفر تتبع ودي في خطة Pro.</div></div>
      <div class="panel"><table class="t"><thead><tr><th>المشروع</th><th>Slug</th><th>فتحات</th><th>آخر نشر</th><th>الحالة</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  };

  /* ---------------- storage ---------------- */
  Dsh.storage = async function (user) {
    const projs = await myProjects(user);
    const used = projs.reduce((a, p) => a + (p.size || 0), 0);
    const pct = Math.min(100, Math.round(used / D.MAX_BYTES * 100));
    const rows = projs.sort((a, b) => (b.size || 0) - (a.size || 0)).map(p => {
      const pp = Math.min(100, Math.round((p.size || 0) / D.MAX_BYTES * 100));
      return `<tr><td><b>${esc(p.name)}</b></td><td class="mono tiny">${U.bytes(p.size)}</td>
        <td style="width:40%"><div class="bar"><i style="width:${pp}%"></i></div></td>
        <td class="tiny muted">${pp}%</td></tr>`;
    }).join('') || '<tr><td colspan="4"><div class="empty small">مفيش مشاريع.</div></td></tr>';

    return `
      <div class="page-head"><div><h1>Storage</h1><p>${U.bytes(used)} مستخدمة من ${U.bytes(D.MAX_BYTES)} لكل مشروع</p></div></div>
      <div class="panel" style="margin-bottom:14px"><div class="panel-body">
        <div class="row between small"><span>إجمالي المساحة</span><span class="mono">${U.bytes(used)}</span></div>
        <div class="bar" style="margin-top:8px;height:10px"><i style="width:${pct}%"></i></div>
      </div></div>
      <div class="panel"><table class="t"><thead><tr><th>المشروع</th><th>الحجم</th><th>الاستخدام</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`;
  };

  /* ---------------- billing ---------------- */
  Dsh.billing = async function (user) {
    const projs = await myProjects(user);
    return `
      <div class="page-head"><div><h1>Billing</h1><p>خطتك وحدودها.</p></div></div>
      <div class="grid-2" style="align-items:start">
        <div class="panel"><div class="panel-head"><h3>الخطة الحالية</h3><span class="chip ok">Free</span></div>
          <div class="panel-body">
            <div class="kv">
              <dt>السعر</dt><dd>0 ج.م / شهر</dd>
              <dt>المواقع</dt><dd>غير محدودة (${projs.length} مستخدمة)</dd>
              <dt>لكل مشروع</dt><dd>${U.bytes(D.MAX_BYTES)}</dd>
              <dt>HTTPS</dt><dd>تلقائي ✓</dd>
              <dt>الدفع</dt><dd>مش مطلوب — مفيش كارت محفوظ</dd>
            </div>
          </div></div>
        <div class="panel"><div class="panel-head"><h3>ترقية</h3><span class="chip warn">قريباً</span></div>
          <div class="panel-body">
            <p class="small muted" style="margin-top:0">خطة Pro هتضيف مساحة أكبر، تحليلات زوار حقيقية، ودومينات متعددة. مش هتتفعل غير بموافقتك، ومفيش أي دفع تلقائي.</p>
            <button class="btn block" disabled>Pro — قريباً</button>
          </div></div>
      </div>`;
  };

  /* ---------------- settings ---------------- */
  Dsh.settings = async function (user) {
    const gh = (window.__settings.github || {});
    const connected = !!gh.token;
    return `
      <div class="page-head"><div><h1>Settings</h1><p>بياناتك واتصال النشر.</p></div></div>
      <div class="grid-2" style="align-items:start">
        <div class="panel">
          <div class="panel-head"><h3>الحساب</h3></div>
          <div class="panel-body">
            <div class="field"><label>الاسم</label><input class="input" id="setName" value="${esc(user.name || '')}"></div>
            <div class="field"><label>الإيميل</label><input class="input" id="setEmail" value="${esc(user.email)}" dir="ltr" style="text-align:left"></div>
            <button class="btn primary sm" id="saveProfile">حفظ</button>
          </div>
          <div class="panel-head"><h3>تغيير كلمة السر</h3></div>
          <div class="panel-body">
            <div class="field"><label>كلمة السر الحالية</label><input class="input" type="password" id="curPass"></div>
            <div class="field"><label>كلمة السر الجديدة</label><input class="input" type="password" id="newPass"></div>
            <button class="btn sm" id="savePass">تغيير</button>
          </div>
        </div>
        <div style="display:grid;gap:14px">
          <div class="panel">
            <div class="panel-head"><h3>اتصال GitHub (النشر)</h3>${connected ? '<span class="chip ok">متوصل</span>' : '<span class="chip warn">مش متوصل</span>'}</div>
            <div class="panel-body">
              <p class="small muted" style="margin-top:0">النشر بيتم على حسابك على GitHub Pages. التوكن بيتخزن في المتصفح بس ومش بيتبعت لأي سيرفر غير GitHub.</p>
              <div class="field"><label>Owner</label><input class="input mono" id="ghOwner" dir="ltr" style="text-align:left" value="${esc(gh.owner || '')}" placeholder="username"></div>
              <div class="field"><label>Repository</label><input class="input mono" id="ghRepo" dir="ltr" style="text-align:left" value="${esc(gh.repo || '')}" placeholder="my-sites"></div>
              <div class="field"><label>Branch</label><input class="input mono" id="ghBranch" dir="ltr" style="text-align:left" value="${esc(gh.branch || 'main')}"></div>
              <div class="field"><label>Personal access token</label><input class="input mono" id="ghToken" type="password" dir="ltr" style="text-align:left" placeholder="github_pat_… أو ghp_…" value="${esc(gh.token || '')}"></div>
              <div class="row"><button class="btn primary sm" id="saveGh">حفظ واتصال</button><button class="btn sm ghost" id="testGh">اختبار الاتصال</button></div>
              <div id="ghResult" style="margin-top:10px"></div>
              <div class="tiny muted" style="margin-top:10px">محتاج توكن fine-grained بصلاحية Contents: Read & write على المستودع ده بس.</div>
            </div>
          </div>
          <div class="panel">
            <div class="panel-head"><h3>Danger Zone</h3></div>
            <div class="panel-body">
              <div class="row between"><div><div class="small"><b>حذف الحساب</b></div><div class="tiny muted">بيمسح حسابك وكل مشاريعك من المتصفح.</div></div>
                <button class="btn danger sm" id="delAccount">حذف</button></div>
            </div>
          </div>
        </div>
      </div>`;
  };

  Dsh.settingsInit = function (user, nav) {
    U.$('#saveProfile').addEventListener('click', async () => {
      user.name = U.$('#setName').value.trim();
      user.email = U.$('#setEmail').value.trim();
      await DB.store.saveUser(user);
      U.toast('اتحفظ ✓'); nav('#/app/settings');
    });

    U.$('#savePass').addEventListener('click', async () => {
      const cur = U.$('#curPass').value, nw = U.$('#newPass').value;
      if (nw.length < 8) { U.toast('كلمة السر الجديدة قصيرة (8 حروف على الأقل)'); return; }
      const h = await DB.hashPassword(cur, user.salt);
      if (h.hash !== user.hash) { U.toast('كلمة السر الحالية غلط'); return; }
      const nh = await DB.hashPassword(nw);
      user.hash = nh.hash; user.salt = nh.salt;
      await DB.store.saveUser(user);
      U.toast('كلمة السر اتغيرت ✓');
    });

    U.$('#saveGh').addEventListener('click', async () => {
      const s = window.__settings;
      s.github = {
        owner: U.$('#ghOwner').value.trim(),
        repo: U.$('#ghRepo').value.trim() || 'nashr-sites',
        branch: U.$('#ghBranch').value.trim() || 'main',
        token: U.$('#ghToken').value.trim()
      };
      await DB.store.saveSettings(s);
      U.toast('اتحفظ ✓');
      const r = U.$('#ghResult');
      if (!s.github.token) { r.innerHTML = '<div class="alert warn">مفيش توكن — النشر هيبقى معاينة محلية بس.</div>'; return; }
      r.innerHTML = '<div class="alert info">بنجرب الاتصال…</div>';
      try {
        const v = await GH.verify();
        r.innerHTML = '<div class="alert ok">متصل بـ <b>' + esc(v.repo.full_name) + '</b> · صلاحية نشر: ' + (v.canPush ? '✓' : '✗') + '<br>الرابط: <span class="mono">' + esc(v.url) + '</span></div>';
      } catch (e) {
        r.innerHTML = '<div class="alert err">فشل الاتصال: ' + esc(e.message) + '</div>';
      }
      const chip = document.querySelector('.panel-head .chip');
      if (chip && s.github.token) { chip.className = 'chip ok'; chip.textContent = 'متوصل'; }
    });

    U.$('#testGh').addEventListener('click', async () => {
      const r = U.$('#ghResult');
      r.innerHTML = '<div class="alert info">بنجرب…</div>';
      try {
        const v = await GH.verify();
        r.innerHTML = '<div class="alert ok">تمام: ' + esc(v.repo.full_name) + ' · push: ' + (v.canPush ? '✓' : '✗') + '</div>';
      } catch (e) {
        r.innerHTML = '<div class="alert err">' + esc(e.message) + '</div>';
      }
    });

    U.$('#delAccount').addEventListener('click', async () => {
      const ok = await U.confirm('حذف الحساب', 'كل مشاريعك ونشراتك هتتمسح من المتصفح. الخطوة دي مالهاش رجوع.', 'احذف الحساب');
      if (!ok) return;
      const users = (await DB.store.users()).filter(u => u.id !== user.id);
      await DB.kv.set('users', users);
      const projs = (await DB.store.projects()).filter(p => p.ownerId !== user.id);
      await DB.kv.set('projects', projs);
      DB.session.clear();
      U.toast('اتحذف');
      nav('#/');
    });
  };

  /* ---------------- support ---------------- */
  Dsh.support = async function () {
    return `
      <div class="page-head"><div><h1>Support</h1><p>محتاج مساعدة؟</p></div></div>
      <div class="grid-2" style="align-items:start">
        <div class="panel"><div class="panel-head"><h3>أسئلة سريعة</h3></div><div class="panel-body">
          <div class="qa open"><button>الموقع مش بيفتح بعد النشر<svg class="chev" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"><path d="M6 9l6 6 6-6"/></svg></button>
            <div class="a">اتأكد إن فيه index.html في جذر المشروع. لو المشروع محتاج build، GitHub Actions بياخد دقيقة أو دقيقتين — تقدر تتابع من صفحة النشرات على GitHub.</div></div>
          <div class="qa"><button>الملفات الكبيرة<svg class="chev" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"><path d="M6 9l6 6 6-6"/></svg></button>
            <div class="a">الحد المجاني 25 ميجا للمشروع. قلل الصور أو استخدم صيغ أصغر (webp) قبل الرفع.</div></div>
          <div class="qa"><button>الدومين مش بيتحقق<svg class="chev" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"><path d="M6 9l6 6 6-6"/></svg></button>
            <div class="a">سجلات DNS بتاخد من دقايق لساعات لحد ما تنتشر. اتأكد إن CNAME على www و A records على الجذر.</div></div>
        </div></div>
        <div class="panel"><div class="panel-head"><h3>تواصل</h3></div><div class="panel-body">
          <p class="small muted" style="margin-top:0">ابعت وصف المشكلة واسم المشروع، وهنرجعلك.</p>
          <div class="field"><label>الموضوع</label><input class="input" id="supSubj" placeholder="مشكلة في النشر"></div>
          <div class="field"><label>التفاصيل</label><textarea class="input" id="supBody" rows="5" placeholder="اكتب التفاصيل…"></textarea></div>
          <button class="btn primary sm" id="supSend">إرسال</button>
          <div id="supRes" style="margin-top:10px"></div>
        </div></div>
      </div>`;
  };

  Dsh.supportInit = function () {
    U.$$('.qa button').forEach(b => b.addEventListener('click', () => b.parentElement.classList.toggle('open')));
    const send = U.$('#supSend');
    if (send) send.addEventListener('click', async () => {
      const s = U.$('#supSubj').value.trim(), b = U.$('#supBody').value.trim();
      if (!s || !b) { U.toast('اكتب الموضوع والتفاصيل'); return; }
      const msgs = await DB.kv.get('support', []);
      msgs.push({ ts: new Date().toISOString(), subject: s, body: b });
      await DB.kv.set('support', msgs);
      U.$('#supRes').innerHTML = '<div class="alert ok">وصلتنا رسالتك ✓ (اتحفظت محلياً — ربط الإرسال الفعلي هيتضاف مع الباك إند)</div>';
      U.$('#supSubj').value = ''; U.$('#supBody').value = '';
    });
  };

  window.Dash = Dsh;
})();
