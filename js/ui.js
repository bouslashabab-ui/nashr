/* Nashr — UI helpers */
(function () {
  const U = {};

  U.esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  U.h = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  };

  U.$ = (sel, root) => (root || document).querySelector(sel);
  U.$$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  U.toast = (msg, kind) => {
    let wrap = document.querySelector('.toast-wrap');
    if (!wrap) { wrap = U.h('<div class="toast-wrap"></div>'); document.body.appendChild(wrap); }
    const t = U.h('<div class="toast ' + (kind || '') + '">' + U.esc(msg) + '</div>');
    wrap.appendChild(t);
    setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateY(6px)'; t.style.transition = 'all .3s'; }, 2600);
    setTimeout(() => t.remove(), 3000);
  };

  U.copy = async (text) => {
    try { await navigator.clipboard.writeText(text); U.toast('اتنسخ ✓'); }
    catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta);
      ta.select(); document.execCommand('copy'); ta.remove(); U.toast('اتنسخ ✓');
    }
  };

  U.bytes = (n) => {
    if (!n && n !== 0) return '—';
    let v;
    if (n < 1024) v = n + ' B';
    else if (n < 1048576) v = (n / 1024).toFixed(1) + ' KB';
    else if (n < 1073741824) v = (n / 1048576).toFixed(2) + ' MB';
    else v = (n / 1073741824).toFixed(2) + ' GB';
    return '\u2066' + v + '\u2069';
  };

  U.ago = (iso) => {
    if (!iso) return '—';
    const d = (Date.now() - new Date(iso).getTime()) / 1000;
    if (d < 60) return 'الآن';
    if (d < 3600) return 'من ' + Math.floor(d / 60) + ' دقيقة';
    if (d < 86400) return 'من ' + Math.floor(d / 3600) + ' ساعة';
    if (d < 2592000) return 'من ' + Math.floor(d / 86400) + ' يوم';
    return new Date(iso).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  U.date = (iso) => iso ? new Date(iso).toLocaleString('ar-EG', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

  U.dur = (ms) => {
    if (!ms && ms !== 0) return '—';
    let v;
    if (ms < 1000) v = ms + 'ms';
    else if (ms < 60000) v = (ms / 1000).toFixed(1) + 's';
    else v = Math.floor(ms / 60000) + 'm ' + Math.round((ms % 60000) / 1000) + 's';
    return '\u2066' + v + '\u2069';
  };

  U.slugify = (s) => String(s || '')
    .toLowerCase().trim()
    .replace(/[^a-z0-9\u0621-\u064A-]+/g, '-')
    .replace(/-+/g, '-').replace(/^-|-$/g, '')
    .replace(/[\u0621-\u064A]/g, (c) => '') || '';

  U.icon = (name) => {
    const p = {
      grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
      folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
      rocket: '<path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2"/><path d="M14 4c3 0 6 3 6 6 0 4-4 8-8 8l-4-4c0-4 4-10 6-10z"/><circle cx="15" cy="9" r="1.5"/>',
      globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 2.5 15 0 18-2.5-3-2.5-15.5 0-18z"/>',
      chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
      db: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
      card: '<rect x="2" y="5" width="20" height="14" rx="2.5"/><path d="M2 10h20"/>',
      gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.5-2.6l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.6 1.5l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 11a2 2 0 1 1 0 4z"/>',
      life: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="M5 5l4 4M19 19l-4-4M15 5l-4 4M9 19l4-4"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      link: '<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
      copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
      external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6M10 14L21 3"/>',
      trash: '<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14"/>',
      refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
      check: '<path d="M20 6L9 17l-5-5"/>',
      x: '<path d="M18 6L6 18M6 6l12 12"/>',
      moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
      sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/>',
      upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
      bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
      search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
      menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
      logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
      shield: '<path d="M12 3l8 3v6c0 5-3.5 8.5-8 9.5C7.5 20.5 4 17 4 12V6z"/>',
      code: '<path d="M16 18l6-6-6-6M8 6l-6 6 6 6"/>',
      zap: '<path d="M13 2L3 14h8l-1 8 10-12h-8z"/>',
      clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>'
    }[name] || '';
    return '<svg class="i" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
  };

  U.modal = (opts) => new Promise((resolve) => {
    const bg = U.h('<div class="modal-bg"></div>');
    const m = U.h('<div class="modal"></div>');
    m.innerHTML =
      '<div class="modal-head"><b>' + U.esc(opts.title || '') + '</b>' +
      '<button class="btn ghost sm" data-close>✕</button></div>' +
      '<div class="modal-body">' + (opts.body || '') + '</div>' +
      '<div class="modal-foot">' +
      (opts.actions || []).map((a, i) => '<button class="btn ' + (a.cls || '') + '" data-i="' + i + '">' + U.esc(a.label) + '</button>').join('') +
      '</div>';
    bg.appendChild(m); document.body.appendChild(bg);
    const close = (v) => { bg.remove(); resolve(v); };
    bg.addEventListener('click', (e) => { if (e.target === bg) close(null); });
    m.querySelector('[data-close]').addEventListener('click', () => close(null));
    U.$$('[data-i]', m).forEach(b => b.addEventListener('click', () => {
      const a = opts.actions[+b.dataset.i];
      if (a.onClick) { const r = a.onClick(m, close); if (r !== false) close(a.value); }
      else close(a.value);
    }));
    if (opts.onMount) opts.onMount(m, close);
  });

  U.confirm = (title, text, okLabel) => U.modal({
    title, body: '<p class="muted" style="margin:0">' + U.esc(text) + '</p>',
    actions: [{ label: 'إلغاء', value: false }, { label: okLabel || 'تأكيد', value: true, cls: 'danger' }]
  });

  U.reveal = () => {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: .12 });
    U.$$('.reveal').forEach(el => io.observe(el));
  };

  window.U = U;
})();
