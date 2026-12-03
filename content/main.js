/*!
 * نرخ‌یاب هوشمند — راه‌انداز اسکریپت محتوا
 * تشخیص خودکار، پشتیبانی SPA (Navigation API + پایش URL)، پیام‌ها و میانبر Alt+Shift+M
 * سازنده: محمد سیدمحمدی
 */
(function () {
  'use strict';
  if (window.__nerkhyaabMain) return;
  if (!(document.documentElement instanceof HTMLHtmlElement)) return;
  window.__nerkhyaabMain = true;

  const NY = globalThis.NY;
  const UI = NY.ui;
  const D = NY.detect;
  let S = NY.mergeSettings(null);
  let product = null;
  let lastKey = null;
  let lastLoc = location.pathname + location.search;
  let detecting = null;
  let timer = null;

  const alive = () => { try { return !!chrome.runtime.id; } catch (e) { return false; } };
  function badge(on) { if (alive()) chrome.runtime.sendMessage({ type: 'ny:badge', detected: !!on }).catch(() => {}); }

  async function loadSettings() {
    try {
      const r = await chrome.storage.sync.get(NY.STORAGE.settings);
      S = NY.mergeSettings(r[NY.STORAGE.settings]);
    } catch (e) { /* پیش‌فرض */ }
    UI.applySettings(S);
  }

  /** اجرای تشخیص (هم‌زمان فقط یک‌بار) */
  function detect() {
    if (detecting) return detecting;
    detecting = (async () => {
      try {
        const p = await D.run();
        if (p && D.isProduct(p)) {
          const key = p.url + '|' + p.title + '|' + p.price + '|' + p.color;
          if (key !== lastKey) {
            lastKey = key;
            product = p;
            UI.setProduct(p, D.els);
            badge(true);
          } else UI.ensurePlacement();
          return p;
        }
        return null;
      } catch (e) {
        return null;
      } finally {
        setTimeout(() => { detecting = null; }, 0);
      }
    })();
    return detecting;
  }

  /** تلاش‌های پشت‌سرهم برای صفحات SPA که محتوا را دیرتر می‌سازند */
  function scheduleDetect(delays) {
    clearTimeout(timer);
    let i = 0;
    const step = async () => {
      const p = await detect();
      if ((!p || !p.price) && i < delays.length) timer = setTimeout(step, delays[i++]);
    };
    timer = setTimeout(step, delays[i++] || 0);
  }

  function onLocationChange() {
    const loc = location.pathname + location.search;
    if (loc === lastLoc) return;
    lastLoc = loc;
    lastKey = null;
    product = null;
    UI.clearProduct();
    badge(false);
    if (S.autoDetect !== false || UI.isOpen()) scheduleDetect([450, 1200, 2500, 4500, 8000]);
  }

  async function ensureProductForManual() {
    if (product) return product;
    const p = await detect();
    if (p) return p;
    const last = D.last;
    if (last && last.title && last.confidence >= 35) {
      product = last;
      UI.setProduct(last, D.els);
      return last;
    }
    return null;
  }
  async function toggle() {
    if (!UI.isOpen()) await ensureProductForManual();
    UI.toggle({});
  }

  /* ---------- پیام‌ها از پاپ‌آپ و Service Worker ---------- */
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || typeof msg.type !== 'string') return false;
    switch (msg.type) {
      case 'ny:ping':
        sendResponse({ ok: true });
        return false;
      case 'ny:get-product':
        (async () => {
          const p = product || (await detect());
          sendResponse({ ok: true, detected: !!p, product: p, open: UI.isOpen(), url: location.href, title: document.title });
        })();
        return true;
      case 'ny:toggle-panel':
        toggle().then(() => sendResponse({ ok: true }));
        return true;
      case 'ny:open-panel':
        (async () => {
          await ensureProductForManual();
          await UI.open({ query: msg.query });
          sendResponse({ ok: true });
        })();
        return true;
      default:
        return false;
    }
  });

  /* ---------- میانبر پشتیبان (اگر میانبر کروم تنظیم نشده باشد) ---------- */
  window.addEventListener('keydown', (e) => {
    if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyM') {
      e.preventDefault();
      toggle();
    }
  }, true);

  /* ---------- تغییر تنظیمات ---------- */
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area !== 'sync' || !ch[NY.STORAGE.settings]) return;
    const prevAuto = S.autoDetect;
    S = NY.mergeSettings(ch[NY.STORAGE.settings].newValue);
    UI.applySettings(S);
    if (S.autoDetect && !prevAuto) scheduleDetect([0, 1500]);
    if (!S.autoDetect && prevAuto && !UI.isOpen()) badge(false);
  });

  /* ---------- پشتیبانی SPA ---------- */
  if (window.navigation && typeof window.navigation.addEventListener === 'function') {
    window.navigation.addEventListener('navigatesuccess', () => setTimeout(onLocationChange, 60));
  }
  window.addEventListener('popstate', () => setTimeout(onLocationChange, 60));
  setInterval(() => {
    if (!alive()) return;
    onLocationChange();
    if (product) UI.ensurePlacement();
  }, 1000);
  const titleEl = document.querySelector('head > title');
  if (titleEl) {
    new MutationObserver(() => {
      onLocationChange();
      if (!product && S.autoDetect !== false) scheduleDetect([700, 2000]);
    }).observe(titleEl, { childList: true, characterData: true, subtree: true });
  }

  loadSettings().then(() => {
    if (S.autoDetect !== false) scheduleDetect([0, 900, 2200, 4500, 8000]);
  });
})();
