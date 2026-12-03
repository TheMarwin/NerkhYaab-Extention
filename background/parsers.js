/*!
 * نرخ‌یاب هوشمند — پارسرهای عمومی بدون DOM (قابل اجرا در Service Worker)
 * JSON API عمومی، __NEXT_DATA__، Next.js App Router (self.__next_f)، JSON-LD و state درون‌خطی
 * سازنده: محمد سیدمحمدی
 */
(function (g) {
  'use strict';
  const NY = g.NY;
  const T = NY.text;
  const P = (NY.parsers = {});

  const TITLE_KEYS = ['title_fa', 'titleFa', 'nameFa', 'name_fa', 'faName', 'persianName', 'product_name', 'productName', 'title', 'name', 'name1', 'displayName', 'label'];
  const TITLE_EN_KEYS = ['title_en', 'titleEn', 'nameEn', 'name_en', 'englishTitle', 'enName', 'name2'];
  const PRICE_KEYS = ['selling_price', 'sellingPrice', 'final_price', 'finalPrice', 'effectivePrice', 'effective_price', 'product_final_price', 'sale_price', 'salePrice', 'special_price', 'specialPrice',
    'discounted_price', 'discountedPrice', 'priceWithDiscount', 'pricewithdiscount', 'price_with_discount', 'current_price', 'currentPrice', 'payable_price', 'minPrice', 'min_price', 'lowPrice', 'price', 'amount', 'value'];
  const OLD_KEYS = ['rrp_price', 'rrpPrice', 'basePrice', 'base_price', 'product_base_price', 'normal_price', 'normalPrice', 'primaryPrice', 'primary_price', 'old_price', 'oldPrice', 'regular_price', 'regularPrice', 'price_before_discount', 'list_price', 'listPrice', 'highPrice'];
  const URL_KEYS = ['web_client_absolute_url', 'product_url', 'productUrl', 'page_url', 'pageUrl', 'permalink', 'absolute_url', 'url', 'link', 'href', 'uri', 'slug'];
  const ID_KEYS = ['id', 'product_id', 'productId', 'id_product', 'code', 'sku', 'random_key', 'prk'];
  const IMG_RE = /^(https?:)?\/\/[^\s"']+\.(?:jpe?g|png|webp|avif|gif)(?:[?#][^\s"']*)?$|^https?:\/\/[^\s"']*(?:image|img|media|photo|cdn)[^\s"']*$/i;

  const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);

  function pick(obj, keys) {
    for (const k of keys) {
      if (obj[k] !== undefined && obj[k] !== null && obj[k] !== '') return obj[k];
    }
    return undefined;
  }

  /** عدد قیمت از مقدار تو در تو (price: {selling_price}) */
  function priceOf(v, depth) {
    depth = depth || 0;
    if (v == null || depth > 3) return null;
    if (typeof v === 'number') return v > 0 ? v : null;
    if (typeof v === 'string') { const n = T.parseNumber(v); return n && n > 0 ? n : null; }
    if (isObj(v)) {
      const inner = pick(v, PRICE_KEYS);
      return priceOf(inner, depth + 1);
    }
    return null;
  }

  P.pickImage = function (obj, depth) {
    depth = depth || 0;
    if (!obj || depth > 4) return null;
    if (typeof obj === 'string') return IMG_RE.test(obj) ? obj : null;
    if (Array.isArray(obj)) { for (const x of obj.slice(0, 4)) { const r = P.pickImage(x, depth + 1); if (r) return r; } return null; }
    if (isObj(obj)) {
      const pref = ['image_url', 'imageUrl', 'image', 'main_image', 'mainImage', 'mainImageUrl', 'thumbnail', 'thumb', 'img', 'photo', 'photos', 'images', 'picture', 'cover', 'main', 'url', 'src', 'MEDIUM', 'medium', 'large', 'large_default', 'medias'];
      for (const k of pref) if (obj[k]) { const r = P.pickImage(obj[k], depth + 1); if (r) return r; }
    }
    return null;
  };

  function colorsOf(o) {
    const out = [];
    const arr = o.colors || o.color_list || o.colorList || o.variants_colors;
    if (Array.isArray(arr)) {
      for (const c of arr.slice(0, 12)) {
        if (typeof c === 'string') { const ci = T.colorInfo(c); if (ci) out.push(ci); continue; }
        if (isObj(c)) { const ci = T.colorInfo(c.title || c.name || c.value || c.title_fa, c.hex_code || c.hex || c.color_code || c.code); if (ci) out.push(ci); }
      }
    }
    const single = o.color_name || o.colorName || (typeof o.color === 'string' ? o.color : o.color && (o.color.title || o.color.name));
    if (single && !out.length) { const ci = T.colorInfo(single, o.color && o.color.hex_code); if (ci) out.push(ci); }
    return out;
  }

  /**
   * تبدیل یک شیء JSON به آیتم محصول (یا null)
   * unit: 'rial' | 'toman' | 'auto'
   */
  P.objToItem = function (o, base, unit) {
    if (!isObj(o)) return null;
    let title = pick(o, TITLE_KEYS);
    if (isObj(title)) title = title.fa || title.text || title.value;
    if (typeof title !== 'string' || title.trim().length < 3) return null;
    let price = null;
    if (o.default_variant && o.default_variant.price) price = priceOf(o.default_variant.price);
    if (!price && o.offers) price = priceOf(Array.isArray(o.offers) ? o.offers[0] : o.offers);
    if (!price && o.prices) price = priceOf(o.prices);
    if (!price) price = priceOf(pick(o, PRICE_KEYS));
    if (!price) return null;
    let old = null;
    const ov = (o.default_variant && o.default_variant.price && o.default_variant.price.rrp_price) || pick(o, OLD_KEYS) || (o.price && isObj(o.price) && pick(o.price, OLD_KEYS));
    old = priceOf(ov);
    let u = unit || 'auto';
    const cur = String(o.priceCurrency || o.currency || o.currency_code || (o.prices && o.prices.currency_code) || (o.offers && o.offers.priceCurrency) || '').toUpperCase();
    if (u === 'auto') u = cur === 'IRR' ? 'rial' : 'toman';
    // WooCommerce Store API: prices با واحد جزء
    if (o.prices && o.prices.currency_minor_unit) {
      const mu = Math.pow(10, +o.prices.currency_minor_unit || 0);
      price = price / mu; if (old) old = old / mu;
    }
    let url = pick(o, URL_KEYS);
    if (isObj(url)) url = url.uri || url.url || url.href;
    if (typeof url === 'string' && base) { try { url = new URL(url, base).href; } catch (e) { url = null; } }
    const id = pick(o, ID_KEYS);
    let img = P.pickImage(o);
    if (img && base) { try { img = new URL(img, base).href; } catch (e) { /* noop */ } }
    const status = o.status || o.stock_status;
    const avail = o.is_available ?? o.isAvailable ?? o.available ?? o.in_stock ?? o.inStock ?? o.isSalable ?? o.IsAvailable ?? (status ? /marketable|instock|in_stock|available/i.test(String(status)) : undefined);
    return {
      id: id != null ? String(id) : undefined,
      title: title.trim(),
      titleEn: (pick(o, TITLE_EN_KEYS) || '').toString() || undefined,
      price: T.toToman(price, u),
      oldPrice: old && old > price ? T.toToman(old, u) : null,
      url: typeof url === 'string' ? url : null,
      image: img || null,
      available: avail === undefined ? true : !!avail,
      colors: colorsOf(o),
      seller: (o.seller && (o.seller.title || o.seller.name)) || (o.vendor && (o.vendor.title || o.vendor.name)) || o.shop_name || o.storeTitle || undefined
    };
  };

  /** پیمایش عمیق JSON و یافتن آرایه‌های محصول */
  P.deepFind = function (root, base, unit, limit) {
    limit = limit || 40;
    const items = [];
    const seen = new Set();
    const visited = new WeakSet();
    const stack = [root];
    let steps = 0;
    while (stack.length && steps < 20000 && items.length < limit) {
      const node = stack.pop();
      steps++;
      if (!node || typeof node !== 'object' || visited.has(node)) continue;
      visited.add(node);
      if (Array.isArray(node)) {
        const objs = node.filter(isObj);
        if (objs.length) {
          const mapped = objs.slice(0, 60).map((o) => P.objToItem(o, base, unit)).filter(Boolean);
          if (mapped.length >= Math.max(1, Math.floor(objs.length * 0.4))) {
            for (const it of mapped) {
              const k = it.url || it.id || it.title;
              if (!seen.has(k)) { seen.add(k); items.push(it); }
            }
            continue;
          }
        }
        for (let i = node.length - 1; i >= 0; i--) if (node[i] && typeof node[i] === 'object') stack.push(node[i]);
      } else {
        // شیء تکی محصول (JSON-LD Product یا ویجت‌های تو در تو مثل دیجی‌کالا v2)
        const looksProduct = node['@type'] === 'Product' || node.offers || node.default_variant || node.prices ||
          (TITLE_KEYS.some((k) => typeof node[k] === 'string') && PRICE_KEYS.some((k) => node[k] != null));
        const single = looksProduct ? P.objToItem(node, base, unit) : null;
        if (single) {
          const k = single.url || single.id || single.title;
          if (!seen.has(k)) { seen.add(k); items.push(single); }
          continue; // به واریانت‌های داخلی همین محصول وارد نشو
        }
        const keys = Object.keys(node);
        for (let i = keys.length - 1; i >= 0; i--) { const v = node[keys[i]]; if (v && typeof v === 'object') stack.push(v); }
      }
    }
    return items.slice(0, limit);
  };

  /* ---------- استخراج داده‌های جاسازی‌شده در HTML ---------- */
  P.nextData = function (html) {
    const m = /<script[^>]*id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i.exec(html);
    if (!m) return null;
    try { return JSON.parse(m[1]); } catch (e) { return null; }
  };

  /** Next.js App Router: self.__next_f.push([1,"..."]) */
  P.nextFlight = function (html) {
    const re = /self\.__next_f\.push\((\[[\s\S]*?\])\)\s*<\/script>/g;
    let m;
    let payload = '';
    while ((m = re.exec(html))) {
      try { const arr = JSON.parse(m[1]); if (typeof arr[1] === 'string') payload += arr[1]; } catch (e) { /* skip */ }
    }
    if (!payload) return [];
    const out = [];
    for (const line of payload.split('\n')) {
      const i = line.indexOf(':');
      if (i < 0 || i > 8) continue;
      const body = line.slice(i + 1);
      if (!/price|Price|قیمت/.test(body)) continue;
      const start = body.search(/[[{]/);
      if (start < 0) continue;
      try { out.push(JSON.parse(body.slice(start))); } catch (e) {
        for (const seg of P.jsonSegments(body, 3)) out.push(seg);
      }
    }
    return out;
  };

  P.jsonLd = function (html) {
    const out = [];
    const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
    let m;
    while ((m = re.exec(html))) {
      try { out.push(JSON.parse(m[1].trim())); } catch (e) { /* skip */ }
    }
    return out;
  };

  /** یافتن بخش‌های JSON متوازن پس از کلیدهایی مثل "products": */
  P.jsonSegments = function (text, max) {
    const out = [];
    const re = /"(?:products|items|results|data|hits|list|productList|product_list)"\s*:\s*([[{])/g;
    let m;
    while ((m = re.exec(text)) && out.length < (max || 6)) {
      const start = m.index + m[0].length - 1;
      const end = matchBracket(text, start);
      if (end > start) {
        try { out.push(JSON.parse(text.slice(start, end + 1))); } catch (e) { /* skip */ }
        re.lastIndex = end;
      }
    }
    return out;
  };
  function matchBracket(s, start) {
    const open = s[start];
    const close = open === '[' ? ']' : '}';
    let depth = 0;
    let inStr = false;
    for (let i = start; i < s.length && i < start + 2000000; i++) {
      const c = s[i];
      if (inStr) { if (c === '\\') i++; else if (c === '"') inStr = false; continue; }
      if (c === '"') inStr = true;
      else if (c === '[' || c === '{') depth++;
      else if (c === ']' || c === '}') { depth--; if (depth === 0) return c === close ? i : -1; }
    }
    return -1;
  }

  /** پارس عمومی HTML بدون DOM: NEXT_DATA → next_f → JSON-LD → state درون‌خطی */
  P.fromHtml = function (html, base, unit, limit) {
    let items = [];
    const nd = P.nextData(html);
    if (nd) items = P.deepFind(nd.props || nd, base, unit, limit);
    if (!items.length) for (const seg of P.nextFlight(html)) { items = items.concat(P.deepFind(seg, base, unit, limit)); if (items.length >= 3) break; }
    if (!items.length) for (const ld of P.jsonLd(html)) items = items.concat(P.deepFind(ld, base, unit, limit));
    if (!items.length) for (const seg of P.jsonSegments(html, 6)) { items = items.concat(P.deepFind(seg, base, unit, limit)); if (items.length >= 3) break; }
    return items.slice(0, limit || 40);
  };

  P.unescapeHtml = (s) => String(s || '').replace(/&quot;/g, '"').replace(/&#0?39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ');
  P.stripTags = (s) => P.unescapeHtml(String(s || '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

  /* ---------- تاریخ جلالی → میلادی (برای نمودار قیمت) ---------- */
  P.jalaliToDate = function (jy, jm, jd) {
    jy = +jy; jm = +jm; jd = +jd;
    let gy = jy <= 979 ? 621 : 1600;
    jy -= jy <= 979 ? 0 : 979;
    let days = 365 * jy + Math.floor(jy / 33) * 8 + Math.floor(((jy % 33) + 3) / 4) + 78 + jd + (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
    gy += 400 * Math.floor(days / 146097);
    days %= 146097;
    if (days > 36524) { gy += 100 * Math.floor(--days / 36524); days %= 36524; if (days >= 365) days++; }
    gy += 4 * Math.floor(days / 1461);
    days %= 1461;
    if (days > 365) { gy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
    let gd = days + 1;
    const sal = [0, 31, (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let gm = 0;
    for (gm = 0; gm < 13 && gd > sal[gm]; gm++) gd -= sal[gm];
    return new Date(Date.UTC(gy, gm - 1, gd));
  };
  /** تبدیل برچسب تاریخ (میلادی یا جلالی یا timestamp) به میلی‌ثانیه */
  P.dateMs = function (v) {
    if (v == null) return null;
    if (typeof v === 'number') return v < 1e11 ? v * 1000 : v;
    const s = T.toEnDigits(String(v)).trim();
    const m = /^(\d{4})[/-](\d{1,2})[/-](\d{1,2})/.exec(s);
    if (m) {
      if (+m[1] < 1700) return P.jalaliToDate(m[1], m[2], m[3]).getTime();
      return Date.UTC(+m[1], +m[2] - 1, +m[3]);
    }
    const d = Date.parse(s);
    return isNaN(d) ? null : d;
  };
})(self);
