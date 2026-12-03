/*!
 * نرخ‌یاب هوشمند — Service Worker (هماهنگ‌کننده جستجوی پس‌زمینه)
 * هیچ تبی باز نمی‌شود؛ همه درخواست‌ها از همین‌جا ارسال می‌شوند.
 * سازنده: محمد سیدمحمدی
 */
/* global importScripts */
importScripts('../shared/constants.js', '../shared/textkit.js', 'net.js', 'parsers.js', 'stores.js', 'mcp.js', 'history.js');

(function () {
  'use strict';
  const NY = self.NY;
  const T = NY.text;
  const H = NY.history;
  NY.bg = NY.bg || {};
  NY.bg.cachedSettings = NY.mergeSettings(null);

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('timeout'), { name: 'AbortError' })), ms))]);
  const RANK = { exact: 0, similar: 1, weak: 2, accessory: 3 };

  /* ------------------------- فونت وزیرمتن (CSP-Safe) ------------------------- */
  let fontB64Memo = null;
  async function getFontBase64() {
    if (fontB64Memo) return fontB64Memo;
    const urls = [
      chrome.runtime.getURL('fonts/Vazirmatn-wght.woff2'),
      'https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn%5Bwght%5D.woff2'
    ];
    for (const u of urls) {
      try {
        const r = await fetch(u);
        if (!r.ok) continue;
        const buf = await r.arrayBuffer();
        if (buf.byteLength < 20000) continue;
        const bytes = new Uint8Array(buf);
        let bin = '';
        for (let i = 0; i < bytes.length; i += 0x8000) {
          bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        }
        fontB64Memo = btoa(bin);
        return fontB64Memo;
      } catch (e) { /* منبع بعدی */ }
    }
    return null;
  }

  /* ------------------------- تنظیمات ------------------------- */
  async function loadSettings() {
    try {
      const r = await chrome.storage.sync.get(NY.STORAGE.settings);
      NY.bg.cachedSettings = NY.mergeSettings(r[NY.STORAGE.settings]);
    } catch (e) { /* noop */ }
    return NY.bg.cachedSettings;
  }
  loadSettings();
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area === 'sync' && ch[NY.STORAGE.settings]) NY.bg.cachedSettings = NY.mergeSettings(ch[NY.STORAGE.settings].newValue);
    if (area === 'local' && ch[NY.STORAGE.apiKey]) NY.mcp.resetCache();
  });

  /* ------------------------- قوانین هدر (DNR) ------------------------- */
  let rulesChain = Promise.resolve();
  const ensureRules = () => (rulesChain = rulesChain.then(() => NY.net.installHeaderRules()).catch(() => 0));
  const rulesReady = ensureRules();

  /* ------------------------- سند Offscreen برای DOMParser ------------------------- */
  const OFF_URL = 'offscreen/offscreen.html';
  let offCreating = null;
  let offIdle = null;
  async function ensureOffscreen() {
    if (chrome.runtime.getContexts) {
      const ctx = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'], documentUrls: [chrome.runtime.getURL(OFF_URL)] });
      if (ctx.length) return;
    }
    if (!offCreating) {
      offCreating = chrome.offscreen
        .createDocument({ url: OFF_URL, reasons: ['DOM_PARSER'], justification: 'پارس کارت‌های محصول در HTML نتایج جستجوی فروشگاه‌ها' })
        .catch((e) => { if (!/single|already|exist/i.test(String(e && e.message))) throw e; })
        .finally(() => { offCreating = null; });
    }
    await offCreating;
  }
  function scheduleOffscreenClose() {
    clearTimeout(offIdle);
    offIdle = setTimeout(() => { chrome.offscreen.closeDocument().catch(() => {}); }, 90e3);
  }
  NY.bg.parseCards = async function (html, base, unit, limit) {
    try {
      await ensureOffscreen();
      const r = await chrome.runtime.sendMessage({ target: 'offscreen', type: 'parse-cards', html: String(html).slice(0, 3e6), base, unit, limit });
      scheduleOffscreenClose();
      return (r && r.items) || [];
    } catch (e) {
      console.warn('[NerkhYaab] offscreen parse failed', e);
      return [];
    }
  };

  /* ------------------------- ابزارها ------------------------- */
  function errText(e) {
    if (!e) return 'خطای نامشخص';
    if (e.name === 'AbortError' || /timeout/i.test(e.message)) return 'پاسخ نداد (مهلت تمام شد)';
    if (e.status === 403) return 'دسترسی رد شد (فایروال فروشگاه)';
    if (e.status === 418) return 'چالش امنیتی کوکی (یک‌بار سایت را باز کنید)';
    if (e.status === 429) return 'محدودیت تعداد درخواست';
    if (e.status === 404) return 'یافت نشد';
    if (e.status >= 500) return 'خطای سرور فروشگاه (' + e.status + ')';
    if (e instanceof TypeError) return 'خطای شبکه یا CORS';
    return String(e.message || e).slice(0, 120);
  }
  const isHardError = (e) => e && (e.name === 'AbortError' || e instanceof TypeError || e.status === 403 || e.status === 418 || e.status === 429 || e.status >= 500);

  async function pool(list, n, fn) {
    const q = list.slice();
    const workers = Array.from({ length: Math.min(n, q.length) }, async () => {
      while (q.length) await fn(q.shift());
    });
    await Promise.all(workers);
  }

  const normUrl = (u) => {
    try {
      const x = new URL(u);
      return (x.hostname.replace(/^www\./, '') + decodeURIComponent(x.pathname)).replace(/\/+$/, '').toLowerCase();
    } catch (e) { return String(u || ''); }
  };

  /* ------------------------- امتیازدهی و یکسان‌سازی نتایج ------------------------- */
  function prepareItems(items, store, prof, product, query) {
    const pageStore = NY.storeForHost(product.host);
    const pageUrl = product.url ? normUrl(product.url) : '';
    const out = [];
    for (const it of items || []) {
      if (!it || !it.title || !(it.price > 0)) continue;
      const sc = T.score(prof, it.title, it.titleEn);
      const item = Object.assign({}, it, {
        store: store.id,
        score: sc.score,
        match: sc.match,
        reasons: sc.reasons,
        query,
        uid: store.id + ':' + T.hash(it.url || it.id || it.title)
      });
      if (!item.colors || !item.colors.length) item.colors = T.colorsInText(it.title + ' ' + (it.titleEn || ''));
      if (pageStore && pageStore.id === store.id && ((product.storeItemId && String(product.storeItemId) === String(it.id)) || (pageUrl && it.url && normUrl(it.url) === pageUrl))) item.isSelf = true;
      out.push(item);
    }
    return out;
  }

  /** جستجو در یک فروشگاه: MCP ← مستقیم؛ تا ۳ کوئری (کوتاه‌تر/کد مدل) تا رسیدن به نتیجه منطبق */
  async function searchStore(store, prof, product, opts, onRetry, ctl) {
    const adapter = NY.adapters[store.id];
    const queries = prof.queries.slice(0, 3);
    const found = new Map();
    let via = 'direct';
    let used = queries[0];
    let lastErr = null;
    let anyOk = false;
    for (let i = 0; i < queries.length; i++) {
      if (ctl.cancelled) break;
      const q = queries[i];
      if (i > 0) onRetry(q, i);
      let items = null;
      if (opts.useMcp && store.mcp) {
        try {
          items = await NY.mcp.search(store, q);
          if (items && items.length) { via = 'mcp'; anyOk = true; }
        } catch (e) { items = null; }
      }
      if (!items || !items.length) {
        if (!adapter || !adapter.search) { lastErr = new Error('آداپتور تعریف نشده'); break; }
        try {
          items = await adapter.search(q, { limit: opts.limit * 2, profile: prof });
          via = 'direct';
          anyOk = true;
        } catch (e) {
          lastErr = e;
          if (isHardError(e)) break;
          items = [];
        }
      }
      for (const it of prepareItems(items, store, prof, product, q)) {
        const k = it.url || it.uid;
        if (!found.has(k) || found.get(k).score < it.score) found.set(k, it);
      }
      used = q;
      if ([...found.values()].some((x) => x.match === 'exact' || x.match === 'similar')) break;
    }
    if (!found.size && lastErr && !anyOk) throw lastErr;
    let list = [...found.values()].sort((a, b) => RANK[a.match] - RANK[b.match] || (a.available === false) - (b.available === false) || a.price - b.price);
    const accessories = list.filter((x) => x.match === 'accessory').length;
    if (opts.smartNameFilter) list = list.filter((x) => x.match !== 'accessory');
    const good = list.filter((x) => x.match === 'exact' || x.match === 'similar').slice(0, opts.limit);
    const rest = list.filter((x) => !(x.match === 'exact' || x.match === 'similar')).slice(0, opts.limit);
    return { items: good.concat(rest), via, query: used, accessories };
  }

  /** غنی‌سازی: رنگ‌ها و قیمت هر رنگ از API جزئیات + فروشندگان ترب */
  async function enrichStore(store, items, post, ctl) {
    const ad = NY.adapters[store.id];
    if (!ad) return;
    const top = items.filter((x) => x.match === 'exact' || x.match === 'similar').slice(0, 2);
    for (let i = 0; i < top.length; i++) {
      const it = top[i];
      if (ctl.cancelled) return;
      const patch = {};
      if (ad.details && it.id) {
        try {
          const d = await withTimeout(ad.details(it), 12000);
          if (d) {
            if (d.colors && d.colors.length) patch.colors = d.colors;
            if (d.titleEn && !it.titleEn) patch.titleEn = d.titleEn;
            if (d.minLastMonth) patch.minLastMonth = d.minLastMonth;
          }
        } catch (e) { /* اختیاری */ }
      }
      if (store.id === 'torob' && ad.offers && it.prk && i === 0) {
        try {
          const offers = await withTimeout(ad.offers(it, 10), 12000);
          if (offers && offers.length) patch.offers = offers.map((o) => Object.assign(o, { colors: T.colorsInText(o.title) })).sort((a, b) => a.price - b.price);
        } catch (e) { /* اختیاری */ }
      }
      if (Object.keys(patch).length) {
        Object.assign(it, patch);
        post({ type: 'enrich', store: store.id, uid: it.uid, patch });
      }
    }
  }

  /** تاریخچه قیمت: API فروشگاه‌ها (دیجی‌کالا ← زومیت ← ایمالز ← ترب) یا پایش روزانه محلی */
  async function buildHistory(product, prof, pkey, results) {
    const exact = Object.values(results).flat().filter((x) => x.match === 'exact' && x.available !== false && x.price);
    const best = exact.length ? Math.min(...exact.map((x) => x.price)) : null;
    const entry = await H.record(pkey, { title: prof.clean || product.title, image: product.image, pagePrice: product.price, bestPrice: best });
    const localPts = H.localPoints(entry);
    const cands = [];
    const pageStore = NY.storeForHost(product.host);
    if (pageStore && pageStore.id === 'digikala' && product.storeItemId) cands.push(['digikala', { id: product.storeItemId, title: product.title, url: product.url }]);
    if (pageStore && pageStore.id === 'torob' && product.prk) cands.push(['torob', { prk: product.prk, title: product.title, url: product.url }]);
    const top = (id) => (results[id] || []).find((x) => x.match === 'exact') || (results[id] || []).find((x) => x.match === 'similar');
    for (const id of ['digikala', 'zoomit', 'emalls', 'torob']) { const t = top(id); if (t) cands.push([id, t]); }
    let remote = null;
    for (const [id, item] of cands) {
      const ad = NY.adapters[id];
      if (!ad || !ad.history) continue;
      try {
        const h = await withTimeout(ad.history(item), 12000);
        if (h && h.points && h.points.length >= 2) { remote = Object.assign(h, { store: id, itemTitle: item.title, url: item.url }); break; }
      } catch (e) { /* منبع بعدی */ }
    }
    let points;
    let stats;
    if (remote && remote.granularity === 'month') {
      points = remote.points.slice(-6);
      stats = H.stats(remote.points.slice(-2), 62);
      if (stats) { stats.min = Math.min(...points.map((p) => p.price)); stats.max = Math.max(...points.map((p) => p.price)); }
    } else {
      stats = H.stats(remote ? remote.points : localPts, 30);
      points = stats ? stats.points : [];
    }
    return {
      pkey,
      source: remote ? remote.source : 'پایش روزانه افزونه',
      sourceStore: remote ? remote.store : null,
      granularity: remote ? remote.granularity : 'day',
      points,
      stats,
      localCount: localPts.length,
      watched: await H.isWatched(pkey)
    };
  }

  /* ------------------------- جستجوی اصلی (Port) ------------------------- */
  async function runSearch(port, msg, ctl) {
    const settings = await loadSettings();
    await rulesReady;
    const post = (m) => {
      if (ctl.cancelled) return;
      try { port.postMessage(Object.assign({ reqId: msg.reqId }, m)); } catch (e) { ctl.cancelled = true; }
    };
    const product = msg.product || {};
    const baseProf = T.buildProfile(product);
    let prof = baseProf;
    const custom = (msg.query || '').trim();
    if (custom && custom !== baseProf.queries[0]) {
      prof = T.buildProfile({ title: custom, brand: product.brand });
      prof.queries = [custom].concat(prof.queries.filter((q) => q !== custom)).slice(0, 4);
    }
    const hostStore = NY.storeForHost(product.host);
    const cat = msg.category || product.category || T.detectCategory({ title: product.title, titleEn: product.titleEn, breadcrumbs: product.breadcrumbs, hostCats: hostStore && hostStore.cats }).id;
    const scope = msg.scope || (settings.smartCategoryFilter ? cat : NY.SCOPE_ALL);
    const stores = NY.storesForScope(scope).filter((s) => settings.enabledStores[s.id] !== false);
    const pkey = T.productKey(baseProf);
    post({
      type: 'plan', stores: stores.map((s) => s.id), scope, category: cat, queries: prof.queries, pkey,
      model: prof.model ? prof.model.text : null,
      brand: prof.brand ? prof.brand.fa || prof.brand.en : null,
      clean: prof.clean
    });
    const opts = {
      useMcp: settings.mcpEnabled && !!(await NY.mcp.key()),
      limit: Math.max(3, Math.min(20, +settings.maxPerStore || 8)),
      smartNameFilter: settings.smartNameFilter !== false
    };
    const results = {};
    const enrichJobs = [];
    await pool(stores, 6, async (store) => {
      if (ctl.cancelled) return;
      post({ type: 'status', store: store.id, status: 'searching' });
      const t0 = Date.now();
      try {
        const r = await searchStore(store, prof, product, opts, (q) => post({ type: 'status', store: store.id, status: 'retry', query: q }), ctl);
        results[store.id] = r.items;
        post({ type: 'results', store: store.id, items: r.items, via: r.via, query: r.query, accessories: r.accessories, ms: Date.now() - t0 });
        enrichJobs.push(enrichStore(store, r.items, post, ctl));
      } catch (e) {
        post({ type: 'status', store: store.id, status: 'error', error: errText(e), ms: Date.now() - t0 });
      }
    });
    await Promise.allSettled(enrichJobs);
    if (!ctl.cancelled) {
      try { post(Object.assign({ type: 'history' }, await buildHistory(product, baseProf, pkey, results))); }
      catch (e) { post({ type: 'history', error: errText(e), pkey }); }
    }
    post({ type: 'done' });
  }

  chrome.runtime.onConnect.addListener((port) => {
    if (port.name !== 'ny-search') return;
    let current = null;
    port.onMessage.addListener((msg) => {
      if (!msg) return;
      if (msg.type === 'search') {
        if (current) current.cancelled = true;
        const ctl = (current = { cancelled: false });
        runSearch(port, msg, ctl).catch((e) => {
          try { port.postMessage({ reqId: msg.reqId, type: 'error', error: errText(e) }); port.postMessage({ reqId: msg.reqId, type: 'done' }); } catch (x) { /* port closed */ }
        });
      } else if (msg.type === 'cancel' && current) current.cancelled = true;
    });
    port.onDisconnect.addListener(() => { if (current) current.cancelled = true; });
  });

  /* ------------------------- اطلاعات دقیق صفحه در سایت‌های SPA ------------------------- */
  async function pageEnrich(url) {
    await rulesReady;
    let u;
    try { u = new URL(url); } catch (e) { return null; }
    const host = u.hostname.replace(/^www\./, '');
    if (/digikala\.com$/.test(host)) {
      const m = u.pathname.match(/dkp-(\d+)/);
      if (!m) return null;
      const p = await NY.adapters.digikala.productRaw(m[1]);
      if (!p) return null;
      const v = p.default_variant || {};
      const price = T.toToman(T.parseNumber(v.price && v.price.selling_price), 'rial');
      const colors = [];
      for (const x of p.variants || []) {
        const c = x.color;
        const pr = T.toToman(T.parseNumber(x.price && x.price.selling_price), 'rial');
        if (c && pr) {
          const ci = T.colorInfo(c.title, c.hex_code);
          if (ci && !colors.some((k) => k.name === ci.name)) colors.push(Object.assign(ci, { price: pr }));
        }
      }
      return {
        title: p.title_fa || p.title_en,
        titleEn: p.title_en,
        price: price || null,
        image: ((p.images && p.images.main && p.images.main.url) || []).find((x) => /^https:/.test(x)) || null,
        brand: p.brand && (p.brand.title_fa || p.brand.title_en),
        breadcrumbs: (p.breadcrumb || []).map((b) => b.title).filter(Boolean),
        category: p.category && (p.category.title_fa || p.category.title),
        available: p.status === 'marketable',
        colors,
        defaultColor: v.color ? v.color.title : null,
        storeItemId: String(p.id)
      };
    }
    if (/torob\.com$/.test(host)) {
      const m = u.pathname.match(/\/p\/([^/]+)/);
      if (!m) return null;
      const prk = decodeURIComponent(m[1]);
      let r = null;
      for (const p of ['details', 'details-log-click']) {
        try { r = await NY.net.fetch(`https://api.torob.com/v4/base-product/${p}/?${NY.net.qs({ prk, source: 'next_desktop' })}`, { type: 'json' }); if (r) break; } catch (e) { /* next */ }
      }
      if (!r) return null;
      return {
        title: r.name1 || r.name2,
        titleEn: r.name2,
        price: T.parseNumber(r.price) || null,
        image: r.image_url || (r.media_urls && r.media_urls[0] && (r.media_urls[0].url || r.media_urls[0])) || null,
        breadcrumbs: (r.breadcrumbs || []).map((b) => b.title || b.name).filter(Boolean),
        prk
      };
    }
    return null;
  }

  /* ------------------------- پیام‌ها ------------------------- */
  function contentFiles() {
    const cs = chrome.runtime.getManifest().content_scripts || [];
    return (cs[0] && cs[0].js) || [];
  }
  async function sendToTab(tabId, msg) {
    try {
      return await chrome.tabs.sendMessage(tabId, msg);
    } catch (e) {
      try {
        await chrome.scripting.executeScript({ target: { tabId }, files: contentFiles() });
        await sleep(250);
        return await chrome.tabs.sendMessage(tabId, msg);
      } catch (e2) {
        return { ok: false, error: 'این صفحه اجازه اجرای افزونه را نمی‌دهد' };
      }
    }
  }

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || msg.target === 'offscreen') return false;
    const reply = (p) => Promise.resolve(p).then((v) => sendResponse(v), (e) => sendResponse({ ok: false, error: errText(e) }));
    switch (msg.type) {
      case 'ny:get-font':
        reply(getFontBase64().then((b64) => ({ ok: !!b64, b64 })));
        return true;
      case 'ny:get-settings':
        reply(loadSettings());
        return true;
      case 'ny:page-enrich':
        reply(withTimeout(pageEnrich(msg.url), 15000).catch(() => null));
        return true;
      case 'ny:history-get':
        reply(H.get(msg.pkey));
        return true;
      case 'ny:history-clear':
        reply(H.clear().then(() => ({ ok: true })));
        return true;
      case 'ny:history-size':
        reply(H.size());
        return true;
      case 'ny:watch-toggle':
        reply(H.watchToggle(msg.entry).then((watched) => ({ ok: true, watched })));
        return true;
      case 'ny:watch-list':
        reply(H.watchList());
        return true;
      case 'ny:watch-remove':
        reply(H.watchList().then((l) => (l.some((w) => w.key === msg.key) ? H.watchToggle({ key: msg.key }) : false)).then(() => ({ ok: true })));
        return true;
      case 'ny:run-monitor':
        reply(dailyMonitor(true).then((n) => ({ ok: true, checked: n })));
        return true;
      case 'ny:mcp-test':
        reply(NY.mcp.test(msg.key).then((r) => r, (e) => ({ ok: false, error: e.code === 'no-key' ? 'کلید وارد نشده' : errText(e) })));
        return true;
      case 'ny:mcp-reset':
        reply(NY.mcp.resetCache().then(() => ({ ok: true })));
        return true;
      case 'ny:open-options':
        chrome.runtime.openOptionsPage();
        sendResponse({ ok: true });
        return false;
      case 'ny:ensure-content':
        reply(sendToTab(msg.tabId, { type: 'ny:ping' }));
        return true;
      case 'ny:open-in-tab':
        reply(sendToTab(msg.tabId, { type: msg.action || 'ny:open-panel', query: msg.query }));
        return true;
      case 'ny:badge':
        if (sender.tab && sender.tab.id != null) {
          chrome.action.setBadgeBackgroundColor({ tabId: sender.tab.id, color: '#7c5cff' }).catch(() => {});
          chrome.action.setBadgeText({ tabId: sender.tab.id, text: msg.detected ? '✓' : '' }).catch(() => {});
          chrome.action.setTitle({ tabId: sender.tab.id, title: msg.detected ? 'نرخ‌یاب هوشمند — محصول شناسایی شد' : 'نرخ‌یاب هوشمند' }).catch(() => {});
        }
        sendResponse({ ok: true });
        return false;
      default:
        return false;
    }
  });

  /* ------------------------- میانبر Alt+Shift+M ------------------------- */
  chrome.commands.onCommand.addListener(async (cmd, tab) => {
    if (cmd !== 'toggle-panel') return;
    if (!tab || tab.id == null) tab = (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
    if (tab && tab.id != null) sendToTab(tab.id, { type: 'ny:toggle-panel' });
  });

  /* ------------------------- پایش روزانه + اعلان کاهش قیمت ------------------------- */
  async function dailyMonitor(force) {
    const s = await loadSettings();
    if (!s.dailyMonitor && !force) return 0;
    await rulesReady;
    const list = await H.watchList();
    const useMcp = s.mcpEnabled && !!(await NY.mcp.key());
    let n = 0;
    for (const w of list.slice(0, 15)) {
      try {
        const prof = T.buildProfile({ title: w.title, titleEn: w.titleEn, brand: w.brand });
        const prices = [];
        for (const id of ['digikala', 'torob']) {
          if (s.enabledStores[id] === false) continue;
          try {
            const r = await searchStore(NY.STORE_BY_ID[id], prof, {}, { useMcp, limit: 6, smartNameFilter: true }, () => {}, { cancelled: false });
            const ps = r.items.filter((x) => x.match === 'exact' && x.available !== false).map((x) => x.price);
            if (ps.length) prices.push(Math.min(...ps));
          } catch (e) { /* فروشگاه بعدی */ }
        }
        n++;
        if (!prices.length) continue;
        const best = Math.min(...prices);
        await H.record(w.key, { title: w.title, image: w.image, bestPrice: best });
        if (s.notifyDrops && w.lastBest && best <= w.lastBest * 0.97) {
          const pct = Math.round(((w.lastBest - best) / w.lastBest) * 100);
          chrome.notifications.create('ny-drop:' + w.key, {
            type: 'basic',
            iconUrl: chrome.runtime.getURL('icons/icon128.png'),
            title: 'کاهش قیمت ' + T.toFaDigits(pct) + '٪ — نرخ‌یاب هوشمند',
            message: (w.title || '').slice(0, 80) + '\n' + T.formatPrice(best, s.currency),
            priority: 1
          });
        }
        await H.watchUpdate(w.key, { lastBest: best, lastCheck: Date.now() });
        await sleep(800);
      } catch (e) { /* مورد بعدی */ }
    }
    return n;
  }
  chrome.notifications.onClicked.addListener(async (id) => {
    if (!id.startsWith('ny-drop:')) return;
    const w = (await H.watchList()).find((x) => x.key === id.slice(8));
    if (w && w.url) chrome.tabs.create({ url: w.url });
    chrome.notifications.clear(id);
  });
  chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'ny-daily') dailyMonitor(false); });

  /* ------------------------- نصب و راه‌اندازی ------------------------- */
  chrome.runtime.onInstalled.addListener((d) => {
    ensureRules();
    chrome.alarms.create('ny-daily', { delayInMinutes: 15, periodInMinutes: 24 * 60 });
    if (d.reason === 'install') chrome.runtime.openOptionsPage();
  });
  chrome.runtime.onStartup.addListener(() => {
    ensureRules();
    chrome.alarms.get('ny-daily').then((a) => { if (!a) chrome.alarms.create('ny-daily', { delayInMinutes: 15, periodInMinutes: 24 * 60 }); });
  });
})();
