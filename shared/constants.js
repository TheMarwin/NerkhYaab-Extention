/*!
 * نرخ‌یاب هوشمند (NerkhYaab Smart) — ثابت‌ها و پیکربندی مشترک
 * سازنده: محمد سیدمحمدی
 */
(function (g) {
  'use strict';
  const NY = (g.NY = g.NY || {});

  NY.APP = Object.freeze({
    name: 'افزونه نرخ‌یاب هوشمند - Marwin',
    shortName: 'نرخ‌یاب هوشمند',
    nameEn: 'NerkhYaab Smart - Marwin',
    author: 'محمد سیدمحمدی',
    authorEn: 'Mohammad Seyedmohammadi',
    authorBrand: 'Marwin',
    github: 'https://github.com/TheMarwin/NerkhYaab-Extention',
    version: '1.0.0',
    shortcut: 'Alt+Shift+M'
  });

  /* ---------- دسته‌بندی‌ها ---------- */
  NY.CATEGORIES = [
    { id: 'general', name: 'عمومی و خانگی', short: 'عمومی' },
    { id: 'electronics', name: 'الکترونیکی و دیجیتال', short: 'دیجیتال' },
    { id: 'beauty', name: 'آرایشی، سلامت و مکمل', short: 'آرایشی و سلامت' },
    { id: 'fashion', name: 'مد و پوشاک', short: 'مد و پوشاک' },
    { id: 'books', name: 'کتاب و فرهنگ', short: 'کتاب' }
  ];
  NY.SCOPE_ALL = 'all';

  /* ---------- فروشگاه‌ها ----------
   * cats: ['*'] یعنی فروشگاه جامع (برای همه دسته‌ها جستجو می‌شود)
   * domains: برای قوانین declarativeNetRequest (زیردامنه‌ها را هم پوشش می‌دهد)
   * mcp: نام ابزارهای متناظر در روتر iran-mcp (mcpfarsi.ir)
   */
  NY.STORES = [
    { id: 'digikala', name: 'دیجی‌کالا', cats: ['*'], color: '#ef4056', origin: 'https://www.digikala.com', domains: ['digikala.com'], mcp: { q: 'digikala', tools: ['dk_search', 'dk_find_cheapest'] } },
    { id: 'torob', name: 'ترب', cats: ['*'], color: '#d8232a', origin: 'https://torob.com', domains: ['torob.com'], mcp: { q: 'torob', tools: ['tb_search', 'search_products', 'tb_cheapest'] } },
    { id: 'emalls', name: 'ایمالز', cats: ['*'], color: '#ff7a00', origin: 'https://emalls.ir', domains: ['emalls.ir'], mcp: { q: 'emalls', tools: ['em_search'] } },
    { id: 'basalam', name: 'باسلام', cats: ['*'], color: '#ff5a3c', origin: 'https://basalam.com', domains: ['basalam.com'], mcp: { q: 'basalam', tools: ['bs_search', 'bs_find_cheapest'] } },
    { id: 'snappshop', name: 'اسنپ‌شاپ', cats: ['*'], color: '#00c26e', origin: 'https://snappshop.ir', domains: ['snappshop.ir'], mcp: { q: 'snappshop', tools: ['ss_search'] } },
    { id: 'modiseh', name: 'مدیسه', cats: ['*'], color: '#e0157a', origin: 'https://www.modiseh.com', domains: ['modiseh.com'] },

    { id: 'technolife', name: 'تکنولایف', cats: ['electronics'], color: '#2f6bff', origin: 'https://www.technolife.com', domains: ['technolife.com'], mcp: { q: 'technolife', tools: ['tl_search', 'tl_find_cheapest'] } },
    { id: 'masterkala', name: 'مسترکالا', cats: ['electronics'], color: '#00a0dc', origin: 'https://masterkala.com', domains: ['masterkala.com'], mcp: { q: 'masterkala', tools: ['mk_search', 'mk_find_cheapest'] } },
    { id: 'zoomit', name: 'زوبین زومیت', cats: ['electronics'], color: '#e5193a', origin: 'https://www.zoomit.ir', domains: ['zoomit.ir'], mcp: { q: 'zoomit', tools: ['zm_search'] } },
    { id: 'mobit', name: 'مبیت', cats: ['electronics'], color: '#3d7bfd', origin: 'https://www.mobit.ir', domains: ['mobit.ir'] },
    { id: 'meghdadit', name: 'مقداد آی‌تی', cats: ['electronics'], color: '#0b8fd6', origin: 'https://meghdadit.com', domains: ['meghdadit.com'] },
    { id: 'lioncomputer', name: 'لیون کامپیوتر', cats: ['electronics'], color: '#f2a516', origin: 'https://www.lioncomputer.com', domains: ['lioncomputer.com'] },

    { id: 'khanoumi', name: 'خانومی', cats: ['beauty'], color: '#e83e8c', origin: 'https://www.khanoumi.com', domains: ['khanoumi.com'], mcp: { q: 'khanoumi', tools: ['kh_search', 'kh_find_cheapest'] } },
    { id: 'asalbanoo', name: 'عسل‌بانو', cats: ['beauty'], color: '#e7a33e', origin: 'https://asalbanooshop.com', domains: ['asalbanooshop.com'], mcp: { q: 'asalbanoo', tools: ['ab_search', 'ab_find_cheapest'] } },
    { id: 'darukade', name: 'داروکده', cats: ['beauty'], color: '#13a886', origin: 'https://darukade.com', domains: ['darukade.com'], mcp: { q: 'darukade', tools: [] } },
    { id: 'rojashop', name: 'روژا', cats: ['beauty'], color: '#a347d6', origin: 'https://www.rojashop.com', domains: ['rojashop.com'] },

    { id: 'banimode', name: 'بانی‌مد', cats: ['fashion'], color: '#8b8f99', origin: 'https://www.banimode.com', domains: ['banimode.com'], mcp: { q: 'banimode', tools: ['bm_search'] } },
    { id: 'digistyle', name: 'دیجی‌استایل', cats: ['fashion'], color: '#f0506e', origin: 'https://www.digistyle.com', domains: ['digistyle.com'], mcp: { q: 'digistyle', tools: ['ds_search'] } },
    { id: 'shopino', name: 'شاپینو', cats: ['fashion'], color: '#7b4dff', origin: 'https://shopino.app', domains: ['shopino.app'], mcp: { q: 'shopino', tools: ['sh_search', 'sh_find_cheapest'] } },

    { id: 'iranketab', name: 'ایران‌کتاب', cats: ['books'], color: '#13998a', origin: 'https://www.iranketab.ir', domains: ['iranketab.ir'], mcp: { q: 'iranketab', tools: ['ik_search'] } },
    { id: '30book', name: 'سی‌بوک', cats: ['books'], color: '#3b6fe0', origin: 'https://www.30book.com', domains: ['30book.com'], mcp: { q: '30book', tools: ['sb_search'] } }
  ];
  NY.STORE_BY_ID = Object.fromEntries(NY.STORES.map((s) => [s.id, s]));

  /** فروشگاه متناظر با یک hostname (برای تشخیص سایت فعلی) */
  NY.storeForHost = function (host) {
    host = String(host || '').toLowerCase().replace(/^www\./, '');
    return NY.STORES.find((s) => s.domains.some((d) => host === d || host.endsWith('.' + d))) || null;
  };

  /** انتخاب فروشگاه‌ها برای یک دسته: فروشگاه‌های جامع + تخصصی همان دسته */
  NY.storesForScope = function (scope) {
    if (!scope || scope === NY.SCOPE_ALL) return NY.STORES.slice();
    return NY.STORES.filter((s) => s.cats.includes('*') || s.cats.includes(scope));
  };

  /* ---------- رنگ‌ها ---------- */
  NY.COLORS = [
    { fa: 'مشکی', hex: '#151515', alias: ['مشکی', 'سیاه', 'black', 'midnight', 'جت بلک', 'jet black', 'phantom black', 'onyx'] },
    { fa: 'سفید', hex: '#f5f5f5', alias: ['سفید', 'white', 'snow', 'استارلایت', 'starlight', 'شیری'] },
    { fa: 'نقره‌ای', hex: '#c0c4cc', alias: ['نقره ای', 'نقره‌ای', 'نقره', 'silver', 'استیل'] },
    { fa: 'خاکستری', hex: '#8a8f98', alias: ['خاکستری', 'طوسی', 'gray', 'grey', 'graphite', 'گرافیتی', 'space gray', 'تیتانیوم', 'titanium'] },
    { fa: 'طلایی', hex: '#d4af37', alias: ['طلایی', 'gold', 'گلد', 'شامپاینی', 'champagne'] },
    { fa: 'رزگلد', hex: '#e8b4a0', alias: ['رزگلد', 'رز گلد', 'rose gold', 'rosegold'] },
    { fa: 'آبی', hex: '#2f6fe4', alias: ['آبی', 'blue', 'آبی روشن', 'light blue', 'آسمانی', 'فیروزه ای', 'فیروزه‌ای', 'turquoise', 'cyan'] },
    { fa: 'سرمه‌ای', hex: '#1d2b53', alias: ['سرمه ای', 'سرمه‌ای', 'navy', 'navy blue', 'سورمه ای', 'سورمه‌ای'] },
    { fa: 'سبز', hex: '#2e9d57', alias: ['سبز', 'green', 'mint', 'نعنایی', 'یشمی', 'زیتونی', 'olive', 'سبز تیره'] },
    { fa: 'قرمز', hex: '#e53935', alias: ['قرمز', 'red', 'زرشکی', 'crimson', 'آلبالویی', 'burgundy', 'شرابی'] },
    { fa: 'صورتی', hex: '#f48fb1', alias: ['صورتی', 'pink', 'گلبهی', 'coral', 'هلویی', 'peach'] },
    { fa: 'بنفش', hex: '#8e5bd8', alias: ['بنفش', 'purple', 'violet', 'یاسی', 'lavender', 'lilac', 'ارغوانی'] },
    { fa: 'زرد', hex: '#f6c90e', alias: ['زرد', 'yellow', 'لیمویی', 'lemon', 'خردلی', 'mustard'] },
    { fa: 'نارنجی', hex: '#fb8c00', alias: ['نارنجی', 'orange'] },
    { fa: 'قهوه‌ای', hex: '#7b4a2d', alias: ['قهوه ای', 'قهوه‌ای', 'brown', 'شکلاتی', 'chocolate', 'نسکافه ای', 'نسکافه‌ای', 'عسلی'] },
    { fa: 'کرم', hex: '#efe3c8', alias: ['کرم', 'cream', 'beige', 'بژ', 'ivory', 'استخوانی', 'شنی', 'sand'] },
    { fa: 'چندرنگ', hex: 'conic', alias: ['چند رنگ', 'چندرنگ', 'رنگارنگ', 'multicolor', 'multi color'] }
  ];

  /* ---------- تنظیمات پیش‌فرض ---------- */
  NY.DEFAULT_SETTINGS = Object.freeze({
    theme: 'dark',                 // dark (AI Studio) | light
    buttonPosition: 'floating',    // under-title | beside-image | floating
    currency: 'toman',             // toman | rial
    autoDetect: true,
    smartCategoryFilter: true,
    smartNameFilter: true,
    enabledStores: Object.fromEntries(NY.STORES.map((s) => [s.id, true])),
    mcpEnabled: true,
    proxyUrl: '',
    proxyMode: 'fallback',         // fallback | always
    maxPerStore: 8,
    dailyMonitor: true,
    notifyDrops: true
  });

  NY.STORAGE = Object.freeze({
    settings: 'ny_settings',       // chrome.storage.sync
    apiKey: 'ny_mcp_key',          // chrome.storage.local (روی دستگاه می‌ماند)
    history: 'ny_history',         // chrome.storage.local
    watch: 'ny_watch',             // chrome.storage.local
    mcpTools: 'ny_mcp_tools',      // chrome.storage.local
    panelPos: 'ny_panel_pos'       // chrome.storage.local
  });

  NY.mergeSettings = function (stored) {
    const d = NY.DEFAULT_SETTINGS;
    const s = Object.assign({}, d, stored || {});
    s.enabledStores = Object.assign({}, d.enabledStores, (stored && stored.enabledStores) || {});
    return s;
  };
})(typeof globalThis !== 'undefined' ? globalThis : self);
