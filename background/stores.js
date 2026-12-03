/*!
 * نرخ‌یاب هوشمند — آداپتورهای جستجوی فروشگاه‌ها (جستجوی مستقیم مرورگر)
 * هر آداپتور: search(q) → آیتم‌ها با قیمت «تومان»؛ details/offers/history اختیاری
 * سازنده: محمد سیدمحمدی
 */
(function (g) {
  'use strict';
  const NY = g.NY;
  const T = NY.text;
  const P = NY.parsers;
  const N = NY.net;
  const A = (NY.adapters = {});
  const enc = encodeURIComponent;
  const abs = (u, base) => { if (!u) return null; try { return new URL(u, base).href; } catch (e) { return null; } };
  const json = (url, opt) => N.fetch(url, Object.assign({ type: 'json' }, opt || {}));
  const html = (url, opt) => N.fetch(url, Object.assign({ type: 'html' }, opt || {}));
  const rialToToman = (v) => T.toToman(T.parseNumber(v), 'rial');
  const tm = (v) => { const n = T.parseNumber(v); return n && n > 0 ? Math.round(n) : null; };

  /** HTML عمومی: ابتدا داده‌های جاسازی‌شده، سپس پارس کارت‌ها با DOMParser در سند Offscreen */
  async function genericHtml(url, base, unit, limit) {
    const text = await html(url);
    let items = P.fromHtml(text, base, unit, limit);
    if (!items.length && NY.bg && NY.bg.parseCards) items = await NY.bg.parseCards(text, base, unit, limit);
    return items;
  }

  /* ===================== دیجی‌کالا ===================== */
  const DK = 'https://www.digikala.com';
  const DKH = { 'x-web-client': 'desktop', 'x-web-client-id': 'web' };
  function dkCard(p) {
    if (!p || !p.id) return null;
    const v = p.default_variant || {};
    const pr = v.price || {};
    const price = rialToToman(pr.selling_price);
    const img = ((p.images && p.images.main && p.images.main.url) || []).find((u) => /^https:/.test(u)) || P.pickImage(p.images);
    return {
      id: String(p.id),
      title: p.title_fa || p.title_en,
      titleEn: p.title_en,
      price,
      oldPrice: pr.rrp_price && rialToToman(pr.rrp_price) > price ? rialToToman(pr.rrp_price) : null,
      url: `${DK}/product/dkp-${p.id}/`,
      image: img || null,
      available: p.status === 'marketable' && !!price,
      seller: v.seller && v.seller.title,
      colors: (p.colors || []).map((c) => T.colorInfo(c.title, c.hex_code)).filter(Boolean)
    };
  }
  function dkList(body) {
    const d = (body && body.data) || {};
    const out = [];
    for (const w of d.widgets || []) {
      if (w.type !== 'vertical_product_listing') continue;
      for (const x of (w.data && w.data.widgets) || []) if (x.type === 'product') out.push(dkCard(x.data));
    }
    if (!out.length && Array.isArray(d.products)) for (const p of d.products) out.push(dkCard(p));
    return out.filter((x) => x && x.price);
  }
  A.digikala = {
    async search(q) {
      let items = [];
      try { items = dkList(await json(`https://api.digikala.com/discovery/api/v2/search?${N.qs({ q, page: 1 })}`, { headers: DKH })); } catch (e) { if (e.status === 429) throw e; }
      if (!items.length) { try { items = dkList(await json(`https://api.digikala.com/v1/search/?${N.qs({ q, page: 1 })}`, { headers: DKH })); } catch (e) { /* قدیمی */ } }
      if (!items.length) {
        // پیشنهاد autocomplete → جستجوی دسته (v1/categories/{code}/search)
        try {
          const ac = (await json(`https://api.digikala.com/discovery/api/v2/autocomplete?${N.qs({ q })}`, { headers: DKH })).data || {};
          const cat = (ac.categories || [])[0];
          const kw = ((ac.auto_complete || [])[0] || {}).keyword;
          if (cat && cat.code) items = dkList(await json(`https://api.digikala.com/v1/categories/${enc(cat.code)}/search/?${N.qs({ q: kw || q, page: 1 })}`, { headers: DKH }));
          else if (kw && kw !== q) items = dkList(await json(`https://api.digikala.com/discovery/api/v2/search?${N.qs({ q: kw, page: 1 })}`, { headers: DKH }));
        } catch (e) { /* noop */ }
      }
      return items;
    },
    async productRaw(id) {
      const paths = [`/product/v1/products/${id}/`, `/v2/product/${id}/`, `/v1/product/${id}/`];
      for (const p of paths) {
        try { const r = await json('https://api.digikala.com' + p, { headers: DKH }); const prod = r && r.data && r.data.product; if (prod && prod.id) return prod; } catch (e) { /* next */ }
      }
      return null;
    },
    async details(item) {
      const p = await this.productRaw(item.id);
      if (!p) return null;
      const colors = new Map();
      for (const v of p.variants || []) {
        const price = rialToToman(v.price && v.price.selling_price);
        const c = v.color || ((v.themes || []).find((t) => t && t.type === 'colored') || {}).value || v.theme;
        const ci = c ? T.colorInfo(c.title || c.name, c.hex_code || c.hex) : null;
        if (!ci || !price) continue;
        const prev = colors.get(ci.name);
        if (!prev || price < prev.price) colors.set(ci.name, Object.assign(ci, { price, seller: v.seller && v.seller.title }));
      }
      return {
        titleEn: p.title_en,
        colors: [...colors.values()],
        category: (p.category && (p.category.title_fa || p.category.title)) || undefined,
        breadcrumbs: (p.breadcrumb || []).map((b) => b.title).filter(Boolean),
        brand: p.brand && (p.brand.title_fa || p.brand.title_en),
        minLastMonth: rialToToman(p.properties && p.properties.min_price_in_last_month)
      };
    },
    async history(item) {
      const r = await json(`https://api.digikala.com/v1/product/${item.id}/price-chart/`, { headers: DKH });
      const byDay = new Map();
      for (const c of (r.data && r.data.price_chart) || []) {
        for (const h of c.history || []) {
          if (!h.is_marketable || !h.selling_price) continue;
          const t = P.dateMs(h.day);
          const price = rialToToman(h.selling_price);
          const k = t || h.day;
          const prev = byDay.get(k);
          if (!prev || price < prev.price) byDay.set(k, { t, label: h.day, price });
        }
      }
      const points = [...byDay.values()].sort((a, b) => (a.t || 0) - (b.t || 0));
      return { points, granularity: 'day', source: 'دیجی‌کالا' };
    }
  };

  /* ===================== ترب ===================== */
  const TB = 'https://torob.com';
  A.torob = {
    async search(q) {
      const r = await json(`https://api.torob.com/v4/base-product/search/?${N.qs({ q, page: 0, size: 24, source: 'next_desktop' })}`);
      return (r.results || []).map((x) => ({
        id: x.random_key,
        prk: x.random_key,
        title: x.name1 || x.name2,
        titleEn: x.name2,
        price: tm(x.price),
        url: abs(x.web_client_absolute_url, TB) || `${TB}/p/${x.random_key}/`,
        image: x.image_url || null,
        available: tm(x.price) > 0,
        seller: x.shop_text || 'مقایسه ترب'
      })).filter((x) => x.price);
    },
    async offers(item, limit) {
      let r = null;
      for (const p of ['details', 'details-log-click']) {
        try { r = await json(`https://api.torob.com/v4/base-product/${p}/?${N.qs({ prk: item.prk, source: 'next_desktop', discover_method: 'search' })}`); if (r) break; } catch (e) { /* next */ }
      }
      const list = (r && r.products_info && r.products_info.result) || [];
      return list
        .filter((o) => tm(o.price) && !o.is_adv)
        .slice(0, limit || 12)
        .map((o) => ({
          id: item.prk + ':' + (o.shop_id || o.shop_name),
          title: o.name1 || (r && r.name1) || item.title,
          price: tm(o.price),
          url: abs(o.page_url, TB) || item.url,
          image: item.image,
          available: !/ناموجود|unavailable/i.test(String(o.availability || o.stock_status || '')),
          seller: [o.shop_name, o.shop_name2].filter(Boolean).join(' — ') || 'فروشنده ترب',
          viaTorob: true
        }));
    },
    async history(item) {
      const r = await json(`https://api.torob.com/v4/base-product/price-chart/?prk=${enc(item.prk)}`);
      const labels = (r.labels || []).map((l) => String(l).trim());
      const sets = r.dataSets || [];
      const set = sets.find((s) => /کمترین|min|ارزان/i.test(s.label || '')) || sets[0];
      if (!set) return null;
      const points = (set.entries || []).map((e) => ({ i: +e.i, label: labels[+e.i], price: Math.round(+e.val), t: P.dateMs(labels[+e.i]) }))
        .filter((p) => p.label && p.price > 0).sort((a, b) => a.i - b.i);
      return { points, granularity: 'month', source: 'ترب' };
    }
  };

  /* ===================== ایمالز ===================== */
  A.emalls = {
    async search(q) {
      const U = `https://emalls.ir/لیست-قیمت~skey~${q}`;
      const body = N.qs({ entekhab: 'listitemv2', currenturl: U, attfilters: '', minprice: 0, maxprice: 0, brandid: 0, findstr: '', pagenum: 1, exist: '1', shop: 0, sort: 'vd' });
      let r = await N.withReferer('emalls', U, () => N.fetch('https://emalls.ir/swservice/site_search', {
        method: 'POST', type: 'auto', body,
        headers: { Accept: '*/*', 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-Requested-With': 'XMLHttpRequest' }
      }));
      if (typeof r === 'string') { try { r = JSON.parse(r); } catch (e) { r = null; } }
      let list = (r && (r.lstsearchresualt || r.d && r.d.lstsearchresualt)) || [];
      if (typeof list === 'string') { try { list = JSON.parse(list); } catch (e) { list = []; } }
      const items = list.map((x) => ({
        id: String(x.id),
        title: x.title,
        price: +x.offcount === 0 ? null : tm(x.price),
        oldPrice: tm(x.pprice) > tm(x.price) ? tm(x.pprice) : null,
        url: encodeURI(`https://emalls.ir/مشخصات~id~${x.id}`),
        image: x.img ? abs(x.img, 'https://img.emalls.ir/') : P.pickImage(x),
        available: +x.offcount !== 0,
        seller: x.isTak ? x.buyTitle : (x.offcount ? `${T.formatNum(+x.offcount)} فروشنده` : undefined)
      })).filter((x) => x.price);
      if (items.length) return items;
      return genericHtml(encodeURI(U), 'https://emalls.ir/', 'toman', 24);
    },
    async history(item) {
      let r = await N.withReferer('emalls', item.url, () => N.fetch('https://emalls.ir/swservice/chart_prd/chart', {
        method: 'POST', type: 'auto', body: N.qs({ itemid: item.id }),
        headers: { Accept: '*/*', 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-Requested-With': 'XMLHttpRequest' }
      }));
      if (typeof r === 'string') r = JSON.parse(r);
      const xs = typeof r.x === 'string' ? JSON.parse(r.x) : r.x;
      const ys = typeof r.y === 'string' ? JSON.parse(r.y) : r.y;
      const data = (xs && xs[0] && xs[0].data) || [];
      const points = data.map((v, i) => ({ label: ys && ys[i], price: tm(v), t: P.dateMs(ys && ys[i]) })).filter((p) => p.price);
      return { points, granularity: 'day', source: 'ایمالز' };
    }
  };

  /* ===================== باسلام ===================== */
  A.basalam = {
    async search(q) {
      let list = [];
      try {
        const r = await json(`https://services.basalam.com/web/v1/search/product/search?${N.qs({ q, sort: 'rank', from: 0, size: 12 })}`);
        list = r.products || [];
      } catch (e) {
        const r = await json(`https://search.basalam.com/ai-engine/api/v2.0/product/search?${N.qs({ q, from: 0, size: 12 })}`);
        return P.deepFind(r, 'https://basalam.com/', 'rial', 12).map((x) => Object.assign(x, { url: x.url || (x.id ? `https://basalam.com/p/${x.id}` : null) }));
      }
      return list.map((p) => ({
        id: String(p.id),
        title: p.name || p.title,
        price: rialToToman(p.price),
        oldPrice: p.primaryPrice && +p.primaryPrice > +p.price ? rialToToman(p.primaryPrice) : null,
        url: `https://basalam.com/p/${p.id}`,
        image: P.pickImage(p.photo || p.photos || p.image || p),
        available: p.IsAvailable !== false && p.isAvailable !== false && (p.stock == null || +p.stock > 0),
        seller: p.vendor && (p.vendor.name || p.vendor.title)
      })).filter((x) => x.price);
    }
  };

  /* ===================== اسنپ‌شاپ ===================== */
  const SNAPP_LOC = 'lat=35.77331&lng=51.418591';
  let snappToken = null;
  let snappTokenAt = 0;
  A.snappshop = {
    async token() {
      if (snappToken && Date.now() - snappTokenAt < 3 * 3600e3) return snappToken;
      const r = await json(`https://apix.snappshop.ir/guest/v2/token?${SNAPP_LOC}`);
      snappToken = r && r.data && r.data.token;
      snappTokenAt = Date.now();
      return snappToken;
    },
    async search(q) {
      const token = await this.token().catch(() => null);
      const headers = {
        Accept: '*/*', 'Content-Type': 'application/json', 's-device': 'DESKTOP', 's-device-source': 'shop', 's-area-ids': '29,197',
        'x-origin': 'https://snappshop.ir', 's-session-id': N.uuid(), uuid: N.uuid()
      };
      if (token) headers.Authorization = 'Bearer ' + token;
      const r = await json(`https://apix.snappshop.ir/search/v1?${SNAPP_LOC}`, { method: 'POST', headers, body: JSON.stringify({ render: 4, query: q }) });
      const sec = ((r.data && r.data.structure) || []).find((s) => s.section_type === 'plp');
      const list = (sec && sec.items) || [];
      if (!list.length) return P.deepFind(r, 'https://snappshop.ir/', 'toman', 20);
      return list.map((x) => {
        const pr = x.price || {};
        const price = tm(pr.discounted_price) || tm(pr.price);
        return {
          id: String(x.id || '').replace(/^pn-/, ''),
          title: x.title,
          price,
          oldPrice: tm(pr.price) > price ? tm(pr.price) : null,
          url: abs(x.href, 'https://snappshop.ir/'),
          image: P.pickImage(x),
          available: true,
          colors: (x.colors || []).map((c) => T.colorInfo(c.title || c, c.hex || c.color_code)).filter(Boolean)
        };
      }).filter((x) => x.price);
    }
  };

  /* ===================== مدیسه (Magento) ===================== */
  A.modiseh = {
    search: (q) => genericHtml(`https://www.modiseh.com/catalogsearch/result/?q=${enc(q)}`, 'https://www.modiseh.com/', 'auto', 20)
  };

  /* ===================== تکنولایف (GraphQL) ===================== */
  const TL = 'https://www.technolife.com';
  A.technolife = {
    async search(q) {
      try {
        const r = await json(`${TL}/searchapi`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            query: 'query search_page_results ($text: String!, $filter: filter_obj) { search_page_results(text:$text,filter:$filter) { results { name code image normal_price discounted_price deadline available } count } }',
            variables: { text: q, filter: { limit: 20, skip: 0, ordering: 'kalascore', available: true } }
          })
        });
        const list = (r.data && r.data.search_page_results && r.data.search_page_results.results) || [];
        const now = Date.now();
        const items = list.map((x) => {
          const expired = x.deadline && Date.parse(x.deadline) < now;
          const price = (!expired && tm(x.discounted_price)) || tm(x.normal_price);
          return {
            id: x.code,
            code: x.code,
            title: x.name,
            price,
            oldPrice: tm(x.normal_price) > price ? tm(x.normal_price) : null,
            url: `${TL}/product-${String(x.code).replace(/^TLP-/, '')}`,
            image: x.image ? (/^\//.test(x.image) ? TL + x.image : x.image) : null,
            available: x.available !== false
          };
        }).filter((x) => x.price);
        if (items.length) return items;
      } catch (e) { /* → HTML */ }
      return genericHtml(`${TL}/product/list/search?keywords=${enc(q)}`, TL + '/', 'toman', 20);
    },
    async details(item) {
      if (!item.code) return null;
      const r = await json(`${TL}/catalog`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: 'query get_product_page($code:String){get_product_page(code:$code){ product_info{ title model } seller_items_component{ color{ value } seller_items{ price discounted_price deadline available } } } }',
          variables: { code: item.code }
        })
      });
      const comp = (r.data && r.data.get_product_page && r.data.get_product_page.seller_items_component) || [];
      const colors = [];
      for (const c of comp) {
        const prices = (c.seller_items || []).filter((s) => s.available !== false).map((s) => tm(s.discounted_price) || tm(s.price)).filter(Boolean);
        const ci = c.color && T.colorInfo(c.color.value);
        if (ci && prices.length) colors.push(Object.assign(ci, { price: Math.min(...prices) }));
      }
      return { colors };
    }
  };

  /* ===================== مسترکالا ===================== */
  A.masterkala = {
    async search(q) {
      const r = await json('https://masterkala.com/api/2.1.1.0.0/?route=product/searchproduct', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8', Accept: 'application/json, text/plain, */*', Authorization: '' },
        body: JSON.stringify({ v: '1.2', query: q, from: 0, limit: 10, filter: '' })
      });
      return (r.products || []).map((p) => {
        const price = tm(p.pricewithdiscount) || tm(p.price);
        return {
          id: String(p.product_id),
          title: p.name,
          price,
          oldPrice: tm(p.price) > price ? tm(p.price) : null,
          url: `https://masterkala.com/product/${p.product_id}/${p.slug || 'x'}`,
          image: p.image || null,
          available: String(p.quantity) !== '0'
        };
      }).filter((x) => x.price);
    }
  };

  /* ===================== زومیت (زوبین) ===================== */
  A.zoomit = {
    async search(q) {
      const r = await json(`https://api2.zoomit.ir/catalog/api/products/search?${N.qs({ query: q, pageSize: 10 })}`);
      const list = (r.products && r.products.source) || [];
      return list.map((p) => ({
        id: p.slug,
        slug: p.slug,
        title: p.title,
        titleEn: p.englishTitle,
        price: tm(p.minPrice),
        url: `https://www.zoomit.ir/product/${p.slug}/`,
        image: p.image && p.image.fileName ? `https://api2.zoomit.ir/media/${p.image.fileName}-${p.image.id}?w=640&q=75` : P.pickImage(p),
        available: p.inStock !== false,
        seller: p.sellerCount ? `${T.formatNum(p.sellerCount)} فروشنده` : undefined
      })).filter((x) => x.price);
    },
    async productId(item) {
      const r = await json(`https://api2.zoomit.ir/catalog/api/products/${enc(item.slug)}`);
      return r.product || null;
    },
    async details(item) {
      const p = await this.productId(item);
      if (!p) return null;
      const colors = new Map();
      for (const s of (p.stores && p.stores.items) || []) {
        for (const it of s.purchaseItems || []) {
          const ci = it.color && T.colorInfo(it.color.title || it.color.name || it.color, it.color.hex || it.color.code);
          const price = tm(it.price);
          if (ci && price && (!colors.get(ci.name) || price < colors.get(ci.name).price)) colors.set(ci.name, Object.assign(ci, { price, seller: s.storeTitle }));
        }
      }
      item._zoomitId = p.id;
      return { colors: [...colors.values()], titleEn: p.info && p.info.englishTitle };
    },
    async history(item) {
      const id = item._zoomitId || (await this.productId(item) || {}).id;
      if (!id) return null;
      const r = await json(`https://api2.zoomit.ir/catalog/api/products/${id}/price-chart?timeRange=LastMonth`);
      const byDay = new Map();
      for (const row of r.ticks || []) for (const tk of row || []) {
        const t = P.dateMs(tk.date);
        const k = t ? new Date(t).toISOString().slice(0, 10) : tk.date;
        const price = tm(tk.price);
        if (price && (!byDay.get(k) || price < byDay.get(k).price)) byDay.set(k, { t, label: k, price });
      }
      return { points: [...byDay.values()].sort((a, b) => a.t - b.t), granularity: 'day', source: 'زومیت' };
    }
  };

  /* ===================== مبیت / مقداد آی‌تی / روژا (HTML عمومی) ===================== */
  async function firstNonEmpty(urls, base, unit) {
    let lastErr = null;
    for (const u of urls) {
      try { const items = await genericHtml(u, base, unit, 20); if (items.length) return items; } catch (e) { lastErr = e; }
    }
    if (lastErr) throw lastErr;
    return [];
  }
  A.mobit = { search: (q) => firstNonEmpty([`https://www.mobit.ir/search?q=${enc(q)}`, `https://www.mobit.ir/search/${enc(q)}`], 'https://www.mobit.ir/', 'auto') };
  A.meghdadit = { search: (q) => firstNonEmpty([`https://meghdadit.com/productlist/?s=${enc(q)}`, `https://meghdadit.com/search/?q=${enc(q)}`], 'https://meghdadit.com/', 'auto') };
  A.rojashop = { search: (q) => firstNonEmpty([`https://www.rojashop.com/search?term=${enc(q)}`], 'https://www.rojashop.com/', 'auto') };

  /* ===================== لیون کامپیوتر (WooCommerce Store API) ===================== */
  A.lioncomputer = {
    async search(q) {
      const r = await json(`https://www.lioncomputer.com/wp-json/wc/store/v1/products?${N.qs({ search: q, per_page: 12 })}`);
      return (Array.isArray(r) ? r : []).map((p) => {
        const pr = p.prices || {};
        const mu = Math.pow(10, +pr.currency_minor_unit || 0);
        const unit = String(pr.currency_code || '').toUpperCase() === 'IRR' ? 'rial' : 'toman';
        const price = T.toToman((+pr.price || 0) / mu, unit);
        const reg = T.toToman((+pr.regular_price || 0) / mu, unit);
        return {
          id: String(p.id),
          title: P.unescapeHtml(p.name),
          price: price || null,
          oldPrice: reg > price ? reg : null,
          url: p.permalink,
          image: p.images && p.images[0] && p.images[0].src,
          available: p.is_in_stock !== false
        };
      }).filter((x) => x.price);
    }
  };

  /* ===================== خانومی ===================== */
  A.khanoumi = {
    async search(q) {
      const r = await json(`https://www.khanoumi.com/api/ntl/v1/products?${N.qs({ query: q, page_number: 1, page_size: 20 })}`, { headers: { Accept: 'application/json, text/html;q=0.9' } });
      const list = ((r.products && r.products.items) || []).filter((x) => !x.ad && x.slug);
      return list.map((p) => ({
        id: String(p.id),
        slug: p.slug,
        title: p.nameFa || p.nameEn,
        titleEn: p.nameEn,
        price: tm(p.effectivePrice),
        oldPrice: tm(p.basePrice) > tm(p.effectivePrice) ? tm(p.basePrice) : null,
        url: `https://www.khanoumi.com/products/${p.slug}`,
        image: p.imageUrl || p.mainImageUrl || null,
        available: p.isSalable !== false
      })).filter((x) => x.price);
    },
    async details(item) {
      const r = await json(`https://www.khanoumi.com/api/ntl/v1/products/slug/${enc(item.slug)}`);
      const colors = new Map();
      for (const v of r.variants || []) {
        const name = v.color && (v.color.name || v.color.title);
        const price = tm(v.salesPrice);
        if (!name || !price || v.isSalable === false) continue;
        const ci = T.colorInfo(name, v.color.hex || v.color.code);
        if (!colors.get(ci.name) || price < colors.get(ci.name).price) colors.set(ci.name, Object.assign(ci, { price }));
      }
      return { colors: [...colors.values()], titleEn: r.nameEn };
    }
  };

  /* ===================== عسل‌بانو (WooCommerce HTML) ===================== */
  A.asalbanoo = {
    async search(q) {
      const base = 'https://asalbanooshop.com/';
      const text = await html(`${base}?s=${enc(q)}&post_type=product&per_page=15`);
      const parts = text.split(/<div class="product-grid-item/).slice(1);
      const items = [];
      for (const part of parts) {
        const tm1 = /wd-entities-title"><a href="([^"]*)">([\s\S]*?)<\/a>/.exec(part);
        if (!tm1) continue;
        const priceBlock = (/<span class="price">([\s\S]*?)<\/span>\s*<\/span>|<span class="price">([\s\S]*?)<\/div>/.exec(part) || [])[0] || '';
        const afterDel = priceBlock.split('</del>');
        const finalM = /<bdi>([\d,٬۰-۹]+)/.exec(afterDel[afterDel.length - 1]);
        const origM = afterDel.length > 1 ? /<bdi>([\d,٬۰-۹]+)/.exec(afterDel[0]) : null;
        const img = /<img[^>]*?\s(?:data-src|src)="([^"]+)"/.exec(part);
        items.push({
          title: P.stripTags(tm1[2]),
          url: abs(P.unescapeHtml(tm1[1]), base),
          price: finalM ? tm(finalM[1]) : null,
          oldPrice: origM ? tm(origM[1]) : null,
          image: img ? abs(img[1], base) : null,
          available: !/outofstock/.test(part.slice(0, 300))
        });
      }
      const ok = items.filter((x) => x.price);
      return ok.length ? ok : P.fromHtml(text, base, 'toman', 15);
    }
  };

  /* ===================== داروکده ===================== */
  A.darukade = {
    async search(q) {
      try {
        const inner = N.qs({ w: q, p: 1 });
        const r = await json(`https://darukade.com/api/search/search?targetID=${enc('0/0/0')}&queryParams=${enc(inner)}`, { headers: { Accept: '*/*' } });
        const list = r.products || [];
        const items = list.map((p) => {
          const price = tm(p.discountCost) || tm(p.cost);
          return {
            id: String(p.productID),
            title: p.faName || p.enName,
            titleEn: p.enName,
            price,
            oldPrice: tm(p.orginalCost) > price ? tm(p.orginalCost) : null,
            url: abs(p.productURL, 'https://darukade.com/'),
            image: P.pickImage(p),
            available: p.storeState == null || /1|true|موجود/i.test(String(p.storeState))
          };
        }).filter((x) => x.price);
        if (items.length) return items;
      } catch (e) { /* → HTML */ }
      return genericHtml(`https://darukade.com/products?w=${enc(q)}`, 'https://darukade.com/', 'auto', 20);
    }
  };

  /* ===================== بانی‌مد ===================== */
  A.banimode = {
    async search(q) {
      const r = await json(`https://mobapi.banimode.com/api/v4/products/?q=${enc(q)}&page=1&page_size=24&${enc('filter[total_qty][gt]')}=0`);
      const list = (r.data && r.data.data) || [];
      return list.map((p) => {
        const price = rialToToman(p.product_final_price);
        const base = rialToToman(p.product_base_price || p.product_price);
        return {
          id: String(p.id_product),
          title: p.product_name,
          price,
          oldPrice: base > price ? base : null,
          url: `https://www.banimode.com/BM-${p.id_product}`,
          image: (p.images && p.images.large_default && p.images.large_default[0]) || P.pickImage(p.images),
          available: (+p.total_qty || 0) > 0,
          colors: p.color_name ? [T.colorInfo(p.color_name, p.color_code)].filter(Boolean) : []
        };
      }).filter((x) => x.price);
    }
  };

  /* ===================== دیجی‌استایل ===================== */
  A.digistyle = {
    async search(q) {
      const r = await json(`https://api.digistyle.com/discovery/api/digistyle/v1/search?${N.qs({ q, page: 1, rows: 20, sortby: 22, use_searchia: 1, has_selling_stock: 1 })}`);
      return ((r.data && r.data.products) || []).map((p) => {
        const v = p.default_variant || {};
        const pr = v.price || {};
        const price = rialToToman(pr.selling_price);
        return {
          id: String(p.id),
          title: p.title_fa || p.title_en,
          titleEn: p.title_en,
          price,
          oldPrice: rialToToman(pr.rrp_price) > price ? rialToToman(pr.rrp_price) : null,
          url: `https://www.digistyle.com/product/${p.id}`,
          image: P.pickImage(p.images || p),
          available: p.status === 'marketable',
          seller: v.seller && v.seller.title,
          colors: (p.colors || []).map((c) => T.colorInfo(c.title, c.hex_code)).filter(Boolean)
        };
      }).filter((x) => x.price);
    },
    async details(item) {
      const r = await json(`https://api.digistyle.com/v1/products/${item.id}/`);
      const p = r.data && r.data.product;
      if (!p) return null;
      const colors = new Map();
      for (const v of p.variants || []) {
        const th = (v.themes || []).find((t) => t && t.value && t.value.nature === 'color');
        const price = rialToToman(v.price && v.price.selling_price);
        if (!th || !price || v.status !== 'marketable') continue;
        const ci = T.colorInfo(th.value.title, th.value.hex_code);
        if (!colors.get(ci.name) || price < colors.get(ci.name).price) colors.set(ci.name, Object.assign(ci, { price }));
      }
      return { colors: [...colors.values()], minLastMonth: rialToToman(p.properties && p.properties.min_price_in_last_month) };
    }
  };

  /* ===================== شاپینو ===================== */
  A.shopino = {
    async search(q) {
      const r = await json(`https://api-go.shopino.app/api/v1/app/products/search/${enc(q)}/?page_size=20&in_stock=true`);
      return (r.results || []).map((p) => {
        const price = tm(p.discounted_price) || tm(p.price);
        const media = (p.medias || []).find((m) => !m.is_video);
        return {
          id: String(p.id),
          title: p.title,
          price,
          oldPrice: tm(p.price) > price ? tm(p.price) : null,
          url: `https://shopino.app/product/${p.id}`,
          image: (media && media.url) || P.pickImage(p),
          available: p.in_stock !== false,
          seller: p.shop && p.shop.title
        };
      }).filter((x) => x.price);
    }
  };

  /* ===================== ایران‌کتاب ===================== */
  const IK = 'https://www.iranketab.ir';
  A.iranketab = {
    async search(q, ctx) {
      const text = await html(`${IK}/result/${enc(q)}?t=${enc('کتاب')}`);
      const seen = new Map();
      const re = /<a[^>]+href="(\/book\/(\d+)[^"]*)"[^>]*>([\s\S]*?)<\/a>/g;
      let m;
      while ((m = re.exec(text)) && seen.size < 20) {
        const title = P.stripTags(m[3]) || (/alt="([^"]+)"/.exec(m[3]) || [])[1];
        if (!title || title.length < 2) continue;
        const prev = seen.get(m[2]);
        if (!prev || title.length > prev.title.length) seen.set(m[2], { id: m[2], title: P.unescapeHtml(title), url: IK + m[1].split('#')[0] });
      }
      let books = [...seen.values()];
      if (ctx && ctx.profile) books.sort((a, b) => T.score(ctx.profile, b.title).score - T.score(ctx.profile, a.title).score);
      books = books.slice(0, 4);
      // صفحه جستجو قیمت ندارد → قیمت نسخه‌ها از صفحه کتاب
      const out = [];
      await Promise.all(books.map(async (b) => {
        try {
          const page = await html(b.url);
          const prices = [];
          const pr = /<strong[^>]*class="[^"]*toman[^"]*"[^>]*>([\s\S]*?)<\/strong>/g;
          let pm;
          while ((pm = pr.exec(page))) { const v = tm(P.stripTags(pm[1])); if (v) prices.push(v); }
          const og = /<meta[^>]+property="og:image"[^>]+content="([^"]+)"/.exec(page);
          const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(page);
          if (prices.length) out.push(Object.assign(b, { title: (h1 && P.stripTags(h1[1])) || b.title, price: Math.min(...prices), image: og ? og[1] : null, available: /update-cart/.test(page) }));
        } catch (e) { /* skip */ }
      }));
      return out;
    }
  };

  /* ===================== سی‌بوک (Blazor) ===================== */
  A['30book'] = {
    async search(q) {
      // نتایج سی‌بوک با Blazor SignalR رندر می‌شوند؛ نسخه پیش‌رندر/JSON-LD در صورت وجود خوانده می‌شود
      // برای پوشش کامل، اتصال iran-mcp (ابزار sb_search) توصیه می‌شود.
      return genericHtml(`https://www.30book.com/search/${enc(q)}?stp=false&qt=false`, 'https://www.30book.com/', 'toman', 20);
    }
  };
})(self);
