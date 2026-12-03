/*!
 * نرخ‌یاب هوشمند — اتصال اختیاری به روتر iran-mcp (mcpfarsi.ir)
 * کشف ابزار: GET /api/v1/tools   |   فراخوانی: POST /api/v1/call
 * در نبود کلید یا ابزار فعال، جستجوی مستقیم مرورگر اجرا می‌شود.
 * سازنده: محمد سیدمحمدی
 */
(function (g) {
  'use strict';
  const NY = g.NY;
  const P = NY.parsers;
  const N = NY.net;
  const M = (NY.mcp = {});
  const BASE = 'https://mcpfarsi.ir/api/v1';
  const TOOL_TTL = 12 * 3600e3;
  let pausedUntil = 0;
  let memo = null;

  M.key = async function () {
    const r = await chrome.storage.local.get(NY.STORAGE.apiKey);
    return (r[NY.STORAGE.apiKey] || '').trim();
  };

  async function req(path, opt) {
    opt = opt || {};
    const key = opt.key || (await M.key());
    if (!key) { const e = new Error('کلید API تنظیم نشده'); e.code = 'no-key'; throw e; }
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), opt.timeout || 25000);
    try {
      const r = await fetch(BASE + path, {
        method: opt.method || 'GET',
        headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: opt.body ? JSON.stringify(opt.body) : undefined,
        credentials: 'omit',
        signal: ctl.signal
      });
      if (r.status === 429) pausedUntil = Date.now() + 60e3;
      const text = await r.text();
      let j;
      try { j = JSON.parse(text); } catch (e) { j = { raw: text }; }
      if (!r.ok) { const e = new Error((j && (j.error || j.message || j.detail)) || 'HTTP ' + r.status); e.status = r.status; throw e; }
      return j;
    } finally {
      clearTimeout(timer);
    }
  }

  function toolsFrom(j) {
    const arr = Array.isArray(j) ? j : j.tools || j.data || j.results || j.items || [];
    return (Array.isArray(arr) ? arr : []).map((t) => ({
      server: t.server || t.server_id || t.serverId || t.slug || (t.server_info && t.server_info.id) || '',
      tool: t.tool || t.name || t.tool_name || '',
      schema: t.arguments || t.inputSchema || t.input_schema || t.parameters || t.schema || {}
    })).filter((t) => t.tool);
  }

  M.listTools = async (q, key) => toolsFrom(await req(`/tools?${N.qs({ q, limit: 50 })}`, { key }));

  function argNames(schema) {
    const props = (schema && (schema.properties || (schema.schema && schema.schema.properties))) || schema || {};
    const keys = Object.keys(props);
    const qk = ['query', 'q', 'keyword', 'text', 'term', 'search', 'name', 'title'].find((k) => keys.includes(k)) || keys.find((k) => /query|keyword|search|term/i.test(k)) || 'query';
    const lk = ['limit', 'size', 'page_size', 'count', 'max_results'].find((k) => keys.includes(k));
    return { q: qk, limit: lk };
  }

  /** یافتن ابزار جستجوی هر فروشگاه در روتر (با کش ۱۲ ساعته) */
  M.resolve = async function (store) {
    if (!store.mcp) return null;
    if (!memo) {
      const r = await chrome.storage.local.get(NY.STORAGE.mcpTools);
      memo = r[NY.STORAGE.mcpTools] || { at: 0, map: {} };
    }
    const hit = memo.map[store.id];
    if (hit !== undefined && Date.now() - memo.at < TOOL_TTL) return hit;
    let tools = [];
    try { tools = await M.listTools(store.mcp.q); } catch (e) { if (e.code === 'no-key') return null; throw e; }
    let pick = null;
    for (const name of store.mcp.tools || []) { pick = tools.find((t) => t.tool === name); if (pick) break; }
    if (!pick) pick = tools.find((t) => /search/i.test(t.tool) && (t.server.includes(store.mcp.q) || t.tool.startsWith(store.mcp.q.slice(0, 2))));
    const val = pick ? Object.assign({ server: pick.server, tool: pick.tool }, { args: argNames(pick.schema) }) : null;
    memo.map[store.id] = val;
    if (!memo.at || Date.now() - memo.at > TOOL_TTL) memo.at = Date.now();
    await chrome.storage.local.set({ [NY.STORAGE.mcpTools]: memo });
    return val;
  };

  M.resetCache = async function () {
    memo = { at: 0, map: {} };
    await chrome.storage.local.remove(NY.STORAGE.mcpTools);
  };

  function parseContent(resp, store) {
    const blocks = [];
    if (resp.structuredContent) blocks.push(resp.structuredContent);
    for (const c of resp.content || (resp.result && resp.result.content) || []) {
      if (c.type === 'text' && c.text) {
        try { blocks.push(JSON.parse(c.text)); } catch (e) { blocks.push(...P.jsonSegments(c.text, 4)); }
      } else if (c.type === 'json' && c.json) blocks.push(c.json);
    }
    if (!blocks.length && resp.result) blocks.push(resp.result);
    let items = [];
    // همه قیمت‌های iran-mcp به تومان هستند
    for (const b of blocks) items = items.concat(P.deepFind(b, store.origin + '/', 'toman', 30));
    return items;
  }

  /**
   * جستجو از طریق روتر؛ null یعنی «در دسترس نیست» → جستجوی مستقیم
   */
  M.search = async function (store, query) {
    if (Date.now() < pausedUntil) return null;
    const t = await M.resolve(store);
    if (!t) return null;
    const args = { [t.args.q]: query };
    if (t.args.limit) args[t.args.limit] = 10;
    const resp = await req('/call', { method: 'POST', body: { server: t.server, tool: t.tool, arguments: args } });
    if (resp.isError) { const e = new Error('خطای ابزار MCP'); e.code = 'tool-error'; throw e; }
    return parseContent(resp, store);
  };

  /** آزمون اتصال از صفحه تنظیمات */
  M.test = async function (key) {
    const tools = await M.listTools('digikala', key);
    return { ok: true, tools: tools.length, sample: tools.slice(0, 3).map((t) => t.server + '/' + t.tool) };
  };
})(self);
