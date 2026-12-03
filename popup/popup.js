/*!
 * نرخ‌یاب هوشمند — پاپ‌آپ سریع
 * سازنده: محمد سیدمحمدی
 */
(async function () {
  'use strict';
  const NY = globalThis.NY;
  const T = NY.text;
  const $ = (id) => document.getElementById(id);
  let settings = NY.mergeSettings(null);
  let tab = null;

  async function loadSettings() {
    const r = await chrome.storage.sync.get(NY.STORAGE.settings);
    settings = NY.mergeSettings(r[NY.STORAGE.settings]);
    document.documentElement.dataset.theme = settings.theme === 'light' ? 'light' : 'dark';
    $('autoDetect').checked = !!settings.autoDetect;
    $('darkTheme').checked = settings.theme !== 'light';
  }
  async function save(patch) {
    const r = await chrome.storage.sync.get(NY.STORAGE.settings);
    const next = Object.assign({}, r[NY.STORAGE.settings] || {}, patch);
    await chrome.storage.sync.set({ [NY.STORAGE.settings]: next });
    settings = NY.mergeSettings(next);
  }

  const restricted = (u) => !u || /^(chrome|edge|about|chrome-extension|devtools|view-source):/i.test(u) || /chromewebstore\.google\.com|chrome\.google\.com\/webstore/i.test(u);

  async function askTab(msg) {
    try { return await chrome.tabs.sendMessage(tab.id, msg); } catch (e) {
      const r = await chrome.runtime.sendMessage({ type: 'ny:ensure-content', tabId: tab.id });
      if (!r || r.ok === false) throw new Error('inject');
      return await chrome.tabs.sendMessage(tab.id, msg);
    }
  }

  function setStatus(kind, text) {
    $('status').className = 'status ' + kind;
    $('stText').textContent = text;
  }

  async function inspect() {
    [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || restricted(tab.url)) {
      setStatus('bad', 'این صفحه توسط مرورگر محافظت می‌شود و قابل بررسی نیست.');
      $('openPanel').disabled = true;
      return;
    }
    try {
      const r = await askTab({ type: 'ny:get-product' });
      if (r && r.detected && r.product) {
        const p = r.product;
        setStatus('ok', 'محصول شناسایی شد');
        $('prod').hidden = false;
        $('pTitle').textContent = T.cleanTitle(p.title);
        $('pTitle').title = p.title;
        if (p.image) $('pImg').src = p.image; else $('pImg').style.display = 'none';
        $('pPrice').textContent = p.price ? T.formatPrice(p.price, settings.currency) : 'قیمت نامشخص';
        const c = NY.CATEGORIES.find((x) => x.id === p.category);
        $('pCat').textContent = c ? '· ' + c.name : '';
      } else {
        setStatus('no', 'محصولی در این صفحه شناسایی نشد؛ می‌توانید جستجوی دستی کنید.');
      }
    } catch (e) {
      setStatus('bad', 'برای فعال شدن افزونه، صفحه را یک‌بار تازه‌سازی کنید.');
    }
  }

  async function openInTab(query) {
    if (!tab || restricted(tab.url)) return;
    try {
      await askTab({ type: 'ny:open-panel', query: query || undefined });
      window.close();
    } catch (e) {
      setStatus('bad', 'باز کردن پنجره در این صفحه ممکن نشد.');
    }
  }

  $('openPanel').addEventListener('click', () => openInTab());
  $('quick').addEventListener('submit', (e) => { e.preventDefault(); const q = $('q').value.trim(); if (q) openInTab(q); });
  $('openOptions').addEventListener('click', () => chrome.runtime.openOptionsPage());
  $('shortcuts').addEventListener('click', (e) => { e.preventDefault(); chrome.tabs.create({ url: 'chrome://extensions/shortcuts' }); });
  $('autoDetect').addEventListener('change', (e) => save({ autoDetect: e.target.checked }));
  $('darkTheme').addEventListener('change', async (e) => {
    await save({ theme: e.target.checked ? 'dark' : 'light' });
    document.documentElement.dataset.theme = settings.theme === 'light' ? 'light' : 'dark';
  });
  $('ver').textContent = 'نسخه ' + T.toFaDigits(chrome.runtime.getManifest().version);

  await loadSettings();
  inspect();
})();
