/* Nashr — GitHub Pages deploy engine (real commits through the Git Data API) */
(function () {
  const API = 'https://api.github.com';

  function cfg() { return (window.__settings && window.__settings.github) || {}; }

  async function req(path, opts) {
    const c = cfg();
    if (!c.token) throw new Error('NO_TOKEN');
    const res = await fetch(API + path, Object.assign({
      headers: {
        'Authorization': 'Bearer ' + c.token,
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28'
      }
    }, opts || {}));
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = { raw: text }; }
    if (!res.ok) {
      const msg = (data && data.message) || ('HTTP ' + res.status);
      const err = new Error(msg);
      err.status = res.status; err.data = data;
      throw err;
    }
    return data;
  }

  function blobToB64(blob) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => {
        const s = String(fr.result);
        res(s.slice(s.indexOf(',') + 1));
      };
      fr.onerror = () => rej(fr.error);
      fr.readAsDataURL(blob);
    });
  }

  async function verify() {
    const c = cfg();
    if (!c.token) throw new Error('NO_TOKEN');
    const repo = await req('/repos/' + c.owner + '/' + c.repo);
    const push = repo.permissions ? repo.permissions.push : false;
    let pages = null;
    try { pages = await req('/repos/' + c.owner + '/' + c.repo + '/pages'); } catch (e) { pages = null; }
    return { repo, canPush: push, pages, url: pages && pages.html_url ? pages.html_url : ('https://' + c.owner + '.github.io/' + c.repo + '/') };
  }

  async function ensureRepo() {
    const c = cfg();
    try {
      return await req('/repos/' + c.owner + '/' + c.repo);
    } catch (e) {
      if (e.status !== 404) throw e;
      const created = await req('/user/repos', {
        method: 'POST',
        body: JSON.stringify({
          name: c.repo,
          description: 'Sites published with Nashr',
          homepage: 'https://' + c.owner + '.github.io/' + c.repo + '/',
          private: false,
          auto_init: true
        })
      });
      return created;
    }
  }

  async function ensurePages() {
    const c = cfg();
    try {
      return await req('/repos/' + c.owner + '/' + c.repo + '/pages');
    } catch (e) {
      if (e.status !== 404) throw e;
      return await req('/repos/' + c.owner + '/' + c.repo + '/pages', {
        method: 'POST',
        body: JSON.stringify({ source: { branch: c.branch || 'main', path: '/' } })
      });
    }
  }

  async function head() {
    const c = cfg();
    const ref = await req('/repos/' + c.owner + '/' + c.repo + '/git/ref/heads/' + (c.branch || 'main'));
    const commit = await req('/repos/' + c.owner + '/' + c.repo + '/git/commits/' + ref.object.sha);
    return { sha: ref.object.sha, tree: commit.tree.sha };
  }

  /* files: [{path, blob}] — commits them under `prefix` in one commit */
  async function commitFiles(files, message, prefix) {
    const c = cfg();
    await ensureRepo();
    const h = await head();
    const base = prefix ? prefix.replace(/\/+$/, '') + '/' : '';

    const entries = [];
    const queue = files.slice();
    const workers = new Array(Math.min(6, queue.length || 1)).fill(0).map(async () => {
      while (queue.length) {
        const f = queue.shift();
        const content = await blobToB64(f.blob);
        const blob = await req('/repos/' + c.owner + '/' + c.repo + '/git/blobs', {
          method: 'POST',
          body: JSON.stringify({ content, encoding: 'base64' })
        });
        entries.push({ path: base + f.path.replace(/^\/+/, ''), mode: '100644', type: 'blob', sha: blob.sha });
      }
    });
    await Promise.all(workers);

    const tree = await req('/repos/' + c.owner + '/' + c.repo + '/git/trees', {
      method: 'POST',
      body: JSON.stringify({ base_tree: h.tree, tree: entries })
    });
    const commit = await req('/repos/' + c.owner + '/' + c.repo + '/git/commits', {
      method: 'POST',
      body: JSON.stringify({ message, tree: tree.sha, parents: [h.sha] })
    });
    await req('/repos/' + c.owner + '/' + c.repo + '/git/refs/heads/' + (c.branch || 'main'), {
      method: 'PATCH',
      body: JSON.stringify({ sha: commit.sha, force: false })
    });
    return { commit: commit.sha, tree: tree.sha, url: commit.html_url };
  }

  async function runs() {
    const c = cfg();
    try {
      const d = await req('/repos/' + c.owner + '/' + c.repo + '/actions/runs?per_page=5');
      return d.workflow_runs || [];
    } catch (e) { return []; }
  }

  function siteUrl(slug) {
    const c = cfg();
    if (!c.owner || !c.repo) return '';
    return 'https://' + c.owner + '.github.io/' + c.repo + '/s/' + slug + '/';
  }

  /* DNS check through DNS-over-HTTPS (Google) — real lookup from the browser */
  async function dnsLookup(name, type) {
    const url = 'https://dns.google/resolve?name=' + encodeURIComponent(name) + '&type=' + (type || 'CNAME');
    const res = await fetch(url);
    if (!res.ok) throw new Error('DNS ' + res.status);
    const data = await res.json();
    return (data.Answer || []).map(a => ({ type: a.type, data: a.data }));
  }

  window.GH = { cfg, req, verify, ensureRepo, ensurePages, commitFiles, runs, siteUrl, dnsLookup, blobToB64 };
})();
