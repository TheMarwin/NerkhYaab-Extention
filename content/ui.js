/*!
 * نرخ‌یاب هوشمند — رابط کاربری درون صفحه (Shadow DOM ایزوله)
 * دکمه تشخیص (زیر نام / کنار تصویر / شناور) + پنجره شناور قابل جابه‌جایی
 * سازنده: محمد سیدمحمدی
 */
(function (g) {
  'use strict';
  const NY = g.NY;
  const T = NY.text;
  const UI = (NY.ui = NY.ui || {});
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fa = (n) => T.toFaDigits(String(n));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const GOOD = { exact: 1, similar: 1 };

  /* ---------------- آیکون‌ها ---------------- */
  const GRAD = '<defs><linearGradient id="nyg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4f8cff"/><stop offset=".5" stop-color="#a06bff"/><stop offset="1" stop-color="#ff7aa8"/></linearGradient></defs>';
  const I = {
    logo: `<svg viewBox="0 0 24 24" fill="none">${GRAD}<path d="M3.5 12.2V5.6c0-1.2.9-2.1 2.1-2.1h6.6c.6 0 1.1.2 1.5.6l6.9 6.9c.8.8.8 2.2 0 3l-6.6 6.6c-.8.8-2.2.8-3 0l-6.9-6.9c-.4-.4-.6-.9-.6-1.5Z" stroke="url(#nyg)" stroke-width="1.8"/><circle cx="8.2" cy="8.2" r="1.7" fill="url(#nyg)"/><path d="M12.3 12.6a3 3 0 0 1 3.4.6M11.2 15a5.4 5.4 0 0 1 6-1" stroke="url(#nyg)" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    spark: `<svg viewBox="0 0 24 24" fill="none">${GRAD}<path d="M12 2.5c.5 4.6 2.9 7 7.5 7.5-4.6.5-7 2.9-7.5 7.5-.5-4.6-2.9-7-7.5-7.5 4.6-.5 7-2.9 7.5-7.5Z" fill="url(#nyg)"/><path d="M19 15.5c.2 1.7 1 2.5 2.7 2.7-1.7.2-2.5 1-2.7 2.7-.2-1.7-1-2.5-2.7-2.7 1.7-.2 2.5-1 2.7-2.7Z" fill="url(#nyg)"/></svg>`,
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4-4"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>',
    bellOn: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" fill="none"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2 20h20L12 3Z"/><path d="M12 10v4M12 17.5v.01"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/></svg>'
  };

  /* ---------------- وضعیت ---------------- */
  let S = NY.mergeSettings(null);
  const st = {
    product: null, els: {}, open: false, manual: false,
    reqId: 0, sig: null, plan: null, stores: {}, done: false, searching: false, error: null,
    scope: null, query: '', localQueries: [],
    colorFilter: null, storeFilter: null, showAll: false, expanded: {}, history: null
  };
  UI.state = st;
  let layer = null; // {host, root, wrap}
  let inline = null;
  let fab = null;
  let panel = null;
  let port = null;
  let trackRaf = 0;
  let renderRaf = 0;
  let lastToggle = 0;

  /* ---------------- بارگذاری CSP-Safe فونت وزیرمتن ---------------- */
  let fontPromise = null;
  function ensureFont() {
    if (fontPromise) return fontPromise;
    fontPromise = (async () => {
      if (typeof FontFace === 'undefined' || !document.fonts) return;
      let buf = null;
      try {
        if (!chrome.runtime || !chrome.runtime.id) return;
        const res = await fetch(chrome.runtime.getURL('fonts/Vazirmatn-wght.woff2'));
        if (res.ok) buf = await res.arrayBuffer();
      } catch (e) { /* CSP صفحه */ }
      if (!buf) {
        try {
          const r = await chrome.runtime.sendMessage({ type: 'ny:get-font' });
          if (r && r.ok && r.b64) {
            const bin = atob(r.b64);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            buf = bytes.buffer;
          }
        } catch (e2) { /* fallback */ }
      }
      if (buf && buf.byteLength > 20000) {
        try {
          const face = new FontFace('NerkhyaabVazirmatn', buf, { weight: '100 900', style: 'normal', display: 'swap' });
          await face.load();
          document.fonts.add(face);
          return;
        } catch (e3) { /* fallback */ }
      }
      try {
        const cdn = 'https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn%5Bwght%5D.woff2';
        const face = new FontFace('NerkhyaabVazirmatn', `url("${cdn}") format("woff2")`, { weight: '100 900', style: 'normal', display: 'swap' });
        await face.load();
        document.fonts.add(face);
      } catch (e4) { /* system fallback */ }
    })();
    return fontPromise;
  }

  /* ---------------- میزبان‌های Shadow DOM ---------------- */
  function makeHost(kind) {
    ensureFont();
    const host = document.createElement('nerkhyaab-ui');
    host.setAttribute('data-ny', kind);
    const css = kind === 'layer'
      ? 'all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483646;display:block;contain:layout style;'
      : 'all:initial;display:block;position:relative;z-index:2147483000;margin:10px 0 6px;';
    for (const decl of css.split(';').filter(Boolean)) { const i = decl.indexOf(':'); host.style.setProperty(decl.slice(0, i), decl.slice(i + 1), 'important'); }
    const root = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = UI.CSS;
    root.appendChild(style);
    const wrap = document.createElement('div');
    wrap.className = 'ny';
    wrap.dataset.theme = S.theme === 'light' ? 'light' : 'dark';
    root.appendChild(wrap);
    root.addEventListener('error', onImgError, true);
    return { host, root, wrap };
  }
  function ensureLayer() {
    if (!layer) {
      layer = makeHost('layer');
      layer.wrap.addEventListener('click', onClick);
      layer.wrap.addEventListener('keydown', onKey);
    }
    if (!layer.host.isConnected) document.documentElement.appendChild(layer.host);
    return layer;
  }
  function applyTheme() {
    const th = S.theme === 'light' ? 'light' : 'dark';
    for (const h of [layer, inline]) if (h) h.wrap.dataset.theme = th;
  }
  function onImgError(e) {
    const img = e.target;
    if (!img || img.tagName !== 'IMG' || !img.classList.contains('ny-img')) return;
    const d = document.createElement('div');
    d.className = 'ny-img ny-img-ph';
    d.style.background = img.dataset.c || '#666';
    d.textContent = img.dataset.ph || '؟';
    img.replaceWith(d);
  }

  /* ---------------- دکمه تشخیص ---------------- */
  function fabHtml(compact) {
    const pr = st.product && st.product.price ? `<span class="ny-sub">${esc(T.formatPrice(st.product.price, S.currency))}</span>` : '';
    return `<span class="ny-ico">${I.spark}</span><span>مقایسه هوشمند قیمت</span>${compact ? '' : pr}<span class="ny-dot" title="محصول شناسایی شد"></span>`;
  }
  function removeFab() {
    if (fab) { fab.remove(); fab = null; }
    if (inline) { inline.host.remove(); }
    cancelAnimationFrame(trackRaf);
    window.removeEventListener('scroll', scheduleTrack, true);
    window.removeEventListener('resize', scheduleTrack);
  }
  function createFabEl(cls) {
    const b = document.createElement('button');
    b.className = 'ny-fab ny-ring ' + (cls || '');
    b.type = 'button';
    b.setAttribute('aria-label', 'نرخ‌یاب هوشمند — مقایسه قیمت');
    b.title = 'نرخ‌یاب هوشمند — مقایسه قیمت در فروشگاه‌ها (' + NY.APP.shortcut + ')';
    b.innerHTML = fabHtml(cls && cls.includes('ny-compact'));
    b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); UI.toggle({ fromEl: b }); });
    b.addEventListener('pointerenter', () => { if (!st.sig) prefetch(); }, { once: true });
    return b;
  }
  UI.placeButton = function () {
    removeFab();
    if (!st.product) return;
    const pos = S.buttonPosition;
    const { titleEl, imageEl } = st.els || {};
    if (pos === 'under-title' && titleEl && titleEl.isConnected) {
      if (!inline) { inline = makeHost('inline'); inline.wrap.addEventListener('click', onClick); }
      applyTheme();
      inline.wrap.innerHTML = '';
      fab = createFabEl('');
      inline.wrap.appendChild(fab);
      insertUnderTitle(titleEl, inline.host);
      return;
    }
    ensureLayer();
    if (pos === 'beside-image' && imageEl && imageEl.isConnected) {
      fab = createFabEl('ny-fab-fixed ny-compact');
      fab.style.visibility = 'hidden';
      layer.wrap.appendChild(fab);
      window.addEventListener('scroll', scheduleTrack, { passive: true, capture: true });
      window.addEventListener('resize', scheduleTrack, { passive: true });
      track();
      return;
    }
    fab = createFabEl('ny-fab-fixed ny-fab-float');
    layer.wrap.appendChild(fab);
  };
  /** درج زیر عنوان؛ اگر والد عنوان grid یا flex افقی است، داخل خود عنوان (در انتها) درج می‌شود تا واقعاً زیر متن عنوان قرار گیرد */
  function insertUnderTitle(titleEl, host) {
    let inside = false;
    try {
      const cs = titleEl.parentElement && getComputedStyle(titleEl.parentElement);
      inside = !!cs && (/grid/.test(cs.display) || (/flex/.test(cs.display) && !/column/.test(cs.flexDirection)));
    } catch (e) { /* noop */ }
    if (inside && !titleEl.closest('a, button') && !/^(IMG|INPUT|SVG|META)$/i.test(titleEl.tagName)) titleEl.appendChild(host);
    else titleEl.insertAdjacentElement('afterend', host);
  }
  function scheduleTrack() { cancelAnimationFrame(trackRaf); trackRaf = requestAnimationFrame(track); }
  function track() {
    const img = st.els && st.els.imageEl;
    if (!fab || !img) return;
    if (!img.isConnected) { UI.placeButton(); return; }
    const r = img.getBoundingClientRect();
    const off = r.bottom < 40 || r.top > innerHeight - 40 || r.width < 40;
    fab.style.visibility = off ? 'hidden' : 'visible';
    if (off) return;
    const w = fab.offsetWidth || 150;
    const x = clamp(r.left + 10, 6, innerWidth - w - 6);
    const y = clamp(r.top + 10, 6, innerHeight - 48);
    fab.style.left = '0px';
    fab.style.top = '0px';
    // خاصیت مستقل translate روی GPU؛ با transform انیمیشن/hover تداخل ندارد
    fab.style.translate = `${Math.round(x)}px ${Math.round(y)}px`;
  }
  /** بررسی دوره‌ای: اگر سایت SPA دکمه را حذف کرد، دوباره قرار بده */
  UI.ensurePlacement = function () {
    if (!st.product) return;
    if (!fab || !fab.isConnected || (layer && !layer.host.isConnected && !(inline && inline.host.isConnected))) UI.placeButton();
    else if (S.buttonPosition === 'beside-image') track();
  };

  /* ---------------- پنجره ---------------- */
  function buildPanel() {
    ensureLayer();
    panel = document.createElement('section');
    panel.className = 'ny-panel ny-ring';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'نرخ‌یاب هوشمند');
    panel.hidden = true;
    panel.innerHTML = `
      <header class="ny-head" data-drag>
        <div class="ny-logo">${I.logo}</div>
        <div class="ny-brand"><b><span>نرخ‌یاب هوشمند — Marwin</span></b><small>سازنده: محمد سیدمحمدی</small></div>
        <button class="ny-iconbtn" data-act="theme" title="تغییر تم">${S.theme === 'light' ? I.moon : I.sun}</button>
        <button class="ny-iconbtn" data-act="settings" title="تنظیمات">${I.gear}</button>
        <button class="ny-iconbtn" data-act="close" title="بستن (Esc)">${I.close}</button>
      </header>
      <div class="ny-body">
        <div data-sec="prod"></div>
        <div data-sec="cats" class="ny-sec"></div>
        <div data-sec="stores" class="ny-sec"></div>
        <div data-sec="best"></div>
        <div data-sec="alert"></div>
        <div data-sec="colors"></div>
        <div data-sec="list"></div>
        <div data-sec="more"></div>
        <div data-sec="hist"></div>
      </div>
      <footer class="ny-foot"><span>نسخه ${fa(NY.APP.version)} · سازنده: <b>محمد سیدمحمدی</b> · <a href="${esc(NY.APP.github)}" target="_blank" rel="noopener noreferrer">GitHub</a></span><span><span class="ny-kbd">${NY.APP.shortcut}</span></span></footer>`;
    layer.wrap.appendChild(panel);
    const head = panel.querySelector('[data-drag]');
    head.addEventListener('pointerdown', onDragStart);
    window.addEventListener('resize', () => { if (st.open) setPanelPos(st.pos, true); }, { passive: true });
  }
  const sec = (name) => panel && panel.querySelector(`[data-sec="${name}"]`);

  async function loadPos() {
    try { const r = await chrome.storage.local.get(NY.STORAGE.panelPos); return r[NY.STORAGE.panelPos] || null; } catch (e) { return null; }
  }
  function setPanelPos(p, apply) {
    const w = panel.offsetWidth || 452;
    const h = panel.offsetHeight || 700;
    const x = clamp(p && p.x != null ? p.x : innerWidth - w - 20, 6, Math.max(6, innerWidth - w - 6));
    const y = clamp(p && p.y != null ? p.y : 16, 6, Math.max(6, innerHeight - h - 6));
    st.pos = { x, y };
    if (apply) panel.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    return st.pos;
  }
  function onDragStart(e) {
    if (e.button !== 0 || e.target.closest('button, input, a')) return;
    e.preventDefault();
    const sx = e.clientX;
    const sy = e.clientY;
    const p0 = Object.assign({}, st.pos);
    let raf = 0;
    let last = null;
    panel.classList.add('ny-dragging');
    const head = e.currentTarget;
    head.setPointerCapture(e.pointerId);
    const move = (ev) => {
      last = { x: p0.x + ev.clientX - sx, y: p0.y + ev.clientY - sy };
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; setPanelPos(last, true); });
    };
    const up = () => {
      head.removeEventListener('pointermove', move);
      head.removeEventListener('pointerup', up);
      head.removeEventListener('pointercancel', up);
      panel.classList.remove('ny-dragging');
      try { chrome.storage.local.set({ [NY.STORAGE.panelPos]: st.pos }); } catch (x) { /* noop */ }
    };
    head.addEventListener('pointermove', move);
    head.addEventListener('pointerup', up);
    head.addEventListener('pointercancel', up);
  }

  UI.isOpen = () => st.open;
  UI.open = async function (opts) {
    opts = opts || {};
    ensureLayer();
    if (!panel) buildPanel();
    if (st.open) { if (opts.query) runQuery(opts.query); return; }
    const fromEl = opts.fromEl || (fab && fab.isConnected ? fab : null);
    const from = fromEl ? fromEl.getBoundingClientRect() : null;
    panel.hidden = false;
    st.open = true;
    renderProd();
    renderAll();
    const pos = setPanelPos(st.pos || (await loadPos()), true);
    const w = panel.offsetWidth;
    const h = panel.offsetHeight;
    let t0;
    if (from && from.width) {
      const dx = from.left + from.width / 2 - (pos.x + w / 2);
      const dy = from.top + from.height / 2 - (pos.y + h / 2);
      t0 = `translate3d(${pos.x + dx}px, ${pos.y + dy}px, 0) scale(0.06)`;
    } else t0 = `translate3d(${pos.x}px, ${pos.y + 28}px, 0) scale(0.92)`;
    panel.animate([{ transform: t0, opacity: 0 }, { transform: `translate3d(${pos.x}px, ${pos.y}px, 0) scale(1)`, opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.2,.85,.2,1)' });
    document.addEventListener('keydown', escClose, true);
    if (opts.query) runQuery(opts.query);
    else if (!st.sig && st.product) startSearch({});
    else if (!st.product) setTimeout(() => { const i = panel.querySelector('.ny-input'); if (i) i.focus(); }, 300);
  };
  UI.close = function () {
    if (!st.open || !panel) return;
    st.open = false;
    document.removeEventListener('keydown', escClose, true);
    const pos = st.pos;
    const target = fab && fab.isConnected ? fab.getBoundingClientRect() : null;
    const w = panel.offsetWidth;
    const h = panel.offsetHeight;
    let t1;
    if (target && target.width && fab.style.visibility !== 'hidden') {
      t1 = `translate3d(${pos.x + target.left + target.width / 2 - (pos.x + w / 2)}px, ${pos.y + target.top + target.height / 2 - (pos.y + h / 2)}px, 0) scale(0.06)`;
    } else t1 = `translate3d(${pos.x}px, ${pos.y + 24}px, 0) scale(0.94)`;
    const a = panel.animate([{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0) scale(1)`, opacity: 1 }, { transform: t1, opacity: 0 }], { duration: 300, easing: 'cubic-bezier(.4,0,.6,1)' });
    a.onfinish = () => { if (!st.open) panel.hidden = true; };
  };
  UI.toggle = function (opts) {
    const now = Date.now();
    if (now - lastToggle < 300) return;
    lastToggle = now;
    if (st.open) UI.close(); else UI.open(opts);
  };
  function escClose(e) { if (e.key === 'Escape' && st.open) { e.stopPropagation(); UI.close(); } }

  UI.toast = function (msg) {
    ensureLayer();
    const t = document.createElement('div');
    t.className = 'ny-toast';
    t.textContent = msg;
    layer.wrap.appendChild(t);
    requestAnimationFrame(() => t.classList.add('ny-show'));
    setTimeout(() => { t.classList.remove('ny-show'); setTimeout(() => t.remove(), 400); }, 2600);
  };

  /* ---------------- محصول ---------------- */
  UI.setProduct = function (product, els) {
    const same = st.product && product && st.product.url === product.url && st.product.title === product.title && st.product.price === product.price;
    st.product = product;
    st.els = els || {};
    if (!same) {
      resetResults();
      st.scope = null;
      try { st.localQueries = product ? T.buildProfile(product).queries : []; } catch (e) { st.localQueries = []; }
      st.query = st.localQueries[0] || (product ? T.cleanTitle(product.title) : '');
    }
    if (S.autoDetect !== false || st.open) UI.placeButton();
    if (st.open) { renderProd(); renderAll(); if (!same && product) startSearch({}); }
  };
  UI.clearProduct = function () {
    st.product = null;
    st.els = {};
    removeFab();
    resetResults();
    if (st.open) { renderProd(); renderAll(); }
  };
  function resetResults() {
    if (port && st.searching) { try { port.postMessage({ type: 'cancel' }); } catch (e) { /* noop */ } }
    st.sig = null; st.plan = null; st.stores = {}; st.done = false; st.searching = false; st.error = null;
    st.colorFilter = null; st.storeFilter = null; st.showAll = false; st.expanded = {}; st.history = null;
  }

  /* ---------------- ارتباط با Service Worker ---------------- */
  function getPort() {
    if (port) return port;
    port = chrome.runtime.connect({ name: 'ny-search' });
    port.onMessage.addListener(onPortMsg);
    port.onDisconnect.addListener(() => {
      port = null;
      if (st.searching && !st.done) {
        for (const s of Object.values(st.stores)) if (s.status === 'searching' || s.status === 'retry' || s.status === 'pending') { s.status = 'error'; s.error = 'ارتباط با پس‌زمینه قطع شد'; }
        st.searching = false;
        st.done = true;
        scheduleRender();
      }
    });
    return port;
  }
  function productForSearch(query) {
    if (st.product) return st.product;
    return { title: query, url: location.href, host: location.hostname.replace(/^www\./, '') };
  }
  function startSearch(opts) {
    const query = (opts.query != null ? opts.query : st.query || '').trim();
    if (!st.product && !query) return;
    resetResults();
    st.reqId = Date.now();
    st.searching = true;
    st.sig = [st.product && st.product.url, query, opts.scope || st.scope].join('|');
    st.query = query;
    if (opts.scope) st.scope = opts.scope;
    const isCustom = !st.product || (query && query !== (st.localQueries[0] || ''));
    try {
      getPort().postMessage({
        type: 'search', reqId: st.reqId,
        product: productForSearch(query),
        scope: opts.scope || st.scope || undefined,
        category: (st.product && st.product.category) || undefined,
        query: isCustom ? query : undefined
      });
    } catch (e) {
      st.searching = false;
      st.done = true;
      st.error = /context invalidated/i.test(String(e && e.message)) ? 'افزونه به‌روزرسانی شده است؛ لطفاً صفحه را تازه‌سازی کنید.' : 'ارتباط با افزونه برقرار نشد.';
    }
    scheduleRender();
  }
  function prefetch() { if (st.product && !st.sig) startSearch({}); }
  function runQuery(q) { st.query = q; const i = panel && panel.querySelector('.ny-input'); if (i) i.value = q; startSearch({ query: q }); renderProd(); }

  function onPortMsg(m) {
    if (!m || m.reqId !== st.reqId) return;
    switch (m.type) {
      case 'plan':
        st.plan = m;
        st.scope = m.scope;
        for (const id of m.stores) st.stores[id] = { status: 'pending', items: [] };
        if (!st.product && m.queries && m.queries.length) st.localQueries = m.queries;
        break;
      case 'status': {
        const s = st.stores[m.store] || (st.stores[m.store] = { items: [] });
        s.status = m.status;
        if (m.error) s.error = m.error;
        if (m.query) s.query = m.query;
        break;
      }
      case 'results': {
        const s = st.stores[m.store] || (st.stores[m.store] = {});
        Object.assign(s, { status: m.items.length ? 'done' : 'empty', items: m.items, via: m.via, query: m.query, ms: m.ms, accessories: m.accessories });
        break;
      }
      case 'enrich': {
        const s = st.stores[m.store];
        const it = s && (s.items || []).find((x) => x.uid === m.uid);
        if (it) Object.assign(it, m.patch);
        break;
      }
      case 'history':
        st.history = m;
        break;
      case 'error':
        st.error = m.error;
        break;
      case 'done':
        st.done = true;
        st.searching = false;
        break;
      default:
    }
    scheduleRender();
  }

  /* ---------------- محاسبات نمایش ---------------- */
  function colorPrice(it, key) {
    const c = (it.colors || []).find((x) => x.key === key);
    return c ? c.price || it.price : null;
  }
  function view() {
    const all = [];
    for (const s of Object.values(st.stores)) for (const it of s.items || []) all.push(it);
    const smart = S.smartNameFilter !== false;
    let pool = all.filter((it) => !smart || st.showAll || GOOD[it.match]);
    const hidden = smart && !st.showAll ? all.filter((it) => !GOOD[it.match]) : [];
    const colorMap = new Map();
    for (const it of pool) for (const c of it.colors || []) { const e = colorMap.get(c.key) || { key: c.key, hex: c.hex, n: 0 }; e.n++; colorMap.set(c.key, e); }
    if (st.colorFilter) pool = pool.filter((it) => colorPrice(it, st.colorFilter) != null);
    const priceOf = (it) => (st.colorFilter ? colorPrice(it, st.colorFilter) : it.price);
    const counts = {};
    for (const it of pool) counts[it.store] = (counts[it.store] || 0) + 1;
    let list = st.storeFilter ? pool.filter((it) => it.store === st.storeFilter) : pool;
    list = list.slice().sort((a, b) => (a.available === false) - (b.available === false) || priceOf(a) - priceOf(b));
    const avail = pool.filter((it) => it.available !== false);
    const exact = avail.filter((it) => it.match === 'exact');
    const base = exact.length ? exact : avail.filter((it) => GOOD[it.match]);
    const cheapest = (base.length ? base : avail).slice().sort((a, b) => priceOf(a) - priceOf(b))[0] || null;
    return { all, pool, list, counts, hidden, colors: [...colorMap.values()], priceOf, cheapest };
  }
  function colorAlert(v) {
    const p = st.product;
    if (!p || !p.colorKey) return null;
    const cands = [];
    for (const it of v.all) {
      if (it.match !== 'exact' || it.available === false) continue;
      for (const c of it.colors || []) cands.push({ key: c.key, hex: c.hex, price: c.price || it.price, store: it.store, it });
    }
    for (const c of p.colors || []) if (c.price) cands.push({ key: c.key, hex: c.hex, price: c.price, store: p.hostStore, self: true });
    let sel = null;
    let other = null;
    for (const c of cands) {
      if (c.key === p.colorKey) { if (!sel || c.price < sel.price) sel = c; }
      else if (!other || c.price < other.price) other = c;
    }
    const ref = sel ? sel.price : p.price;
    if (other && ref && other.price < ref * 0.99) return { other, ref, sel };
    return null;
  }

  /* ---------------- رندر ---------------- */
  function scheduleRender() {
    if (!st.open || !panel) return;
    if (renderRaf) return;
    renderRaf = requestAnimationFrame(() => { renderRaf = 0; renderAll(); });
  }
  const swatch = (c) => `<i class="ny-swatch${c.hex === 'conic' ? ' ny-multi' : ''}" style="background:${esc(c.hex === 'conic' ? '#999' : c.hex || '#999')}" title="${esc(c.key || c.name)}"></i>`;
  const money = (v) => esc(T.formatPrice(v, S.currency));
  const storeMeta = (id) => NY.STORE_BY_ID[id] || { name: id || 'این فروشگاه', color: '#888' };

  function renderProd() {
    const el = sec('prod');
    if (!el) return;
    const p = st.product;
    const qs = st.localQueries || [];
    const val = esc(st.query || '');
    if (!p) {
      el.innerHTML = `<div class="ny-empty" style="padding:6px 0 0">محصولی در این صفحه شناسایی نشد؛ نام یا مدل کالا را وارد کنید.</div>
        <div class="ny-search"><input class="ny-input" placeholder="مثلاً: انکر R50i NC" value="${val}" data-input><button class="ny-primary ny-ring" data-act="search">${I.search}<span>جستجو</span></button></div>`;
      return;
    }
    let prof = null;
    try { prof = T.buildProfile(p); } catch (e) { prof = null; }
    const cat = NY.CATEGORIES.find((c) => c.id === p.category);
    const tags = [];
    if (prof && prof.brand) tags.push(`<span class="ny-tag">برند <b>${esc(prof.brand.fa || prof.brand.en)}</b></span>`);
    if (prof && prof.model) tags.push(`<span class="ny-tag ny-model">مدل <b>${esc(prof.model.text)}</b></span>`);
    if (p.color) tags.push(`<span class="ny-tag">${swatch({ hex: p.colorHex, key: p.color })}<b>${esc(p.color)}</b></span>`);
    if (cat) tags.push(`<span class="ny-tag">دسته <b>${esc(cat.short)}</b></span>`);
    el.innerHTML = `
      <div class="ny-prod">
        ${p.image ? `<img class="ny-thumb" src="${esc(p.image)}" alt="" referrerpolicy="no-referrer">` : `<div class="ny-thumb ny-thumb-ph">${I.logo}</div>`}
        <div>
          <div class="ny-ptitle" title="${esc(p.title)}">${esc(prof ? prof.clean : p.title)}</div>
          <div class="ny-tags">${tags.join('')}</div>
          <div class="ny-pprice">قیمت این صفحه: <b>${p.price ? money(p.price) : 'نامشخص'}</b></div>
        </div>
      </div>
      <div class="ny-search"><input class="ny-input" value="${val}" data-input aria-label="عبارت جستجو"><button class="ny-primary ny-ring" data-act="search">${I.search}<span>جستجو</span></button></div>
      ${qs.length > 1 ? `<div class="ny-qs">${qs.map((q) => `<button class="ny-qchip${q === st.query ? ' ny-on' : ''}" data-act="q" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : ''}`;
  }

  function renderCats() {
    const el = sec('cats');
    if (!el) return;
    const detected = (st.product && st.product.category) || (st.plan && st.plan.category);
    const active = st.scope || (S.smartCategoryFilter ? detected : NY.SCOPE_ALL);
    const chips = NY.CATEGORIES.map((c) => `<button class="ny-chip${active === c.id ? ' ny-on' : ''}" data-act="cat" data-cat="${c.id}">${esc(c.short)}${c.id === detected ? '<span class="ny-ai">✦ هوشمند</span>' : ''}</button>`);
    chips.push(`<button class="ny-chip${active === NY.SCOPE_ALL ? ' ny-on' : ''}" data-act="cat" data-cat="${NY.SCOPE_ALL}">همه فروشگاه‌ها</button>`);
    el.innerHTML = `<div class="ny-sec-h"><span>دسته‌بندی کالا</span><span>${detected ? 'تشخیص خودکار: ' + esc((NY.CATEGORIES.find((c) => c.id === detected) || {}).name || '') : ''}</span></div><div class="ny-row">${chips.join('')}</div>`;
  }

  function renderStores(v) {
    const el = sec('stores');
    if (!el) return;
    const ids = st.plan ? st.plan.stores : [];
    if (!ids.length) { el.innerHTML = st.searching ? '<div class="ny-row">' + '<span class="ny-chip ny-skel" style="width:84px"></span>'.repeat(4) + '</div>' : ''; return; }
    const finished = ids.filter((id) => ['done', 'empty', 'error'].includes((st.stores[id] || {}).status)).length;
    const total = Object.values(v.counts).reduce((a, b) => a + b, 0);
    const chips = ids.map((id) => {
      const s = st.stores[id] || { status: 'pending' };
      const m = storeMeta(id);
      const n = v.counts[id] || 0;
      const busy = s.status === 'searching' || s.status === 'retry' || s.status === 'pending';
      const tip = s.status === 'error' ? s.error : s.status === 'retry' ? 'تلاش دوباره با: ' + (s.query || '') : s.status === 'empty' ? 'نتیجه منطبقی نبود' : s.via === 'mcp' ? 'از طریق iran-mcp' : s.query ? 'کوئری: ' + s.query : '';
      const right = busy ? '<span class="ny-spin"></span>' : s.status === 'error' ? '<span class="ny-cnt" style="color:var(--bad)">!</span>' : `<span class="ny-cnt">${fa(n)}</span>`;
      return `<button class="ny-chip ny-store${st.storeFilter === id ? ' ny-on' : ''}" data-st="${esc(s.status)}" data-act="store" data-store="${esc(id)}" title="${esc(tip)}" ${!busy && !n ? 'disabled' : ''}><i class="ny-sdot" style="${s.status === 'done' ? 'background:' + m.color : ''}"></i>${esc(m.name)}${right}</button>`;
    });
    const label = st.done
      ? `${fa(total)} نتیجه از ${fa(ids.length)} فروشگاه${st.storeFilter ? ' · فیلتر: ' + esc(storeMeta(st.storeFilter).name) : ''}`
      : `در حال جستجو… ${fa(finished)} از ${fa(ids.length)} فروشگاه`;
    el.innerHTML = `<div class="ny-sec-h"><span>${label}</span>${st.done ? `<button class="ny-linkbtn" data-act="refresh">${'بروزرسانی'}</button>` : ''}</div>
      <div class="ny-row ny-wrap">${chips.join('')}</div>
      ${st.done ? '' : `<div class="ny-progress"><i style="width:${Math.round((finished / ids.length) * 100)}%"></i></div>`}`;
  }

  function renderBest(v) {
    const el = sec('best');
    if (!el) return;
    const c = v.cheapest;
    if (!c) { el.innerHTML = ''; return; }
    const pp = st.product && st.product.price;
    const price = v.priceOf(c);
    let save = '';
    if (c.isSelf) save = '<span class="ny-save">✓ این صفحه ارزان‌ترین است</span>';
    else if (pp && price < pp) {
      const d = pp - price;
      save = `<span class="ny-save">${money(d)} (${fa(Math.round((d / pp) * 100))}٪) ارزان‌تر از این صفحه</span>`;
    } else if (pp) save = '<span class="ny-save ny-neg">قیمت این صفحه بهتر یا برابر است ✓</span>';
    const m = storeMeta(c.store);
    el.innerHTML = `<a class="ny-best ny-ring" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">
      <div class="ny-l1"><span>ارزان‌ترین پیشنهاد${st.colorFilter ? ' (رنگ ' + esc(st.colorFilter) + ')' : ''}</span>${save}</div>
      <div class="ny-l2"><span class="ny-big">${money(price)}</span><span class="ny-st" style="color:${esc(m.color)}">${esc(m.name)}</span></div>
    </a>`;
  }

  function renderAlert(v) {
    const el = sec('alert');
    if (!el) return;
    const a = colorAlert(v);
    if (!a) { el.innerHTML = ''; return; }
    const m = storeMeta(a.other.store);
    el.innerHTML = `<div class="ny-alert">${I.warn}<div>رنگ ${swatch(a.other)} <b>${esc(a.other.key)}</b> ${a.other.self ? 'در همین صفحه' : 'در <b>' + esc(m.name) + '</b>'} با قیمت <b>${money(a.other.price)}</b> عرضه می‌شود؛ یعنی <b>${money(a.ref - a.other.price)}</b> ارزان‌تر از رنگ انتخابی شما (${esc(st.product.color)}).</div></div>`;
  }

  function renderColors(v) {
    const el = sec('colors');
    if (!el) return;
    if (v.colors.length < 2 && !st.colorFilter) { el.innerHTML = ''; return; }
    const chips = [`<button class="ny-chip${!st.colorFilter ? ' ny-on' : ''}" data-act="color" data-color="">همه رنگ‌ها</button>`]
      .concat(v.colors.sort((a, b) => b.n - a.n).map((c) => `<button class="ny-chip${st.colorFilter === c.key ? ' ny-on' : ''}" data-act="color" data-color="${esc(c.key)}">${swatch(c)}${esc(c.key)}</button>`));
    el.innerHTML = `<div class="ny-sec"><div class="ny-sec-h"><span>فیلتر رنگ</span></div><div class="ny-row">${chips.join('')}</div></div>`;
  }

  function itemHtml(it, v) {
    const m = storeMeta(it.store);
    const price = v.priceOf(it);
    const cheap = v.cheapest && v.cheapest.uid === it.uid;
    const pp = st.product && st.product.price;
    let diff = '';
    if (pp && price && !it.isSelf) {
      const d = Math.round(((price - pp) / pp) * 100);
      if (d) diff = `<span class="ny-diff ${d < 0 ? 'ny-down' : 'ny-up'}">${d < 0 ? '−' : '+'}${fa(Math.abs(d))}٪</span>`;
    }
    const img = it.image
      ? `<img class="ny-img" src="${esc(it.image)}" loading="lazy" referrerpolicy="no-referrer" alt="" data-ph="${esc(m.name.charAt(0))}" data-c="${esc(m.color)}">`
      : `<div class="ny-img ny-img-ph" style="background:${esc(m.color)}">${esc(m.name.charAt(0))}</div>`;
    const badges = [];
    if (cheap) badges.push('<span class="ny-badge ny-cheap">ارزان‌ترین</span>');
    if (it.isSelf) badges.push('<span class="ny-badge ny-self">همین صفحه</span>');
    badges.push(it.match === 'exact' ? '<span class="ny-badge ny-exact">تطابق دقیق</span>' : it.match === 'similar' ? '<span class="ny-badge ny-similar">مشابه</span>' : '<span class="ny-badge ny-weak">احتمالی</span>');
    if (it.available === false) badges.push('<span class="ny-badge">ناموجود</span>');
    if ((st.stores[it.store] || {}).via === 'mcp') badges.push('<span class="ny-badge ny-mcp" title="از طریق iran-mcp">MCP</span>');
    const cols = (it.colors || []).slice(0, 6);
    const colors = cols.length ? `<span class="ny-colors" title="${esc((it.colors || []).map((c) => c.key + (c.price ? ' — ' + T.formatPrice(c.price, S.currency) : '')).join('\n'))}">${cols.map(swatch).join('')}${it.colors.length > 6 ? '+' + fa(it.colors.length - 6) : ''}</span>` : '';
    const offers = it.offers && it.offers.length
      ? `<div class="ny-offers">${st.expanded[it.uid]
        ? it.offers.map((o) => `<a class="ny-offer" href="${esc(o.url)}" target="_blank" rel="noopener noreferrer"><span>${esc(o.seller || 'فروشنده')}${o.available === false ? ' · ناموجود' : ''}</span><b>${money(o.price)}</b></a>`).join('') + `<button class="ny-linkbtn" data-act="offers" data-uid="${esc(it.uid)}">بستن فهرست فروشندگان</button>`
        : `<button class="ny-linkbtn" data-act="offers" data-uid="${esc(it.uid)}">مشاهده ${fa(it.offers.length)} فروشنده در ترب ▾</button>`}</div>`
      : '';
    return `<div class="ny-item${cheap ? ' ny-cheapest' : ''}${it.available === false ? ' ny-na' : ''}">
      <a href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">${img}</a>
      <a class="ny-it" href="${esc(it.url)}" target="_blank" rel="noopener noreferrer">
        <div class="ny-it-t" title="${esc(it.title)}">${esc(it.title)}</div>
        <div class="ny-meta"><span class="ny-sname"><i style="background:${esc(m.color)}"></i>${esc(m.name)}</span>${it.seller ? '<span>· ' + esc(String(it.seller).slice(0, 40)) + '</span>' : ''}${colors}${badges.join('')}</div>
      </a>
      <div class="ny-pr"><b>${money(price)}</b>${it.oldPrice && it.oldPrice > price ? `<s>${money(it.oldPrice)}</s>` : ''}${diff}</div>
      ${offers}
    </div>`;
  }

  function loadingHtml() {
    const busy = st.plan ? st.plan.stores.filter((id) => ['searching', 'retry', 'pending'].includes((st.stores[id] || {}).status)) : [];
    const cur = busy.slice(0, 3).map((id) => storeMeta(id).name).join('، ');
    const blips = [[22, 30], [64, 24], [70, 66], [30, 70], [48, 44]].map(([x, y], i) => `<i class="ny-blip" style="left:${x}%;top:${y}%;background:${['#4f8cff', '#a06bff', '#ff7aa8', '#ffb35c', '#46d3a8'][i]};animation-delay:${(i * 0.33).toFixed(2)}s"></i>`).join('');
    return `<div class="ny-loading">
        <div class="ny-radar ny-anim"><i class="ny-rg"></i><i class="ny-rg r2"></i><i class="ny-ax"></i><i class="ny-ay"></i><i class="ny-sweep"></i><i class="ny-ping"></i>${blips}</div>
        <div class="ny-ltxt">جستجوی هوشمند${st.plan && st.plan.model ? ' مدل <b dir="ltr">' + esc(st.plan.model) + '</b>' : ''}${cur ? '<br>در ' + esc(cur) + '…' : '…'}</div>
      </div>
      <div class="ny-list">${'<div class="ny-skel ny-skrow"><i class="a"></i><i class="b"></i><i class="c"></i></div>'.repeat(3)}</div>`;
  }

  function renderList(v) {
    const el = sec('list');
    if (!el) return;
    if (st.error && !v.list.length) { el.innerHTML = `<div class="ny-empty ny-err">${esc(st.error)}</div>`; return; }
    if (!st.sig) { el.innerHTML = st.product ? '' : '<div class="ny-empty">برای شروع، عبارت جستجو را وارد کنید.</div>'; return; }
    if (!v.list.length) {
      if (!st.done) { el.innerHTML = loadingHtml(); return; }
      const hiddenN = v.hidden.length;
      el.innerHTML = `<div class="ny-empty">${hiddenN ? 'نتیجه‌ای با تطابق دقیق پیدا نشد.' : 'در فروشگاه‌های انتخاب‌شده نتیجه‌ای پیدا نشد.'}<br><small>می‌توانید عبارت کوتاه‌تر یا دسته «همه فروشگاه‌ها» را امتحان کنید.</small></div>`;
      return;
    }
    let html = `<div class="ny-list">${v.list.map((it) => itemHtml(it, v)).join('')}</div>`;
    if (!st.done) html += `<div class="ny-list" style="margin-top:8px"><div class="ny-skel ny-skrow"><i class="a"></i><i class="b"></i><i class="c"></i></div></div>`;
    el.innerHTML = html;
  }

  function renderMore(v) {
    const el = sec('more');
    if (!el) return;
    if (S.smartNameFilter === false) { el.innerHTML = ''; return; }
    if (st.showAll) { el.innerHTML = `<button class="ny-more ny-ring ny-ring-idle" data-act="showall">${I.eye}<span>فقط نتایج منطبق</span></button>`; return; }
    const n = v.hidden.length;
    el.innerHTML = n ? `<button class="ny-more ny-ring ny-ring-idle" data-act="showall">${I.eye}<span>نمایش همه نتایج مشابه (${fa(n)} مورد پنهان با فیلتر نام)</span></button>` : '';
  }

  function chartSvg(points) {
    const ps = points.filter((p) => p.price > 0);
    if (ps.length < 2) return '';
    const W = 400; const H = 124; const px = 10; const py = 14;
    const xs = ps.map((p, i) => (p.t ? p.t : i));
    const x0 = Math.min(...xs); const x1 = Math.max(...xs);
    const vals = ps.map((p) => p.price);
    const lo = Math.min(...vals); const hi = Math.max(...vals);
    const span = hi - lo || hi * 0.04 || 1;
    const X = (i) => px + (W - 2 * px) * ((xs[i] - x0) / (x1 - x0 || 1));
    const Y = (v) => py + (H - 2 * py) * (1 - (v - (lo - span * 0.12)) / (span * 1.24));
    const d = ps.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.price).toFixed(1)}`).join('');
    const area = `${d}L${X(ps.length - 1).toFixed(1)},${H}L${X(0).toFixed(1)},${H}Z`;
    const iMin = vals.indexOf(lo); const iMax = vals.indexOf(hi); const iL = ps.length - 1;
    const grid = [0.25, 0.5, 0.75].map((f) => `<line x1="${px}" x2="${W - px}" y1="${(py + (H - 2 * py) * f).toFixed(1)}" y2="${(py + (H - 2 * py) * f).toFixed(1)}" stroke="var(--line)" stroke-dasharray="3 4"/>`).join('');
    UI._chart = { ps, X: ps.map((p, i) => X(i)), Y: ps.map((p) => Y(p.price)), W };
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" direction="ltr" role="img" aria-label="نمودار قیمت">
      <defs><linearGradient id="nyl" x1="0" x2="1"><stop offset="0" stop-color="#4f8cff"/><stop offset=".55" stop-color="#a06bff"/><stop offset="1" stop-color="#ff7aa8"/></linearGradient>
      <linearGradient id="nya" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8c6dff" stop-opacity=".28"/><stop offset="1" stop-color="#8c6dff" stop-opacity="0"/></linearGradient></defs>
      ${grid}<path d="${area}" fill="url(#nya)"/><path d="${d}" fill="none" stroke="url(#nyl)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
      <circle cx="${X(iMin).toFixed(1)}" cy="${Y(lo).toFixed(1)}" r="3.6" fill="var(--good)"/><circle cx="${X(iMax).toFixed(1)}" cy="${Y(hi).toFixed(1)}" r="3.6" fill="var(--bad)"/>
      <circle cx="${X(iL).toFixed(1)}" cy="${Y(ps[iL].price).toFixed(1)}" r="4.2" fill="var(--surface)" stroke="var(--accent)" stroke-width="2"/>
      <line data-cursor x1="0" x2="0" y1="${py}" y2="${H}" stroke="var(--line2)" opacity="0"/>
    </svg><div class="ny-tip" data-tip></div>`;
  }
  const dateLabel = (p) => (p.t ? new Date(p.t).toLocaleDateString('fa-IR', { month: 'short', day: 'numeric' }) : fa(p.label || ''));

  function renderHist() {
    const el = sec('hist');
    if (!el) return;
    const h = st.history;
    if (!h) { el.innerHTML = st.sig && !st.done ? '<div class="ny-hist ny-skel" style="height:120px;border:0"></div>' : ''; return; }
    if (h.error && !h.points) { el.innerHTML = ''; return; }
    const s = h.stats;
    const month = h.granularity === 'month';
    const watchBtn = `<button class="ny-watch ny-ring ny-ring-idle${h.watched ? ' ny-on' : ''}" data-act="watch">${h.watched ? I.bellOn : I.bell}<span>${h.watched ? 'در حال پایش روزانه' : 'پایش روزانه و اعلان کاهش قیمت'}</span></button>`;
    if (!s || !h.points || h.points.length < 2) {
      el.innerHTML = `<div class="ny-hist"><div class="ny-sec-h"><span>تغییرات قیمت ۳۰ روز گذشته</span></div>
        <div class="ny-ltxt" style="text-align:right">هنوز تاریخچه کافی موجود نیست. قیمت امروز ثبت شد و با فعال‌کردن پایش روزانه، نمودار ۳۰ روزه ساخته می‌شود.</div>
        <div style="margin-top:10px">${watchBtn}</div></div>`;
      return;
    }
    const ch = s.change;
    el.innerHTML = `<div class="ny-hist">
      <div class="ny-sec-h"><span>${month ? 'روند قیمت ماه‌های اخیر' : 'تغییرات قیمت ۳۰ روز گذشته'}</span><span>منبع: ${esc(h.source)}</span></div>
      <div class="ny-stats">
        <div class="ny-stat"><small>${month ? 'تغییر نسبت به ماه قبل' : 'تغییر ۳۰ روزه'}</small><b class="${ch > 0 ? 'ny-up' : ch < 0 ? 'ny-down' : ''}">${ch > 0 ? '▲ ' : ch < 0 ? '▼ ' : ''}${fa(Math.abs(ch))}٪</b></div>
        <div class="ny-stat"><small>کف قیمت</small><b class="ny-down">${money(s.min)}</b></div>
        <div class="ny-stat"><small>سقف قیمت</small><b class="ny-up">${money(s.max)}</b></div>
      </div>
      <div class="ny-chart" data-chart>${chartSvg(h.points)}</div>
      <div class="ny-meta ny-axis" style="justify-content:space-between;margin:2px 0 8px"><span>${esc(dateLabel(h.points[0]))}</span><span>${esc(dateLabel(h.points[h.points.length - 1]))}</span></div>
      ${watchBtn}</div>`;
    const chart = el.querySelector('[data-chart]');
    if (chart) chart.addEventListener('pointermove', onChartMove);
  }
  function onChartMove(e) {
    const c = UI._chart;
    if (!c) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * c.W;
    let bi = 0;
    for (let i = 1; i < c.X.length; i++) if (Math.abs(c.X[i] - x) < Math.abs(c.X[bi] - x)) bi = i;
    const tip = e.currentTarget.querySelector('[data-tip]');
    const cur = e.currentTarget.querySelector('[data-cursor]');
    if (tip) { tip.textContent = dateLabel(c.ps[bi]) + ' — ' + T.formatPrice(c.ps[bi].price, S.currency); tip.style.left = (c.X[bi] / c.W) * 100 + '%'; }
    if (cur) { cur.setAttribute('x1', c.X[bi]); cur.setAttribute('x2', c.X[bi]); cur.setAttribute('opacity', '1'); }
  }

  function renderAll() {
    if (!panel || !st.open) return;
    const v = view();
    renderCats();
    renderStores(v);
    renderBest(v);
    renderAlert(v);
    renderColors(v);
    renderList(v);
    renderMore(v);
    renderHist();
  }

  /* ---------------- رویدادها ---------------- */
  function onKey(e) {
    if (e.key === 'Enter' && e.target.matches('[data-input]')) { e.preventDefault(); runQuery(e.target.value.trim()); }
    e.stopPropagation();
  }
  async function onClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    switch (act) {
      case 'close': UI.close(); break;
      case 'settings': try { chrome.runtime.sendMessage({ type: 'ny:open-options' }); } catch (x) { UI.toast('صفحه را تازه‌سازی کنید'); } break;
      case 'theme': {
        S.theme = S.theme === 'light' ? 'dark' : 'light';
        applyTheme();
        b.innerHTML = S.theme === 'light' ? I.moon : I.sun;
        try {
          const r = await chrome.storage.sync.get(NY.STORAGE.settings);
          await chrome.storage.sync.set({ [NY.STORAGE.settings]: Object.assign({}, r[NY.STORAGE.settings] || {}, { theme: S.theme }) });
        } catch (x) { /* noop */ }
        break;
      }
      case 'search': { const i = panel.querySelector('[data-input]'); runQuery(i ? i.value.trim() : st.query); break; }
      case 'q': runQuery(b.dataset.q); break;
      case 'refresh': startSearch({ query: st.query }); break;
      case 'cat': st.scope = b.dataset.cat; startSearch({ scope: b.dataset.cat, query: st.query }); break;
      case 'store': st.storeFilter = st.storeFilter === b.dataset.store ? null : b.dataset.store; scheduleRender(); break;
      case 'color': st.colorFilter = b.dataset.color || null; scheduleRender(); break;
      case 'showall': st.showAll = !st.showAll; scheduleRender(); break;
      case 'offers': st.expanded[b.dataset.uid] = !st.expanded[b.dataset.uid]; scheduleRender(); break;
      case 'watch': {
        const h = st.history;
        if (!h) break;
        const v = view();
        const p = st.product || {};
        try {
          const r = await chrome.runtime.sendMessage({ type: 'ny:watch-toggle', entry: { key: h.pkey, title: (st.plan && st.plan.clean) || p.title || st.query, titleEn: p.titleEn, brand: p.brand, url: location.href, image: p.image, lastBest: v.cheapest ? v.priceOf(v.cheapest) : p.price } });
          h.watched = !!(r && r.watched);
          UI.toast(h.watched ? 'به فهرست پایش روزانه اضافه شد' : 'از فهرست پایش حذف شد');
          scheduleRender();
        } catch (x) { UI.toast('خطا در ذخیره پایش'); }
        break;
      }
      default:
    }
  }

  /* ---------------- تنظیمات ---------------- */
  UI.applySettings = function (settings) {
    const prev = S;
    S = NY.mergeSettings(settings);
    applyTheme();
    if (panel) { const tb = panel.querySelector('[data-act="theme"]'); if (tb) tb.innerHTML = S.theme === 'light' ? I.moon : I.sun; }
    if (prev.buttonPosition !== S.buttonPosition || prev.currency !== S.currency || prev.autoDetect !== S.autoDetect) {
      if (st.product && S.autoDetect !== false) UI.placeButton(); else if (S.autoDetect === false) removeFab();
    }
    if (st.open) { renderProd(); scheduleRender(); }
  };
  UI.settings = () => S;
})(typeof globalThis !== 'undefined' ? globalThis : self);
