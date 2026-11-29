/* Nashr — storage layer (IndexedDB) + auth helpers */
(function () {
  const DB_NAME = 'nashr', DB_VER = 1;
  let _db = null;

  function open() {
    if (_db) return Promise.resolve(_db);
    return new Promise((res, rej) => {
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
        if (!db.objectStoreNames.contains('files')) {
          const s = db.createObjectStore('files', { keyPath: 'key' });
          s.createIndex('projectId', 'projectId', { unique: false });
        }
      };
      req.onsuccess = () => { _db = req.result; res(_db); };
      req.onerror = () => rej(req.error);
    });
  }

  function tx(store, mode) {
    return open().then(db => db.transaction(store, mode).objectStore(store));
  }

  const kv = {
    async get(key, fallback) {
      const s = await tx('kv', 'readonly');
      return new Promise((res) => {
        const r = s.get(key);
        r.onsuccess = () => res(r.result === undefined ? fallback : r.result);
        r.onerror = () => res(fallback);
      });
    },
    async set(key, val) {
      const s = await tx('kv', 'readwrite');
      return new Promise((res, rej) => {
        const r = s.put(val, key);
        r.onsuccess = () => res(val);
        r.onerror = () => rej(r.error);
      });
    },
    async del(key) {
      const s = await tx('kv', 'readwrite');
      return new Promise((res) => { const r = s.delete(key); r.onsuccess = () => res(); r.onerror = () => res(); });
    }
  };

  const files = {
    async put(projectId, path, blob, size) {
      const s = await tx('files', 'readwrite');
      return new Promise((res, rej) => {
        const r = s.put({ key: projectId + '::' + path, projectId, path, blob, size: size || blob.size });
        r.onsuccess = () => res(); r.onerror = () => rej(r.error);
      });
    },
    async get(projectId, path) {
      const s = await tx('files', 'readonly');
      return new Promise((res) => {
        const r = s.get(projectId + '::' + path);
        r.onsuccess = () => res(r.result || null); r.onerror = () => res(null);
      });
    },
    async list(projectId) {
      const s = await tx('files', 'readonly');
      const idx = s.index('projectId');
      return new Promise((res) => {
        const r = idx.getAll(projectId);
        r.onsuccess = () => res(r.result || []); r.onerror = () => res([]);
      });
    },
    async clear(projectId) {
      const s = await tx('files', 'readwrite');
      const idx = s.index('projectId');
      return new Promise((res) => {
        const r = idx.openCursor(projectId);
        r.onsuccess = () => {
          const c = r.result;
          if (c) { c.delete(); c.continue(); } else res();
        };
        r.onerror = () => res();
      });
    }
  };

  /* ---------- crypto ---------- */
  function b64(buf) { return btoa(String.fromCharCode(...new Uint8Array(buf))); }
  function unb64(s) { return Uint8Array.from(atob(s), c => c.charCodeAt(0)); }

  async function hashPassword(password, saltB64) {
    const enc = new TextEncoder();
    const salt = saltB64 ? unb64(saltB64) : crypto.getRandomValues(new Uint8Array(16));
    const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 120000, hash: 'SHA-256' }, key, 256);
    return { hash: b64(bits), salt: saltB64 || b64(salt) };
  }

  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  /* ---------- collections ---------- */
  const store = {
    users: () => kv.get('users', []),
    async saveUser(u) {
      const list = await store.users();
      const i = list.findIndex(x => x.id === u.id);
      if (i >= 0) list[i] = u; else list.push(u);
      await kv.set('users', list); return u;
    },
    async userByEmail(email) {
      const list = await store.users();
      return list.find(u => u.email.toLowerCase() === String(email).toLowerCase()) || null;
    },
    projects: () => kv.get('projects', []),
    async saveProject(p) {
      const list = await store.projects();
      const i = list.findIndex(x => x.id === p.id);
      if (i >= 0) list[i] = p; else list.push(p);
      await kv.set('projects', list); return p;
    },
    async deleteProject(id) {
      const list = (await store.projects()).filter(p => p.id !== id);
      await kv.set('projects', list);
      await files.clear(id);
      const deps = (await store.deployments()).filter(d => d.projectId !== id);
      await kv.set('deployments', deps);
      const doms = (await store.domains()).filter(d => d.projectId !== id);
      await kv.set('domains', doms);
    },
    deployments: () => kv.get('deployments', []),
    async saveDeployment(d) {
      const list = await store.deployments();
      const i = list.findIndex(x => x.id === d.id);
      if (i >= 0) list[i] = d; else list.unshift(d);
      await kv.set('deployments', list); return d;
    },
    domains: () => kv.get('domains', []),
    async saveDomain(d) {
      const list = await store.domains();
      const i = list.findIndex(x => x.id === d.id);
      if (i >= 0) list[i] = d; else list.push(d);
      await kv.set('domains', list); return d;
    },
    activity: () => kv.get('activity', []),
    async log(text, kind) {
      const list = await store.activity();
      list.unshift({ id: uid('act'), ts: new Date().toISOString(), text, kind: kind || 'info' });
      await kv.set('activity', list.slice(0, 200));
    },
    settings: () => kv.get('settings', {}),
    async saveSettings(s) { await kv.set('settings', s); return s; }
  };

  /* ---------- session ---------- */
  const session = {
    id() { try { return localStorage.getItem('nashr.session'); } catch (e) { return null; } },
    async user() {
      const id = session.id(); if (!id) return null;
      const list = await store.users();
      return list.find(u => u.id === id) || null;
    },
    set(id) { try { localStorage.setItem('nashr.session', id); } catch (e) {} },
    clear() { try { localStorage.removeItem('nashr.session'); } catch (e) {} }
  };

  window.DB = { open, kv, files, store, session, hashPassword, uid };
})();
