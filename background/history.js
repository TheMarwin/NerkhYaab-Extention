/*!
 * نرخ‌یاب هوشمند — تاریخچه قیمت ۳۰ روزه (پایش روزانه در chrome.storage.local) و فهرست پایش
 * سازنده: محمد سیدمحمدی
 */
(function (g) {
  'use strict';
  const NY = g.NY;
  const H = (NY.history = {});
  const KEY = NY.STORAGE.history;
  const WKEY = NY.STORAGE.watch;
  const MAX_PRODUCTS = 400;
  const KEEP_DAYS = 120;

  const today = () => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  const dayMs = (d) => Date.parse(d + 'T12:00:00');

  async function all() { return (await chrome.storage.local.get(KEY))[KEY] || {}; }

  /** ثبت قیمت امروز (قیمت صفحه و ارزان‌ترین قیمت یافت‌شده) */
  H.record = async function (pkey, info) {
    if (!pkey) return null;
    const db = await all();
    const e = db[pkey] || { title: info.title, image: info.image, points: [] };
    e.title = info.title || e.title;
    e.image = info.image || e.image;
    e.updated = Date.now();
    const d = today();
    let p = e.points.find((x) => x.d === d);
    if (!p) { p = { d, page: null, best: null }; e.points.push(p); }
    if (info.pagePrice) p.page = info.pagePrice;
    if (info.bestPrice) p.best = p.best ? Math.min(p.best, info.bestPrice) : info.bestPrice;
    const cutoff = Date.now() - KEEP_DAYS * 864e5;
    e.points = e.points.filter((x) => dayMs(x.d) >= cutoff).sort((a, b) => (a.d < b.d ? -1 : 1));
    db[pkey] = e;
    const keys = Object.keys(db);
    if (keys.length > MAX_PRODUCTS) keys.sort((a, b) => (db[a].updated || 0) - (db[b].updated || 0)).slice(0, keys.length - MAX_PRODUCTS).forEach((k) => delete db[k]);
    await chrome.storage.local.set({ [KEY]: db });
    return e;
  };

  H.get = async (pkey) => (await all())[pkey] || null;

  H.localPoints = function (entry) {
    if (!entry) return [];
    return entry.points.map((x) => ({ t: dayMs(x.d), label: x.d, price: x.best && x.page ? Math.min(x.best, x.page) : x.best || x.page })).filter((x) => x.price);
  };

  /** آمار بازه: درصد تغییر، کف و سقف */
  H.stats = function (points, days) {
    days = days || 30;
    if (!points || !points.length) return null;
    const lastT = points[points.length - 1].t || Date.now();
    let win = points.filter((p) => !p.t || p.t >= lastT - days * 864e5);
    if (win.length < 2) win = points.slice(-Math.min(points.length, days));
    const prices = win.map((p) => p.price);
    const first = prices[0];
    const last = prices[prices.length - 1];
    return {
      first, last,
      min: Math.min(...prices),
      max: Math.max(...prices),
      change: first ? Math.round(((last - first) / first) * 1000) / 10 : 0,
      count: win.length,
      points: win
    };
  };

  H.clear = async function () {
    await chrome.storage.local.remove(KEY);
  };
  H.size = async function () {
    const db = await all();
    return Object.keys(db).length;
  };

  /* ---------- فهرست پایش روزانه ---------- */
  H.watchList = async () => (await chrome.storage.local.get(WKEY))[WKEY] || [];
  H.isWatched = async (key) => (await H.watchList()).some((w) => w.key === key);
  H.watchToggle = async function (entry) {
    let list = await H.watchList();
    const exists = list.some((w) => w.key === entry.key);
    if (exists) list = list.filter((w) => w.key !== entry.key);
    else list.unshift(Object.assign({ addedAt: Date.now() }, entry));
    await chrome.storage.local.set({ [WKEY]: list.slice(0, 30) });
    return !exists;
  };
  H.watchUpdate = async function (key, patch) {
    const list = await H.watchList();
    const w = list.find((x) => x.key === key);
    if (w) Object.assign(w, patch);
    await chrome.storage.local.set({ [WKEY]: list });
  };
})(self);
