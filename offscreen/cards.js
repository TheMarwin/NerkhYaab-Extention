/*!
 * نرخ‌یاب هوشمند — پارسر عمومی کارت‌های محصول در HTML (DOMParser)
 * پشتیبانی از Magento، WooCommerce و کارت‌های تو در توی عمومی (Tailwind/Next.js)
 * سازنده: محمد سیدمحمدی
 */
(function (g) {
  'use strict';
  const NY = g.NY;
  const T = NY.text;
  const C = (NY.cards = {});

  const PRICE_SEL = [
    '[itemprop="price"]', '[data-price-amount]', '[data-price]', '.price', '.amount', '.woocommerce-Price-amount',
    '[class*="price" i]', '[class*="Price"]', '[class*="cost" i]', 'ins'
  ].join(',');
  const STRUCK_SEL = 'del, s, strike, [class*="old" i], [class*="regular" i], [class*="before" i], [class*="line-through" i], [class*="crossed" i], [class*="prev" i], [data-price-type="oldPrice"], .rrp, [class*="rrp" i]';
  const NOISE_RE = /تخفیف|discount|save|off\b|٪|%|ماهانه|قسط|اقساط|پیش\s*پرداخت|ارسال|هزینه\s*ارسال|امتیاز/i;
  const OOS_RE = /ناموجود|اتمام\s*موجودی|موجود\s*شد\s*(?:به\s*من\s*)?(?:اطلاع|خبر)|out of stock|sold out|توقف\s*تولید/i;
  const BAD_HREF = /^(#|javascript:|mailto:|tel:)|add-to-cart|add_to_cart|wishlist|compare|login|register|\/cart\b|\/checkout|whatsapp|telegram|instagram/i;
  const PRODUCT_HREF = /product|\/p\/|dkp-|\/item|\.html|prd|\/\d{3,}|\/book\/|\/kala|\/goods|\/shop\//i;
  const KNOWN = [
    'li.product', '.product-item', '.product-card', '.product-box', '.product-miniature', '.product-layout', '.item-product',
    '[class*="ProductCard"]', '[class*="product-card"]', '[class*="productCard"]', '[class*="product-item"]', '[data-product-id]', '[data-product_id]', '[data-sku]'
  ].join(',');
  const PRICE_TEXT_RE = /^[^\d۰-۹]{0,16}[\d۰-۹][\d۰-۹٬,،.]{2,}[^\d۰-۹]{0,18}$/;

  const txt = (el) => (el ? String(el.textContent || '').replace(/\s+/g, ' ').trim() : '');
  const abs = (u, base) => { try { return new URL(u, base).href; } catch (e) { return null; } };

  function numberIn(s) {
    const t = T.toEnDigits(String(s || ''));
    const m = t.match(/\d{1,3}(?:[٬,،]\d{3})+|\d{4,}/);
    return m ? T.parseNumber(m[0]) : null;
  }
  function isPriceNode(el) {
    if (el.matches && el.matches('[data-price-amount],[itemprop="price"]')) return true;
    const t = txt(el);
    if (!t || t.length > 48) return false;
    if (!PRICE_TEXT_RE.test(t)) return false;
    const n = numberIn(t);
    if (!n || n < 1000) return false;
    if (el.matches && el.matches(PRICE_SEL)) return true;
    return /تومان|ریال|﷼|\bت\b/.test(t) || /تومان|ریال/.test(txt(el.parentElement).slice(0, 80));
  }
  function collectPriceNodes(root) {
    const out = [];
    for (const el of root.querySelectorAll('*')) {
      if (el.childElementCount > 4) continue;
      if (isPriceNode(el)) {
        // فقط عمیق‌ترین گره قیمت
        if (![...el.querySelectorAll('*')].some((c) => isPriceNode(c))) out.push(el);
      }
    }
    return out;
  }
  function hrefsOf(el, base) {
    const set = new Set();
    for (const a of el.querySelectorAll('a[href]')) {
      const h = a.getAttribute('href');
      if (!h || BAD_HREF.test(h)) continue;
      const u = abs(h, base);
      if (!u) continue;
      set.add(u.replace(/[?#].*$/, ''));
    }
    if (el.matches && el.matches('a[href]')) {
      const u = abs(el.getAttribute('href'), base);
      if (u && !BAD_HREF.test(el.getAttribute('href'))) set.add(u.replace(/[?#].*$/, ''));
    }
    return set;
  }
  /** بزرگ‌ترین والدی که فقط به یک محصول لینک دارد */
  function findCard(node, base) {
    let el = node;
    let card = null;
    for (let i = 0; i < 9 && el && el.parentElement && el.tagName !== 'BODY'; i++) {
      const hs = hrefsOf(el, base);
      if (hs.size === 1) card = el;
      else if (hs.size > 1) break;
      el = el.parentElement;
    }
    // اگر لینک در والدِ <a> است
    if (!card) { const a = node.closest && node.closest('a[href]'); if (a && !BAD_HREF.test(a.getAttribute('href'))) card = a; }
    return card;
  }
  function pickImage(card, base) {
    for (const img of card.querySelectorAll('img, source')) {
      const cands = [img.getAttribute('data-src'), img.getAttribute('data-lazy-src'), img.getAttribute('data-original'), img.getAttribute('data-lazy'),
        (img.getAttribute('data-srcset') || img.getAttribute('srcset') || '').split(',')[0].trim().split(' ')[0], img.getAttribute('src')];
      for (const c of cands) if (c && !/^data:|placeholder|blank\.|loading|lazy\.(gif|svg)|\.svg(\?|$)/i.test(c)) return abs(c, base);
    }
    const bg = card.querySelector('[style*="background-image"]');
    if (bg) { const m = bg.getAttribute('style').match(/url\(['"]?([^'")]+)/); if (m) return abs(m[1], base); }
    return null;
  }
  function pickTitle(card, link) {
    const sel = '[itemprop="name"], .product-name, .product-title, .product-item-link, .woocommerce-loop-product__title, .product-item-name, [class*="title" i], [class*="name" i], h2, h3, h4, h5';
    for (const el of card.querySelectorAll(sel)) {
      const t = txt(el);
      if (t.length >= 4 && t.length <= 220 && !isPriceNode(el) && !PRICE_TEXT_RE.test(t)) return t;
    }
    const cands = [link && link.getAttribute('title'), (card.querySelector('img[alt]') || {}).alt || (card.querySelector('img') && card.querySelector('img').getAttribute('alt'))];
    for (const a of card.querySelectorAll('a[href]')) cands.push(txt(a));
    return cands.filter((t) => t && t.length >= 4 && !PRICE_TEXT_RE.test(t)).sort((a, b) => b.length - a.length)[0] || null;
  }
  function pickLink(card, base) {
    const links = [...card.querySelectorAll('a[href]')];
    if (card.matches('a[href]')) links.unshift(card);
    const ok = links.filter((a) => !BAD_HREF.test(a.getAttribute('href')));
    ok.sort((a, b) => (PRODUCT_HREF.test(b.getAttribute('href')) - PRODUCT_HREF.test(a.getAttribute('href'))) || (txt(b).length - txt(a).length));
    return ok[0] || null;
  }

  function extract(card, base, unit) {
    const link = pickLink(card, base);
    if (!link) return null;
    const url = abs(link.getAttribute('href'), base);
    const title = pickTitle(card, link);
    if (!url || !title) return null;
    const cardText = txt(card);
    let finals = [];
    const olds = [];
    const all = [];
    for (const el of card.querySelectorAll('[data-price-amount]')) {
      const v = T.parseNumber(el.getAttribute('data-price-amount'));
      if (!v) continue;
      if ((el.getAttribute('data-price-type') || '') === 'oldPrice' || el.closest(STRUCK_SEL)) olds.push(v); else finals.push(v);
    }
    const nodes = [card, ...card.querySelectorAll('*')].filter((el) => el.childElementCount <= 4 && isPriceNode(el) && ![...el.querySelectorAll('*')].some((c) => isPriceNode(c)));
    for (const el of nodes) {
      const v = el.hasAttribute('content') ? T.parseNumber(el.getAttribute('content')) : numberIn(txt(el));
      if (!v) continue;
      const ctx = txt(el) + ' ' + (el.getAttribute('class') || '') + ' ' + (el.parentElement ? el.parentElement.getAttribute('class') || '' : '');
      if (el.closest(STRUCK_SEL) && !el.closest('[class*="special" i], [class*="final" i], [class*="sale" i], ins')) { olds.push(v); continue; }
      if (NOISE_RE.test(ctx)) continue;
      all.push({ v, el });
    }
    // قیمت‌های خط‌خورده بدون واحد (مثلاً span.line-through)
    for (const el of card.querySelectorAll(STRUCK_SEL)) {
      if (el.childElementCount > 3) continue;
      const v = numberIn(txt(el));
      if (v && v >= 1000 && !olds.includes(v) && PRICE_TEXT_RE.test(txt(el))) olds.push(v);
    }
    if (!finals.length) finals = all.map((x) => x.v);
    if (!finals.length) return null;
    const maxV = Math.max(...finals);
    const valid = finals.filter((v) => v >= maxV * 0.1 && v >= 1000);
    let price = Math.min(...valid);
    let old = olds.length ? Math.max(...olds) : null;
    let u = unit;
    if (!u || u === 'auto') {
      const near = all.length ? txt(all[0].el.parentElement || all[0].el) : cardText;
      if (/ریال|﷼/.test(near) && !/تومان/.test(near)) u = 'rial';
      else if (/تومان/.test(near)) u = 'toman';
      else u = /ریال|﷼/.test(cardText) && !/تومان/.test(cardText) ? 'rial' : 'toman';
    }
    price = T.toToman(price, u);
    old = old ? T.toToman(old, u) : null;
    return {
      title,
      price,
      oldPrice: old && old > price ? old : null,
      url,
      image: pickImage(card, base),
      available: !OOS_RE.test(cardText)
    };
  }

  /** ورودی: Document؛ خروجی: آیتم‌های محصول با قیمت تومان */
  C.parse = function (doc, base, unit, limit) {
    limit = limit || 24;
    const body = doc.body || doc.documentElement;
    if (!body) return [];
    body.querySelectorAll('script, style, noscript, svg, template, iframe, header nav, footer').forEach((n) => n.remove());
    const cards = [];
    const add = (c) => { if (c && !cards.some((x) => x === c || x.contains(c) || c.contains(x))) cards.push(c); };
    for (const el of body.querySelectorAll(KNOWN)) if (hrefsOf(el, base).size >= 1 && hrefsOf(el, base).size <= 2) add(el);
    for (const pn of collectPriceNodes(body)) add(findCard(pn, base));
    const items = [];
    const seen = new Set();
    for (const c of cards) {
      let it = null;
      try { it = extract(c, base, unit); } catch (e) { it = null; }
      if (!it || !it.price || seen.has(it.url)) continue;
      seen.add(it.url);
      items.push(it);
      if (items.length >= limit) break;
    }
    return items;
  };

  C.parseHtml = function (html, base, unit, limit) {
    const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
    return C.parse(doc, base, unit, limit);
  };
})(typeof globalThis !== 'undefined' ? globalThis : self);
