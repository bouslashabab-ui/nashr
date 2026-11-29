/* Nashr — upload analysis + deploy pipeline */
(function () {
  const D = {};
  const MAX_BYTES = 25 * 1024 * 1024;      // free plan: 25 MB per project
  const MAX_FILES = 1200;
  const BLOCKED = /\.(exe|dll|so|dylib|bat|cmd|msi|apk|jar|sh|ps1|php|cgi|pl)$/i;
  const JUNK = /(^|\/)(node_modules|\.git|\.next|\.cache|__MACOSX)(\/|$)|(^|\/)\.DS_Store$/i;

  D.MAX_BYTES = MAX_BYTES;

  function ext(path) { const m = path.match(/\.([a-z0-9]+)$/i); return m ? m[1].toLowerCase() : ''; }

  const MIME = {
    html: 'text/html;charset=utf-8', htm: 'text/html;charset=utf-8', css: 'text/css;charset=utf-8',
    js: 'text/javascript;charset=utf-8', mjs: 'text/javascript;charset=utf-8', json: 'application/json',
    svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
    webp: 'image/webp', avif: 'image/avif', ico: 'image/x-icon', woff: 'font/woff', woff2: 'font/woff2',
    ttf: 'font/ttf', otf: 'font/otf', eot: 'application/vnd.ms-fontobject', txt: 'text/plain;charset=utf-8',
    xml: 'application/xml', pdf: 'application/pdf', mp4: 'video/mp4', webm: 'video/webm', mp3: 'audio/mpeg',
    wasm: 'application/wasm', map: 'application/json', webmanifest: 'application/manifest+json'
  };
  D.mime = (p) => MIME[ext(p)] || 'application/octet-stream';

  function detectFramework(pkg) {
    if (!pkg) return null;
    const all = Object.assign({}, pkg.dependencies || {}, pkg.devDependencies || {});
    const has = (n) => !!all[n];
    if (has('next')) return { name: 'Next.js', build: 'npm run build', out: 'out', static: true };
    if (has('nuxt')) return { name: 'Nuxt', build: 'npm run build', out: 'dist', static: true };
    if (has('astro')) return { name: 'Astro', build: 'npm run build', out: 'dist', static: true };
    if (has('gatsby')) return { name: 'Gatsby', build: 'npm run build', out: 'public', static: true };
    if (has('@angular/core')) return { name: 'Angular', build: 'npm run build', out: 'dist', static: true };
    if (has('vite')) return { name: 'Vite', build: 'npm run build', out: 'dist', static: true };
    if (has('react-scripts')) return { name: 'Create React App', build: 'npm run build', out: 'build', static: true };
    if (has('vue')) return { name: 'Vue', build: 'npm run build', out: 'dist', static: true };
    if (has('svelte')) return { name: 'Svelte', build: 'npm run build', out: 'public', static: true };
    if (pkg.scripts && pkg.scripts.build) return { name: 'Node project', build: 'npm run build', out: 'dist', static: true };
    return null;
  }

  /* strip a single shared top-level folder (ZIPs usually wrap everything) */
  function stripRoot(paths) {
    if (!paths.length) return { prefix: '', paths };
    const first = paths[0].split('/')[0];
    const allShare = paths.every(p => p.split('/')[0] === first && p.includes('/'));
    return allShare ? { prefix: first + '/', paths: paths.map(p => p.slice(first.length + 1)) } : { prefix: '', paths };
  }

  D.analyzeZip = async function (file, onProgress) {
    /* read to a buffer first: a File whose backing blob is still being
       staged can throw NotFoundError on the first read, so retry */
    let buf = null;
    for (let attempt = 0; attempt < 3 && !buf; attempt++) {
      try { buf = await file.arrayBuffer(); }
      catch (e) { await new Promise(r => setTimeout(r, 200)); }
    }
    if (!buf) throw new Error('مش قادرين نقرا الملف — جرب ترفعه تاني');
    const zip = await JSZip.loadAsync(buf);
    const entries = [];
    zip.forEach((path, entry) => { if (!entry.dir) entries.push(entry); });

    const clean = entries.filter(e => !JUNK.test(e.name) && !e.name.startsWith('__MACOSX'));
    const stripped = stripRoot(clean.map(e => e.name));
    const warnings = [];
    const files = [];
    let total = 0, done = 0;

    for (const entry of clean) {
      let p = entry.name;
      if (stripped.prefix && p.startsWith(stripped.prefix)) p = p.slice(stripped.prefix.length);
      if (!p) continue;
      if (BLOCKED.test(p)) { warnings.push('اتخطى ملف مش مسموح: ' + p); continue; }
      const blob = await entry.async('blob');
      total += blob.size; done++;
      files.push({ path: p, blob, size: blob.size });
      if (onProgress && done % 4 === 0) onProgress(Math.round(done / clean.length * 100));
    }
    if (onProgress) onProgress(100);
    return D.finishAnalysis(files, warnings, stripped.prefix);
  };

  D.analyzeFiles = async function (list, onProgress) {
    const arr = Array.from(list).filter(f => f.size > 0 || f.type);
    const paths = arr.map(f => (f.webkitRelativePath || f.name));
    const stripped = stripRoot(paths);
    const files = [];
    const warnings = [];
    let total = 0;
    for (let i = 0; i < arr.length; i++) {
      const f = arr[i];
      let p = paths[i];
      if (stripped.prefix && p.startsWith(stripped.prefix)) p = p.slice(stripped.prefix.length);
      if (JUNK.test(p)) continue;
      if (BLOCKED.test(p)) { warnings.push('اتخطى ملف مش مسموح: ' + p); continue; }
      total += f.size;
      files.push({ path: p, blob: f, size: f.size });
      if (onProgress && i % 10 === 0) onProgress(Math.round(i / arr.length * 100));
    }
    if (onProgress) onProgress(100);
    return D.finishAnalysis(files, warnings, stripped.prefix);
  };

  D.finishAnalysis = async function (files, warnings, root) {
    const totalSize = files.reduce((a, f) => a + f.size, 0);
    const indexFile = files.find(f => /^index\.html?$/i.test(f.path)) ||
      files.find(f => /(^|\/)index\.html?$/i.test(f.path));
    const pkgFile = files.find(f => /^package\.json$/i.test(f.path));
    let pkg = null;
    if (pkgFile) { try { pkg = JSON.parse(await pkgFile.blob.text()); } catch (e) { warnings.push('package.json مش مقروء'); } }
    const framework = detectFramework(pkg);
    const distDir = files.some(f => /^dist\//.test(f.path)) ? 'dist' : (files.some(f => /^build\//.test(f.path)) ? 'build' : null);

    if (files.length > MAX_FILES) warnings.push('عدد الملفات أكبر من الحد المجاني (' + MAX_FILES + ' ملف)');
    if (totalSize > MAX_BYTES) warnings.push('حجم المشروع أكبر من ' + (MAX_BYTES / 1048576) + ' ميجا');

    return {
      files, totalSize, warnings, root: root || '',
      index: indexFile ? indexFile.path : null,
      pkg, framework,
      needsBuild: !!framework && !indexFile,
      buildCmd: framework ? framework.build : null,
      outDir: framework ? framework.out : distDir,
      hasDist: !!distDir,
      kind: indexFile ? (framework ? 'static+src' : 'static') : (framework ? 'source' : (pkg ? 'source' : 'unknown'))
    };
  };

  /* ---------- deploy pipeline ---------- */
  D.pipeline = async function (opts) {
    const { project, analysis, onUpdate } = opts;
    const settings = window.__settings || {};
    const started = Date.now();
    const dep = {
      id: DB.uid('dep'), projectId: project.id, projectName: project.name,
      status: 'queued', createdAt: new Date().toISOString(), logs: [],
      size: analysis.totalSize, files: analysis.files.length, commit: null, url: null,
      message: opts.message || 'Deploy from Nashr'
    };
    const log = (text, kind) => {
      dep.logs.push({ t: Date.now() - started, text, kind: kind || 'info' });
      if (onUpdate) onUpdate(dep);
    };
    const stage = (s) => { dep.status = s; if (onUpdate) onUpdate(dep); };
    const finish = async (ok, err) => {
      dep.finishedAt = new Date().toISOString();
      dep.duration = Date.now() - started;
      dep.status = ok ? 'success' : 'failed';
      if (err) dep.error = String(err.message || err);
      await DB.store.saveDeployment(dep);
      if (ok) {
        project.status = 'live';
        project.url = dep.url || project.url;
        project.deployCount = (project.deployCount || 0) + 1;
        project.lastDeployAt = dep.finishedAt;
        project.size = analysis.totalSize;
        project.framework = analysis.framework ? analysis.framework.name : (analysis.hasDist ? 'Prebuilt' : 'Static HTML');
        await DB.store.saveProject(project);
        await DB.store.log('نشر "' + project.name + '" بنجاح', 'ok');
      } else {
        project.status = 'failed';
        await DB.store.saveProject(project);
        await DB.store.log('فشل نشر "' + project.name + '": ' + (err && err.message ? err.message : err), 'err');
      }
      if (onUpdate) onUpdate(dep);
      return dep;
    };

    try {
      stage('queued');
      log('استلمنا المشروع: ' + analysis.files.length + ' ملف · ' + U.bytes(analysis.totalSize));
      if (analysis.warnings.length) analysis.warnings.forEach(w => log(w, 'warn'));

      if (analysis.files.length > MAX_FILES) throw new Error('عدد الملفات أكبر من الحد المجاني');
      if (analysis.totalSize > MAX_BYTES) throw new Error('حجم المشروع أكبر من الحد المجاني (25 ميجا)');

      /* 1) store files locally so previews and rollback always work */
      stage('uploading');
      await DB.files.clear(project.id);
      let n = 0;
      for (const f of analysis.files) {
        await DB.files.put(project.id, f.path, f.blob, f.size);
        n++;
        if (n % 25 === 0) log('تخزين محلي ' + n + '/' + analysis.files.length);
      }
      log('اتخزن محلياً ✓');

      /* 2) project type */
      if (analysis.needsBuild) {
        stage('building');
        log('المشروع محتاج build (' + (analysis.framework ? analysis.framework.name : 'node') + ') — اترفع في GitHub Actions للبناء.', 'warn');
      } else if (analysis.index) {
        log('موقع ثابت — اتلقى index.html (' + analysis.index + ') ✓');
      } else {
        throw new Error('مفيش index.html في المشروع. ارفع ملفات الموقع النهائية أو مجلد dist.');
      }

      /* 3) publish */
      stage('deploying');
      const gh = GH.cfg();
      if (!gh.token) {
        log('مفيش GitHub متوصل — الموقع اتحفظ محلياً فقط.', 'warn');
        dep.url = window.location.origin + window.location.pathname + 'pv/' + project.id + '/';
        log('معاينة محلية: ' + dep.url);
        return await finish(true);
      }

      const prefix = analysis.needsBuild ? 'src/' + project.slug : 's/' + project.slug;
      const res = await GH.commitFiles(
        analysis.files,
        (analysis.needsBuild ? 'build: ' : 'deploy: ') + project.slug + ' — ' + dep.message,
        prefix
      );
      dep.commit = res.commit;
      dep.commitUrl = res.url;
      log('اتعمل commit ' + res.commit.slice(0, 7) + ' ✓');

      if (analysis.needsBuild) {
        dep.url = 'https://' + gh.owner + '.github.io/' + gh.repo + '/s/' + project.slug + '/';
        log('GitHub Actions هيبني المشروع وينشر على ' + dep.url + ' (بياخد دقيقة تقريباً).', 'warn');
      } else {
        dep.url = GH.siteUrl(project.slug);
        log('الموقع اتنشر: ' + dep.url + ' ✓');
      }
      return await finish(true);
    } catch (err) {
      log('خطأ: ' + (err.message || err), 'err');
      return await finish(false, err);
    }
  };

  window.D = D;
})();
