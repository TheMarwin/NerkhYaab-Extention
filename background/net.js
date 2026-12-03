/*!
 * نرخ‌یاب هوشمند — لایه شبکه پس‌زمینه
 * - قوانین declarativeNetRequest برای جایگزینی Origin/Referer/Accept-Language
 * - fetch با کوکی واقعی مرورگر (credentials: 'include')، تایم‌اوت و پراکسی اختیاری
 * سازنده: محمد سیدمحمدی
 */
(function (g) {
  'use strict';
  const NY = g.NY;
  const N = (NY.net = {});
  const RULE_BASE = 1000;
  const ACCEPT_LANG = 'fa-IR,fa;q=0.9,en-US;q=0.6,en;q=0.5';

  function ruleFor(store, idx, referer) {
    return {
      id: RULE_BASE + idx,
      priority: 1,
      action: {
        type: 'modifyHeaders',
        requestHeaders: [
          { header: 'origin', operation: 'set', value: store.origin },
          { header: 'referer', operation: 'set', value: referer || store.origin + '/' },
          { header: 'accept-language', operation: 'set', value: ACCEPT_LANG }
        ]
      },
      condition: {
        requestDomains: store.domains,
        // فقط درخواست‌های بدون تب (Service Worker افزونه) — ترافیک عادی کاربر دست نمی‌خورد
        tabIds: [chrome.tabs.TAB_ID_NONE],
        resourceTypes: ['xmlhttprequest', 'other']
      }
    };
  }

  /** نصب/به‌روزرسانی قوانین هدر برای همه فروشگاه‌ها (Session rules) */
  N.installHeaderRules = async function () {
    try {
      const rules = NY.STORES.map((s, i) => ruleFor(s, i));
      const existing = await chrome.declarativeNetRequest.getSessionRules();
      await chrome.declarativeNetRequest.updateSessionRules({
        removeRuleIds: existing.map((r) => r.id),
        addRules: rules
      });
      return rules.length;
    } catch (e) {
      console.warn('[NerkhYaab] DNR install failed', e);
      return 0;
    }
  };

  /** تنظیم Referer اختصاصی برای یک درخواست (مثلاً ایمالز که Referer باید آدرس صفحه جستجو باشد) */
  const refererLocks = {};
  N.withReferer = async function (storeId, referer, fn) {
    const idx = NY.STORES.findIndex((s) => s.id === storeId);
    if (idx < 0) return fn();
    const prev = refererLocks[storeId] || Promise.resolve();
    let release;
    refererLocks[storeId] = new Promise((r) => (release = r));
    await prev;
    const store = NY.STORES[idx];
    try {
      await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [RULE_BASE + idx], addRules: [ruleFor(store, idx, encodeURI(decodeURI(referer)))] });
      return await fn();
    } finally {
      try { await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [RULE_BASE + idx], addRules: [ruleFor(store, idx)] }); } catch (e) { /* ignore */ }
      release();
    }
  };

  function proxied(proxyUrl, url) {
    if (!proxyUrl) return url;
    return proxyUrl.includes('{url}') ? proxyUrl.replace('{url}', encodeURIComponent(url)) : proxyUrl + encodeURIComponent(url);
  }

  /**
   * درخواست شبکه با کوکی‌های واقعی مرورگر.
   * opt: {method, body, headers, type: 'json'|'html'|'text'|'auto', timeout, credentials}
   */
  N.fetch = async function (url, opt) {
    opt = opt || {};
    const settings = (NY.bg && NY.bg.cachedSettings) || NY.DEFAULT_SETTINGS;
    const timeout = opt.timeout || 13000;
    const type = opt.type || 'auto';
    const headers = Object.assign(
      { Accept: type === 'html' ? 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8' : 'application/json, text/plain, */*' },
      opt.headers || {}
    );
    const init = {
      method: opt.method || 'GET',
      headers,
      body: opt.body,
      credentials: opt.credentials || 'include',
      redirect: 'follow',
      cache: 'no-store',
      mode: 'cors'
    };
    const once = async (u) => {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), timeout);
      try {
        return await fetch(u, Object.assign({}, init, { signal: ctl.signal }));
      } finally {
        clearTimeout(timer);
      }
    };
    let res = null;
    let err = null;
    if (settings.proxyUrl && settings.proxyMode === 'always') {
      res = await once(proxied(settings.proxyUrl, url));
    } else {
      try { res = await once(url); } catch (e) { err = e; }
      if ((!res || (!res.ok && res.status !== 404)) && settings.proxyUrl) {
        try { res = await once(proxied(settings.proxyUrl, url)); } catch (e) { err = e; }
      }
    }
    if (!res) throw err || new Error('network');
    if (!res.ok) {
      const e = new Error('HTTP ' + res.status);
      e.status = res.status;
      throw e;
    }
    const text = await res.text();
    if (type === 'html' || type === 'text') return text;
    try {
      return JSON.parse(text);
    } catch (e) {
      if (type === 'json') {
        const er = new Error('پاسخ JSON نامعتبر');
        er.status = res.status;
        er.snippet = text.slice(0, 160);
        throw er;
      }
      return text;
    }
  };

  N.qs = (o) => Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).join('&');
  N.uuid = () => (self.crypto && crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => ((Math.random() * 16) | 0).toString(16)));
})(self);
