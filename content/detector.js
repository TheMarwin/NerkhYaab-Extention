/*!
 * نرخ‌یاب هوشمند — تشخیص هوشمند صفحه محصول
 * JSON-LD/Schema.org ← Microdata ← OpenGraph ← API سایت‌های SPA (دیجی‌کالا/ترب) ← تحلیل DOM
 * سازنده: محمد سیدمحمدی
 */
(function (g) {
  'use strict';
  const NY = g.NY;
  const T = NY.text;
  const D = (NY.detect = {});

  const txt = (el) => (el ? String(el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim() : '');
  const meta = (sel) => { const m = document.querySelector(sel); return m ? String(m.getAttribute('content') || '').trim() : ''; };
  const near = (a, b) => a && b && Math.abs(a - b) / Math.max(b, 1) < 0.06;
  const types = (o) => [].concat((o && o['@type']) || []).map(String);
  const isType = (o, re) => types(o).some((t) => re.test(t));
  function visible(el) {
    if (!el || !el.getBoundingClientRect || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const cs = getComputedStyle(el);
    const op = parseFloat(cs.opacity);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && (isNaN(op) || op > 0.05);
  }
  const absUrl = (u) => { try { return new URL(u, location.href).href; } catch (e) { return null; } };

  /* ---------------- JSON-LD ---------------- */
  function ldObjects() {
    const out = [];
    for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
      let j = null;
      const raw = String(s.textContent || '').trim().replace(/^<!--|-->$/g, '');
      try { j = JSON.parse(raw); } catch (e) { try { j = JSON.parse(raw.replace(/[\u0000-\u001f]+/g, ' ')); } catch (e2) { continue; } }
      const stack = [j];
      let guard = 0;
      while (stack.length && guard++ < 500) {
        const o = stack.pop();
        if (!o || typeof o !== 'object') continue;
        if (Array.isArray(o)) { stack.push(...o); continue; }
        out.push(o);
        if (o['@graph']) stack.push(o['@graph']);
        if (o.mainEntity) stack.push(o.mainEntity);
        if (o.mainEntityOfPage && typeof o.mainEntityOfPage === 'object') stack.push(o.mainEntityOfPage);
      }
    }
    return out;
  }
  function ldImage(im) {
    if (!im) return null;
    if (typeof im === 'string') return absUrl(im);
    if (Array.isArray(im)) return ldImage(im[0]);
    return absUrl(im.url || im.contentUrl || im['@id'] || '');
  }
  function fromLd(objs) {
    const p = objs.find((o) => isType(o, /^(Product|ProductGroup|Book|IndividualProduct|ProductModel|Car|Vehicle)$/i) && o.name);
    const crumbs = [];
    for (const b of objs.filter((o) => isType(o, /BreadcrumbList/i))) {
      const els = [].concat(b.itemListElement || []).sort((a, c) => (a.position || 0) - (c.position || 0));
      for (const e of els) { const n = e.name || (e.item && typeof e.item === 'object' && e.item.name); if (n && !crumbs.includes(String(n).trim())) crumbs.push(String(n).trim()); }
    }
    if (!p) return crumbs.length ? { breadcrumbs: crumbs } : null;
    let offers = [].concat(p.offers || []);
    if (!offers.length && p.hasVariant) for (const v of [].concat(p.hasVariant)) offers = offers.concat([].concat(v.offers || []));
    let price = null;
    let cur = '';
    let avail = null;
    let oldPrice = null;
    for (let o of offers) {
      if (o && o.offers) o = [].concat(o.offers)[0];
      if (!o) continue;
      const spec = o.priceSpecification ? [].concat(o.priceSpecification)[0] : null;
      const v = T.parseNumber(o.price != null ? o.price : o.lowPrice != null ? o.lowPrice : spec && spec.price);
      if (v && v > 0 && (!price || v < price)) {
        price = v;
        cur = String(o.priceCurrency || (spec && spec.priceCurrency) || '');
        avail = o.availability || null;
      }
      if (o.highPrice && !oldPrice) oldPrice = null;
    }
    const brand = typeof p.brand === 'string' ? p.brand : p.brand && (p.brand.name || (Array.isArray(p.brand) && p.brand[0] && p.brand[0].name));
    return {
      title: String(p.name).trim(),
      price,
      currency: cur,
      oldPrice,
      image: ldImage(p.image),
      brand: brand || null,
      color: typeof p.color === 'string' ? p.color : null,
      sku: p.sku || p.mpn || null,
      gtin: p.gtin13 || p.gtin || p.gtin12 || p.isbn || null,
      category: typeof p.category === 'string' ? p.category : null,
      breadcrumbs: crumbs,
      available: avail ? !/OutOfStock|Discontinued|SoldOut/i.test(String(avail)) : true,
      source: 'jsonld'
    };
  }

  /* ---------------- Microdata ---------------- */
  function fromMicrodata() {
    const root = document.querySelector('[itemtype*="schema.org/Product" i]');
    if (!root) return null;
    const prop = (n) => {
      const el = root.querySelector(`[itemprop="${n}"]`);
      if (!el) return '';
      return String(el.getAttribute('content') || el.getAttribute('src') || el.getAttribute('href') || txt(el)).trim();
    };
    const title = prop('name');
    if (!title) return null;
    return {
      title,
      price: T.parseNumber(prop('price') || prop('lowPrice')),
      currency: prop('priceCurrency'),
      image: absUrl(prop('image')) || null,
      brand: prop('brand') || null,
      color: prop('color') || null,
      source: 'microdata'
    };
  }

  /* ---------------- OpenGraph ---------------- */
  function fromOg() {
    const title = meta('meta[property="og:title"]') || meta('meta[name="twitter:title"]');
    if (!title) return null;
    return {
      title,
      price: T.parseNumber(meta('meta[property="product:price:amount"]') || meta('meta[property="og:price:amount"]') || meta('meta[property="product:sale_price:amount"]')),
      currency: meta('meta[property="product:price:currency"]') || meta('meta[property="og:price:currency"]'),
      image: absUrl(meta('meta[property="og:image"]') || meta('meta[property="og:image:secure_url"]') || meta('meta[name="twitter:image"]')) || null,
      brand: meta('meta[property="product:brand"]') || null,
      isProduct: /product/i.test(meta('meta[property="og:type"]')),
      source: 'og'
    };
  }

  /* ---------------- DOM ---------------- */
  function titleElement(hint) {
    const hs = [...document.querySelectorAll('h1')].filter(visible).filter((h) => txt(h).length >= 3 && txt(h).length < 320);
    if (hint) {
      const nh = T.normalize(hint).slice(0, 28);
      const m = hs.find((h) => { const t = T.normalize(txt(h)); return t.includes(nh) || nh.includes(t.slice(0, 28)); });
      if (m) return m;
      const ip = [...document.querySelectorAll('[itemprop="name"], [data-testid*="title" i], [class*="product-title" i], [class*="product_title" i], [class*="productTitle"]')].find((e) => visible(e) && T.normalize(txt(e)).includes(nh));
      if (ip) return ip;
    }
    return hs[0] || null;
  }

  const STRUCK = 'del, s, strike, [class*="old" i], [class*="before" i], [class*="line-through" i], [class*="rrp" i], [class*="crossed" i], [class*="regular" i]';
  const NOT_MAIN = 'header, footer, nav, aside, [class*="related" i], [class*="similar" i], [class*="recommend" i], [class*="carousel" i], [class*="swiper" i], [class*="slider" i], [class*="suggest" i], [role="dialog"]';
  const NOT_MAIN_IMG = 'header, footer, nav, aside, [class*="related" i], [class*="similar" i], [class*="recommend" i], [class*="suggest" i]';
  const NOISE = /تخفیف|٪|%|ماهانه|قسط|اقساط|پیش\s*پرداخت|ارسال|امتیاز|کش\s*بک|cashback|هر\s*ماه/i;
  const PRICEISH = '[itemprop="price"], [class*="price" i], [class*="Price"], [data-testid*="price" i], [id*="price" i], [class*="amount" i]';

  function domPrice(titleEl) {
    const tRect = titleEl ? titleEl.getBoundingClientRect() : null;
    const cands = [];
    const seen = new Set();
    const consider = (el) => {
      if (!el || seen.has(el)) return;
      seen.add(el);
      const t = txt(el);
      if (!t || t.length > 46) return;
      const pt = T.priceFromText(t);
      if (!pt || !pt.value || pt.value < 1000 || pt.value > 5e11) return;
      const ctx = txt(el.parentElement).slice(0, 90);
      if (NOISE.test(t) || (NOISE.test(ctx) && ctx.length < 60)) return;
      const unit = pt.unit || (/ریال/.test(ctx) && !/تومان/.test(ctx) ? 'rial' : /تومان/.test(ctx) ? 'toman' : null);
      const priceish = el.matches(PRICEISH) || !!(el.parentElement && el.parentElement.closest(PRICEISH));
      if (!unit && !priceish) return;
      if (el.closest(STRUCK) && !el.closest('ins, [class*="final" i], [class*="special" i], [class*="sale" i]')) return;
      if (el.closest(NOT_MAIN)) return;
      if (!visible(el)) return;
      const r = el.getBoundingClientRect();
      const fs = parseFloat(getComputedStyle(el).fontSize) || 14;
      const fw = parseInt(getComputedStyle(el).fontWeight, 10) || 400;
      let score = fs * 2 + (fw >= 600 ? 6 : 0);
      if (tRect) score -= Math.hypot(r.left + r.width / 2 - (tRect.left + tRect.width / 2), r.top - tRect.bottom) / 28;
      if (r.top + scrollY > 2200) score -= 40;
      if (priceish) score += 10;
      if (unit) score += 4;
      if (el.closest('[itemtype*="Product" i], [class*="product" i], main, article')) score += 4;
      cands.push({ el, value: pt.value, unit, score });
    };
    for (const el of document.querySelectorAll('[itemprop="price"]')) {
      const v = T.parseNumber(el.getAttribute('content'));
      if (v && visible(el)) cands.push({ el, value: v, unit: null, score: 60 });
    }
    const walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (/[\d۰-۹]{1,3}(?:[٬,،][\d۰-۹]{3})+|[\d۰-۹]{4,}/.test(n.nodeValue) && n.nodeValue.length < 60 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP)
    });
    let n = 0;
    while (walker.nextNode() && n++ < 3500) {
      const p = walker.currentNode.parentElement;
      if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|OPTION)$/.test(p.tagName)) continue;
      consider(p);
      if (p.parentElement && p.parentElement.childElementCount <= 4) consider(p.parentElement);
    }
    cands.sort((a, b) => b.score - a.score);
    D._priceCount = cands.length;
    return cands[0] || null;
  }

  function imageElement(src) {
    const imgs = [...document.images].filter((i) => visible(i));
    if (src) {
      const key = String(src).split('?')[0].split('/').pop();
      if (key && key.length > 4) {
        const m = imgs.find((i) => String(i.currentSrc || i.src || '').includes(key));
        if (m && m.getBoundingClientRect().width >= 120) return m;
      }
    }
    let best = null;
    let bestA = 0;
    for (const i of imgs) {
      const r = i.getBoundingClientRect();
      if (r.width < 160 || r.height < 160 || r.top + scrollY > 1600 || i.closest(NOT_MAIN_IMG)) continue;
      const a = r.width * r.height;
      if (a > bestA) { best = i; bestA = a; }
    }
    return best;
  }

  function domCrumbs() {
    const root = document.querySelector('[itemtype*="BreadcrumbList" i], nav[aria-label*="breadcrumb" i], [class*="breadcrumb" i], [data-testid*="breadcrumb" i], [id*="breadcrumb" i]');
    if (!root) return [];
    const out = [];
    for (const el of root.querySelectorAll('a, [itemprop="name"], li > span')) {
      const t = txt(el);
      if (t && t.length < 60 && !out.includes(t) && !/^(خانه|صفحه اصلی|home)$/i.test(t)) out.push(t);
    }
    return out.slice(0, 8);
  }

  /** ناحیه اصلی محصول: کوچک‌ترین والدی از عنوان که تصویر اصلی (یا یک تصویر) را هم در بر دارد */
  function productArea(titleEl, imageEl) {
    if (!titleEl) return document.body;
    let el = titleEl.parentElement;
    for (let i = 0; el && el !== document.body && i < 8; i++, el = el.parentElement) {
      if (imageEl ? el.contains(imageEl) : el.querySelector('img') && (el.textContent || '').length > 80) break;
    }
    if (!el || el === document.documentElement) return document.body;
    // اگر برچسب «رنگ» در این ناحیه نیست، حداکثر دو سطح بالاتر را بررسی کن
    let up = el;
    for (let i = 0; i < 2 && up && up !== document.body && !/رنگ|color/i.test(up.textContent || ''); i++) up = up.parentElement;
    return up && /رنگ|color/i.test(up.textContent || '') ? up : el;
  }

  function selectedColor(titleEl, hint, imageEl) {
    if (hint) { const ci = T.colorInfo(hint); if (ci) return ci; }
    const area = productArea(titleEl, imageEl);
    const text = String(area.innerText || '').slice(0, 25000);
    const m = text.match(/رنگ(?:\s*انتخاب\s*شده|\s*محصول)?\s*[:：]\s*([^\n:،,|]{2,24})/);
    if (m) { const ci = T.colorInfo(m[1].trim()); if (ci && T.colorsInText(m[1]).length) return ci; }
    const sw = area.querySelector([
      '[class*="color" i] [aria-checked="true"]', '[class*="color" i] [aria-selected="true"]', '[class*="color" i] [aria-pressed="true"]',
      '[class*="color" i] .selected', '[class*="color" i] .active', '[class*="color" i] [class*="selected" i]', '[class*="color" i] [class*="active" i]',
      '[data-color][class*="active" i]', '[data-color][class*="selected" i]', 'input[name*="color" i]:checked', 'input[name*="rang" i]:checked', 'input[name*="رنگ"]:checked'
    ].join(','));
    if (sw) {
      const name = sw.getAttribute('title') || sw.getAttribute('aria-label') || sw.getAttribute('data-color') || sw.getAttribute('data-value') || sw.getAttribute('value') || txt(sw) || (sw.labels && sw.labels[0] && txt(sw.labels[0]));
      if (name) { const ci = T.colorInfo(name); if (ci && T.colorsInText(name).length) return ci; }
    }
    const sel = area.querySelector('select[name*="color" i], select[id*="color" i], select[name*="pa_rang" i], select[name*="pa_color" i]');
    if (sel && sel.value && sel.selectedOptions[0]) { const ci = T.colorInfo(txt(sel.selectedOptions[0])); if (ci) return ci; }
    return null;
  }

  function curUnit(c) {
    c = String(c || '').toUpperCase().trim();
    if (!c) return null;
    if (c === 'IRR' || c === 'RIAL' || c === 'ریال') return 'rial';
    if (c === 'IRT' || c === 'TOMAN' || c === 'TMN' || c === 'تومان') return 'toman';
    if (c === 'IRHT') return 'kt';
    if (c === 'IRHR') return 'kr';
    return null;
  }
  function stripSiteSuffix(t) {
    t = String(t || '').trim();
    const parts = t.split(/\s+[|｜–—-]\s+/);
    if (parts.length > 1 && parts[0].length >= 6) return parts[0].replace(/^خرید\s+(?:و\s+قیمت\s+)?/, '').trim();
    return t.replace(/^خرید\s+(?:و\s+قیمت\s+)?/, '').trim();
  }

  /** اجرای کامل تشخیص؛ خروجی: محصول یا null */
  D.run = async function () {
    const url = location.href;
    const host = location.hostname.replace(/^www\./, '');
    const hostStore = NY.storeForHost(host);
    const objs = ldObjects();
    const ld = fromLd(objs);
    const ldp = ld && ld.title ? ld : null;
    const md = fromMicrodata();
    const og = fromOg();
    let api = null;
    if ((/digikala\.com$/.test(host) && /\/product\/dkp-\d+/.test(location.pathname)) || (/torob\.com$/.test(host) && /\/p\/[^/]+/.test(location.pathname))) {
      try { api = await chrome.runtime.sendMessage({ type: 'ny:page-enrich', url }); } catch (e) { api = null; }
      if (api && !api.title) api = null;
    }
    const base = api || ldp || md;
    let title = base ? base.title : '';
    const titleEl = titleElement(title || (og && stripSiteSuffix(og.title)));
    if (!base && titleEl) title = txt(titleEl);
    if (!title && og && (og.isProduct || og.price)) title = stripSiteSuffix(og.title);
    if (!title) return null;
    if (titleEl && !api && T.normalize(txt(titleEl)).length > 3 && !ldp && !md) title = txt(titleEl);

    // قیمت و واحد
    const dom = domPrice(titleEl);
    const domToman = dom ? (dom.unit ? T.toToman(dom.value, dom.unit) : null) : null;
    let price = null;
    let priceSource = null;
    if (api && api.price) { price = api.price; priceSource = 'api'; }
    else {
      const src = [ldp, md, og].find((x) => x && x.price);
      if (src) {
        let u = curUnit(src.currency);
        const sp = src.price;
        if (dom && dom.value) {
          const domT = domToman != null ? domToman : dom.value;
          if (near(sp / 10, domT)) u = 'rial';
          else if (near(sp, domT)) u = 'toman';
          else if (near(sp * 1000, domT)) u = 'kt';
        }
        if (!u) u = (dom && dom.unit) || 'toman';
        price = u === 'kt' ? sp * 1000 : u === 'kr' ? sp * 100 : T.toToman(sp, u);
        priceSource = src.source;
      } else if (dom) {
        price = T.toToman(dom.value, dom.unit || 'toman');
        priceSource = 'dom';
      }
    }

    const image = (api && api.image) || (ldp && ldp.image) || (md && md.image) || (og && og.image) || null;
    const imageEl = imageElement(image);
    const crumbs = (api && api.breadcrumbs && api.breadcrumbs.length ? api.breadcrumbs : null) || (ld && ld.breadcrumbs && ld.breadcrumbs.length ? ld.breadcrumbs : null) || domCrumbs();
    const colorCi = selectedColor(titleEl, (api && api.defaultColor) || (ldp && ldp.color) || (md && md.color), imageEl);
    const cartBtn = [...document.querySelectorAll('button, a, input[type="submit"]')].slice(0, 1500).some((b) => /افزودن\s*به\s*سبد|خرید\s*(?:آنلاین|محصول)?$|add\s*to\s*(?:cart|bag|basket)|ثبت\s*سفارش|موجود\s*شد\s*خبرم\s*کن|اطلاع\s*از\s*موجودی/i.test(txt(b) || b.value || ''));

    // اطمینان
    let conf;
    if (api) conf = 98;
    else if (ldp) conf = ldp.price ? 95 : 82;
    else if (md) conf = md.price ? 88 : 72;
    else if (og && og.isProduct) conf = og.price ? 84 : 64;
    else {
      conf = 22 + (titleEl ? 18 : 0) + (dom ? 24 : 0) + (imageEl ? 10 : 0) + (cartBtn ? 18 : 0) + (hostStore ? 8 : 0);
      if ((D._priceCount || 0) > 14 && !cartBtn) conf -= 25;
    }
    if (/\/(search|category|categories|cat|brand|list|tag|blog|cart|checkout|login)(\/|\?|$)/i.test(location.pathname) && !api && !ldp) conf -= 25;

    const brand = (api && api.brand) || (ldp && ldp.brand) || (md && md.brand) || (og && og.brand) || null;
    const titleEn = (api && api.titleEn) || null;
    const catText = (api && api.category) || (ldp && ldp.category) || null;
    const cat = T.detectCategory({ title, titleEn, breadcrumbs: crumbs, category: catText, hostCats: hostStore && hostStore.cats });
    const product = {
      title: title.replace(/\s+/g, ' ').trim().slice(0, 300),
      titleEn,
      price: price && price > 0 ? Math.round(price) : null,
      priceSource,
      image,
      url,
      host,
      hostStore: hostStore ? hostStore.id : null,
      brand: typeof brand === 'string' ? brand : null,
      color: colorCi ? colorCi.name : null,
      colorKey: colorCi ? colorCi.key : null,
      colorHex: colorCi ? colorCi.hex : null,
      colors: (api && api.colors) || [],
      breadcrumbs: crumbs || [],
      categoryText: catText,
      category: cat.id,
      categoryConfidence: cat.confidence,
      available: api ? api.available !== false : ldp ? ldp.available !== false : true,
      sku: (ldp && ldp.sku) || null,
      gtin: (ldp && ldp.gtin) || null,
      storeItemId: (api && api.storeItemId) || null,
      prk: (api && api.prk) || null,
      source: api ? 'api' : ldp ? 'jsonld' : md ? 'microdata' : og && og.isProduct ? 'og' : 'dom',
      confidence: Math.max(0, Math.min(100, conf))
    };
    D.els = { titleEl, imageEl, priceEl: dom ? dom.el : null };
    D.last = product;
    return product;
  };

  D.isProduct = (p) => !!(p && p.title && p.confidence >= 60);
})(typeof globalThis !== 'undefined' ? globalThis : self);
