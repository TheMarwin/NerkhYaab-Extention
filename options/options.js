/*!
 * نرخ‌یاب هوشمند — صفحه تنظیمات کامل
 * سازنده: محمد سیدمحمدی
 */
(async function () {
  'use strict';
  const NY = globalThis.NY;
  const T = NY.text;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  let settings = NY.mergeSettings(null);
  let toastT = 0;

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('show'), 1800);
  }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  async function load() {
    const r = await chrome.storage.sync.get(NY.STORAGE.settings);
    settings = NY.mergeSettings(r[NY.STORAGE.settings]);
  }
  async function save(msg) {
    await chrome.storage.sync.set({ [NY.STORAGE.settings]: settings });
    applyTheme();
    toast(msg || 'ذخیره شد ✓');
  }
  const applyTheme = () => { document.documentElement.dataset.theme = settings.theme === 'light' ? 'light' : 'dark'; };

  function bindBasics() {
    for (const name of ['theme', 'buttonPosition']) {
      for (const r of $$(`input[name="${name}"]`)) {
        r.checked = settings[name] === r.value;
        r.addEventListener('change', () => { if (r.checked) { settings[name] = r.value; save(); } });
      }
    }
    for (const el of $$('[data-key]')) {
      const k = el.dataset.key;
      if (el.type === 'checkbox') {
        el.checked = !!settings[k];
        el.addEventListener('change', () => { settings[k] = el.checked; save(); });
      } else {
        el.value = settings[k] == null ? '' : String(settings[k]);
        const ev = el.tagName === 'SELECT' ? 'change' : 'change';
        el.addEventListener(ev, () => {
          let v = el.value.trim();
          if (el.hasAttribute('data-num')) v = +v;
          if (k === 'proxyUrl' && v && !/^https?:\/\//i.test(v)) { toast('آدرس Proxy باید با http(s):// شروع شود'); return; }
          settings[k] = v;
          save();
        });
      }
    }
  }

  function renderStores() {
    const groups = [{ id: '*', name: 'جامع و مقایسه قیمت', note: 'برای همه دسته‌ها' }].concat(NY.CATEGORIES.filter((c) => c.id !== 'general').map((c) => ({ id: c.id, name: c.name })));
    const host = $('#storeGroups');
    host.innerHTML = groups.map((g) => {
      const list = NY.STORES.filter((s) => (g.id === '*' ? s.cats.includes('*') : s.cats.includes(g.id) && !s.cats.includes('*')));
      if (!list.length) return '';
      return `<div class="group"><div class="group-h"><span>${esc(g.name)}${g.note ? ' <small class="muted">(' + esc(g.note) + ')</small>' : ''}</span>
        <span class="acts"><button data-all="${g.id}">همه</button><button data-none="${g.id}">هیچ‌کدام</button></span></div>
        <div class="stores">${list.map((s) => `<label class="store"><input type="checkbox" data-store="${s.id}" ${settings.enabledStores[s.id] !== false ? 'checked' : ''}>
          <i class="dot" style="background:${s.color}"></i><span class="nm"><b>${esc(s.name)}</b><small>${esc(s.domains[0])}</small></span>${s.mcp ? '<span class="tag" title="پشتیبانی در iran-mcp">MCP</span>' : ''}</label>`).join('')}</div></div>`;
    }).join('');
    host.addEventListener('change', (e) => {
      const id = e.target.dataset.store;
      if (!id) return;
      settings.enabledStores[id] = e.target.checked;
      save();
    });
    host.addEventListener('click', (e) => {
      const all = e.target.dataset.all;
      const none = e.target.dataset.none;
      const gid = all || none;
      if (!gid) return;
      for (const s of NY.STORES) {
        const inG = gid === '*' ? s.cats.includes('*') : s.cats.includes(gid) && !s.cats.includes('*');
        if (inG) settings.enabledStores[s.id] = !!all;
      }
      for (const cb of host.querySelectorAll('[data-store]')) cb.checked = settings.enabledStores[cb.dataset.store] !== false;
      save();
    });
  }

  async function bindMcp() {
    const key = (await chrome.storage.local.get(NY.STORAGE.apiKey))[NY.STORAGE.apiKey] || '';
    const inp = $('#mcpKey');
    inp.value = key;
    const res = $('#mcpResult');
    $('#toggleKey').addEventListener('click', () => {
      inp.type = inp.type === 'password' ? 'text' : 'password';
      $('#toggleKey').textContent = inp.type === 'password' ? 'نمایش' : 'پنهان';
    });
    $('#saveKey').addEventListener('click', async () => {
      await chrome.storage.local.set({ [NY.STORAGE.apiKey]: inp.value.trim() });
      await chrome.runtime.sendMessage({ type: 'ny:mcp-reset' });
      toast(inp.value.trim() ? 'کلید ذخیره شد ✓' : 'کلید حذف شد');
    });
    $('#testKey').addEventListener('click', async () => {
      res.className = 'result';
      res.textContent = 'در حال آزمایش اتصال…';
      const r = await chrome.runtime.sendMessage({ type: 'ny:mcp-test', key: inp.value.trim() });
      if (r && r.ok) { res.className = 'result ok'; res.textContent = `اتصال برقرار است ✓ — ${T.toFaDigits(r.tools)} ابزار مرتبط یافت شد${r.sample && r.sample.length ? ' (' + r.sample.join('، ') + ')' : ''}`; }
      else { res.className = 'result err'; res.textContent = 'اتصال ناموفق: ' + ((r && r.error) || 'نامشخص'); }
    });
    $('#resetTools').addEventListener('click', async () => {
      await chrome.runtime.sendMessage({ type: 'ny:mcp-reset' });
      toast('فهرست ابزارها در جستجوی بعدی بازخوانی می‌شود');
    });
  }

  async function renderWatch() {
    const list = await chrome.runtime.sendMessage({ type: 'ny:watch-list' });
    const host = $('#watchList');
    if (!list || !list.length) { host.innerHTML = '<div class="empty">هنوز محصولی به پایش روزانه اضافه نشده است. از پنجره مقایسه، دکمه «پایش روزانه» را بزنید.</div>'; return; }
    host.innerHTML = list.map((w) => `<div class="w">${w.image ? `<img src="${esc(w.image)}" alt="" referrerpolicy="no-referrer">` : '<span></span>'}
      <div><div class="t" title="${esc(w.title)}">${esc(w.title)}</div><div class="p">${w.lastBest ? 'آخرین کمترین قیمت: ' + esc(T.formatPrice(w.lastBest, settings.currency)) : ''}${w.lastCheck ? ' · بررسی: ' + new Date(w.lastCheck).toLocaleDateString('fa-IR') : ''}</div></div>
      ${w.url ? `<a href="${esc(w.url)}" target="_blank" rel="noopener">باز کردن</a>` : '<span></span>'}
      <button class="x" data-remove="${esc(w.key)}">حذف</button></div>`).join('');
  }
  async function renderHistSize() {
    const n = await chrome.runtime.sendMessage({ type: 'ny:history-size' });
    $('#histSize').textContent = `تاریخچه ${T.toFaDigits(n || 0)} محصول ذخیره شده است (حداکثر ۱۲۰ روز).`;
  }

  function bindHistory() {
    $('#watchList').addEventListener('click', async (e) => {
      const k = e.target.dataset.remove;
      if (!k) return;
      await chrome.runtime.sendMessage({ type: 'ny:watch-remove', key: k });
      renderWatch();
      toast('از فهرست پایش حذف شد');
    });
    $('#runMonitor').addEventListener('click', async () => {
      toast('در حال بررسی قیمت‌ها…');
      const r = await chrome.runtime.sendMessage({ type: 'ny:run-monitor' });
      renderWatch();
      renderHistSize();
      toast(`بررسی ${T.toFaDigits((r && r.checked) || 0)} محصول انجام شد ✓`);
    });
    $('#clearHistory').addEventListener('click', async () => {
      if (!confirm('کل تاریخچه قیمت ذخیره‌شده پاک شود؟')) return;
      await chrome.runtime.sendMessage({ type: 'ny:history-clear' });
      renderHistSize();
      toast('کش تاریخچه قیمت پاک شد ✓');
    });
  }

  function bindAbout() {
    $('#ver').textContent = T.toFaDigits(chrome.runtime.getManifest().version);
    $('#shortcuts').addEventListener('click', () => chrome.tabs.create({ url: 'chrome://extensions/shortcuts' }));
    $('#resetAll').addEventListener('click', async () => {
      if (!confirm('همه تنظیمات به حالت پیش‌فرض بازگردد؟ (کلید API و تاریخچه حفظ می‌شوند)')) return;
      settings = NY.mergeSettings(null);
      await save('تنظیمات پیش‌فرض بازگردانی شد');
      location.reload();
    });
  }

  await load();
  applyTheme();
  bindBasics();
  renderStores();
  bindMcp();
  bindHistory();
  bindAbout();
  renderWatch();
  renderHistSize();
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area === 'sync' && ch[NY.STORAGE.settings]) {
      const nv = NY.mergeSettings(ch[NY.STORAGE.settings].newValue);
      if (nv.theme !== settings.theme) { settings.theme = nv.theme; applyTheme(); for (const r of $$('input[name="theme"]')) r.checked = r.value === nv.theme; }
    }
  });
})();
