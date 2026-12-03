/*!
 * نرخ‌یاب هوشمند — استایل‌های ایزوله (Shadow DOM)
 * تم تاریک AI Studio / روشن — استروک نئونی ۱.۵px چرخان (::before + rotate روی GPU، بدون Glow)
 * سازنده: محمد سیدمحمدی
 */
(function (g) {
  'use strict';
  const NY = g.NY;
  const UI = (NY.ui = NY.ui || {});
  UI.CSS = String.raw`
:host { all: initial !important; }
*, *::before, *::after { box-sizing: border-box; }
.ny {
  --font: "NerkhyaabVazirmatn", "Vazirmatn", Vazirmatn, Tahoma, "Segoe UI", system-ui, sans-serif;
  --bg: #0d0e12; --surface: #131418; --surface2: #1a1b21; --surface3: #22232b; --line: #2a2c35; --line2: #353844;
  --text: #e8eaed; --muted: #9aa0a6; --faint: #6b7079; --accent: #8ab4f8; --accent2: #c58af9;
  --good: #3ddc97; --bad: #ff6b6b; --warn: #ffc857; --chip: #1f2027; --chip-on: #2b2d38;
  --shadow: 0 20px 60px rgba(0,0,0,.5), 0 2px 10px rgba(0,0,0,.35);
  --grad: conic-gradient(from 0deg, #4f8cff 0deg, #8c6dff 70deg, #e26bd0 140deg, #ff8a65 200deg, #ffd166 250deg, #46d3a8 305deg, #4f8cff 360deg);
  --grad-lin: linear-gradient(90deg, #4f8cff, #8c6dff, #e26bd0, #ff8a65);
  font-family: var(--font); direction: rtl; color: var(--text); font-size: 13px; line-height: 1.6;
  -webkit-font-smoothing: antialiased; text-align: right; letter-spacing: 0;
}
.ny[data-theme="light"] {
  --bg: #ffffff; --surface: #ffffff; --surface2: #f4f6f9; --surface3: #eceff4; --line: #e3e6ec; --line2: #d3d8e0;
  --text: #1d2026; --muted: #5f6672; --faint: #8b929c; --accent: #1a73e8; --accent2: #8e44d9;
  --good: #0f9d58; --bad: #d93025; --warn: #b26a00; --chip: #f1f3f6; --chip-on: #e3e8f1;
  --shadow: 0 18px 50px rgba(20,25,40,.18), 0 2px 8px rgba(20,25,40,.08);
}
button, input, select { font: inherit; color: inherit; }
button { cursor: pointer; border: 0; background: none; padding: 0; }
a { color: inherit; text-decoration: none; }
svg { display: block; }
[hidden] { display: none !important; }

/* ---------- استروک چرخان ۱.۵px به سبک Google AI Studio ---------- */
.ny-ring { position: relative; isolation: isolate; overflow: hidden; border-radius: var(--r, 14px); background: transparent; }
.ny-ring::before {
  content: ""; position: absolute; z-index: -2; left: 50%; top: 50%;
  width: var(--ring-size, 300%); aspect-ratio: 1 / 1; height: auto;
  background: var(--grad);
  transform: translate3d(-50%, -50%, 0) rotate(0turn);
  animation: ny-rot var(--ring-speed, 3.6s) linear infinite;
  will-change: transform; backface-visibility: hidden; pointer-events: none;
}
.ny-ring::after {
  content: ""; position: absolute; z-index: -1; inset: 1.5px;
  border-radius: calc(var(--r, 14px) - 1.5px);
  background: var(--ring-fill, var(--surface)); pointer-events: none;
}
.ny-ring.ny-ring-idle::before { animation-duration: 7s; }
@keyframes ny-rot { to { transform: translate3d(-50%, -50%, 0) rotate(1turn); } }
@media (prefers-reduced-motion: reduce) { .ny-ring::before { animation-duration: 14s; } .ny-anim, .ny-skel::after { animation: none !important; } }

/* ---------- دکمه تشخیص محصول ---------- */
.ny-fab {
  --r: 999px; --ring-fill: var(--surface); --ring-size: 260%;
  display: inline-flex; align-items: center; gap: 8px; height: 42px; padding: 0 14px 0 16px;
  color: var(--text); font-weight: 600; font-size: 13.5px; white-space: nowrap; user-select: none;
  box-shadow: 0 6px 18px rgba(0,0,0,.22);
  transition: transform .2s cubic-bezier(.2,.8,.2,1);
  animation: ny-pop .55s cubic-bezier(.2,.9,.25,1.15) backwards;
}
.ny-fab:hover { transform: translate3d(0,-1px,0) scale(1.02); }
.ny-fab:active { transform: scale(.97); }
.ny-fab .ny-ico { width: 20px; height: 20px; flex: none; }
.ny-fab .ny-sub { font-size: 11px; font-weight: 500; color: var(--muted); }
.ny-fab .ny-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--good); animation: ny-beat 1.8s ease-in-out infinite; }
.ny-fab.ny-compact { padding: 0 12px; }
.ny-fab-fixed { position: fixed; z-index: 3; }
.ny-fab-float { left: 22px; bottom: 22px; }
@keyframes ny-pop { from { opacity: 0; transform: translate3d(0,10px,0) scale(.85); } to { opacity: 1; transform: none; } }
@keyframes ny-beat { 0%,100% { transform: scale(1); opacity: 1; } 50% { transform: scale(.55); opacity: .55; } }
.ny-inline { display: block; margin: 10px 0 6px; }

/* ---------- پنجره شناور ---------- */
.ny-panel {
  --r: 20px; --ring-fill: var(--surface); --ring-size: 320%;
  position: fixed; left: 0; top: 0; z-index: 5;
  width: min(452px, calc(100vw - 16px)); height: min(760px, calc(100vh - 24px));
  display: flex; flex-direction: column; color: var(--text);
  box-shadow: var(--shadow); transform-origin: 50% 50%; will-change: transform;
}
.ny-panel.ny-dragging { user-select: none; }
.ny-head { display: flex; align-items: center; gap: 10px; padding: 12px 14px 10px; cursor: grab; touch-action: none; border-bottom: 1px solid var(--line); }
.ny-dragging .ny-head { cursor: grabbing; }
.ny-logo { width: 34px; height: 34px; flex: none; border-radius: 11px; display: grid; place-items: center; background: var(--surface3); position: relative; overflow: hidden; }
.ny-logo svg { width: 22px; height: 22px; }
.ny-brand { flex: 1; min-width: 0; line-height: 1.35; }
.ny-brand b { display: block; font-size: 15px; font-weight: 800; letter-spacing: -.2px; }
.ny-brand b span { background: var(--grad-lin); -webkit-background-clip: text; background-clip: text; color: transparent; }
.ny-brand small { display: block; font-size: 11px; color: var(--muted); }
.ny-iconbtn { width: 32px; height: 32px; border-radius: 10px; display: grid; place-items: center; color: var(--muted); transition: background .15s, color .15s; flex: none; }
.ny-iconbtn:hover { background: var(--surface3); color: var(--text); }
.ny-iconbtn svg { width: 18px; height: 18px; }
.ny-body { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; padding: 12px 14px 10px; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: var(--line2) transparent; }
.ny-body::-webkit-scrollbar { width: 8px; } .ny-body::-webkit-scrollbar-thumb { background: var(--line2); border-radius: 8px; }
.ny-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 14px 10px; border-top: 1px solid var(--line); font-size: 11px; color: var(--faint); flex-wrap: wrap; }
.ny-foot b { color: var(--muted); font-weight: 600; }
.ny-foot a { color: var(--accent); font-weight: 600; }
.ny-foot a:hover { text-decoration: underline; }
.ny-kbd { font-family: ui-monospace, Consolas, monospace; font-size: 10.5px; direction: ltr; padding: 1px 6px; border: 1px solid var(--line2); border-radius: 6px; color: var(--muted); }

/* ---------- کارت محصول ---------- */
.ny-prod { display: grid; grid-template-columns: 64px 1fr; gap: 12px; align-items: start; }
.ny-thumb { width: 64px; height: 64px; border-radius: 14px; background: #fff; object-fit: contain; border: 1px solid var(--line); }
.ny-thumb-ph { display: grid; place-items: center; color: var(--faint); background: var(--surface3); }
.ny-ptitle { font-weight: 700; font-size: 13.5px; line-height: 1.55; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.ny-tags { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; }
.ny-tag { display: inline-flex; align-items: center; gap: 5px; height: 22px; padding: 0 8px; border-radius: 7px; background: var(--chip); border: 1px solid var(--line); font-size: 11px; color: var(--muted); white-space: nowrap; }
.ny-tag b { color: var(--text); font-weight: 600; }
.ny-tag.ny-model b { direction: ltr; unicode-bidi: isolate; font-family: ui-monospace, Consolas, monospace; font-size: 11px; }
.ny-swatch { width: 11px; height: 11px; border-radius: 50%; flex: none; border: 1px solid rgba(127,127,127,.45); }
.ny-swatch.ny-multi { background: conic-gradient(#f44336, #ffeb3b, #4caf50, #2196f3, #9c27b0, #f44336) !important; }
.ny-pprice { margin-top: 7px; font-size: 12px; color: var(--muted); }
.ny-pprice b { color: var(--text); font-size: 14px; font-weight: 800; }

.ny-search { display: flex; gap: 8px; margin-top: 12px; }
.ny-input { flex: 1; min-width: 0; height: 40px; border-radius: 12px; border: 1px solid var(--line2); background: var(--surface2); padding: 0 12px; outline: none; font-size: 13px; transition: border-color .15s; }
.ny-input:focus { border-color: var(--accent); }
.ny-primary { --r: 12px; --ring-fill: var(--surface3); --ring-size: 340%; height: 40px; padding: 0 16px; display: inline-flex; align-items: center; gap: 6px; font-weight: 700; color: var(--text); white-space: nowrap; transition: transform .15s; }
.ny-primary:active { transform: scale(.96); }
.ny-primary svg { width: 16px; height: 16px; }
.ny-qs { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }
.ny-qchip { height: 24px; padding: 0 9px; border-radius: 8px; border: 1px dashed var(--line2); font-size: 11px; color: var(--muted); direction: auto; unicode-bidi: plaintext; }
.ny-qchip:hover { color: var(--text); border-color: var(--accent); }
.ny-qchip.ny-on { border-style: solid; border-color: var(--accent); color: var(--text); }

/* ---------- نوار دسته‌بندی و فروشگاه‌ها ---------- */
.ny-sec { margin-top: 14px; }
.ny-sec-h { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 7px; font-size: 11.5px; color: var(--muted); font-weight: 600; }
.ny-row { display: flex; flex-wrap: wrap; gap: 6px; padding-bottom: 3px; }
.ny-row::-webkit-scrollbar { display: none; }
.ny-wrap { flex-wrap: wrap; overflow: visible; }
.ny-chip { flex: none; display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 11px; border-radius: 10px; background: var(--chip); border: 1px solid var(--line); font-size: 12px; color: var(--muted); white-space: nowrap; transition: background .15s, color .15s, border-color .15s; }
.ny-chip:hover { color: var(--text); border-color: var(--line2); }
.ny-chip.ny-on { background: var(--chip-on); color: var(--text); border-color: var(--accent); }
.ny-chip .ny-ai { font-size: 10px; color: var(--accent2); }
.ny-chip[disabled] { opacity: .55; cursor: default; }
.ny-store .ny-sdot { width: 8px; height: 8px; border-radius: 50%; background: var(--faint); flex: none; }
.ny-store .ny-cnt { min-width: 18px; height: 18px; padding: 0 5px; border-radius: 6px; display: inline-grid; place-items: center; font-size: 10.5px; font-weight: 700; background: var(--surface3); color: var(--text); }
.ny-store[data-st="searching"] .ny-sdot, .ny-store[data-st="retry"] .ny-sdot, .ny-store[data-st="pending"] .ny-sdot { animation: ny-blink 1s ease-in-out infinite; }
.ny-store[data-st="searching"] .ny-sdot { background: var(--accent); }
.ny-store[data-st="retry"] .ny-sdot { background: var(--warn); }
.ny-store[data-st="done"] .ny-sdot { background: var(--good); }
.ny-store[data-st="empty"] .ny-sdot { background: transparent; border: 1px solid var(--faint); }
.ny-store[data-st="error"] .ny-sdot { background: var(--bad); }
.ny-store[data-st="error"], .ny-store[data-st="empty"] { opacity: .7; }
.ny-spin { width: 12px; height: 12px; border-radius: 50%; border: 1.5px solid var(--line2); border-top-color: var(--accent); animation: ny-rot2 .8s linear infinite; }
@keyframes ny-blink { 50% { opacity: .3; } }
@keyframes ny-rot2 { to { transform: rotate(1turn); } }
.ny-progress { height: 2px; border-radius: 2px; background: var(--line); overflow: hidden; margin-top: 8px; }
.ny-progress i { display: block; height: 100%; width: 0; background: var(--grad-lin); transition: width .35s ease; }

/* ---------- خلاصه / ارزان‌ترین ---------- */
.ny-best { --r: 16px; --ring-fill: var(--surface2); --ring-size: 300%; padding: 12px 14px; margin-top: 14px; display: grid; gap: 4px; }
.ny-best .ny-l1 { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12px; color: var(--muted); }
.ny-best .ny-l2 { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.ny-best .ny-big { font-size: 20px; font-weight: 900; letter-spacing: -.3px; }
.ny-best .ny-st { font-size: 12.5px; font-weight: 700; }
.ny-save { font-size: 12px; font-weight: 700; color: var(--good); }
.ny-save.ny-neg { color: var(--muted); font-weight: 500; }
.ny-alert { margin-top: 10px; padding: 9px 12px; border-radius: 12px; border: 1px solid var(--line2); background: var(--surface2); font-size: 12px; display: flex; gap: 8px; align-items: flex-start; }
.ny-alert svg { width: 16px; height: 16px; flex: none; margin-top: 2px; color: var(--warn); }
.ny-alert b { font-weight: 700; }

/* ---------- لیست نتایج ---------- */
.ny-list { display: grid; gap: 8px; margin-top: 10px; }
.ny-item { display: grid; grid-template-columns: 52px 1fr auto; gap: 10px; align-items: center; padding: 9px 10px; border-radius: 14px; background: var(--surface2); border: 1px solid transparent; transition: border-color .15s, transform .15s, background .15s; animation: ny-in .38s cubic-bezier(.2,.8,.2,1) both; position: relative; }
.ny-item:hover { border-color: var(--line2); background: var(--surface3); }
.ny-item.ny-cheapest { border-color: var(--good); }
.ny-item.ny-na { opacity: .55; }
@keyframes ny-in { from { opacity: 0; transform: translate3d(0,6px,0); } to { opacity: 1; transform: none; } }
.ny-img { width: 52px; height: 52px; border-radius: 11px; background: #fff; object-fit: contain; border: 1px solid var(--line); }
.ny-img-ph { display: grid; place-items: center; font-weight: 800; font-size: 18px; color: #fff; border: 0; }
.ny-it { min-width: 0; }
.ny-it-t { font-size: 12.5px; font-weight: 600; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.ny-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; margin-top: 4px; font-size: 11px; color: var(--muted); }
.ny-sname { display: inline-flex; align-items: center; gap: 4px; font-weight: 700; color: var(--text); }
.ny-sname i { width: 7px; height: 7px; border-radius: 50%; display: inline-block; }
.ny-badge { height: 18px; padding: 0 6px; border-radius: 6px; font-size: 10px; font-weight: 700; display: inline-flex; align-items: center; background: var(--surface3); color: var(--muted); }
.ny-badge.ny-exact { color: var(--good); }
.ny-badge.ny-similar { color: var(--warn); }
.ny-badge.ny-weak { color: var(--faint); }
.ny-badge.ny-cheap { background: var(--good); color: #062b1b; }
.ny-badge.ny-self { background: var(--accent); color: #0b1a33; }
.ny-badge.ny-mcp { color: var(--accent2); }
.ny-colors { display: inline-flex; gap: 3px; align-items: center; }
.ny-colors .ny-swatch { width: 10px; height: 10px; }
.ny-pr { text-align: left; white-space: nowrap; }
.ny-pr b { display: block; font-size: 14px; font-weight: 800; }
.ny-pr s { display: block; font-size: 11px; color: var(--faint); }
.ny-pr .ny-diff { display: block; font-size: 10.5px; font-weight: 700; }
.ny-pr .ny-diff.ny-up { color: var(--bad); } .ny-pr .ny-diff.ny-down { color: var(--good); }
.ny-offers { grid-column: 1 / -1; display: grid; gap: 4px; margin-top: 2px; }
.ny-offer { display: flex; justify-content: space-between; gap: 8px; padding: 6px 10px; border-radius: 9px; background: var(--surface); font-size: 11.5px; }
.ny-offer:hover { background: var(--chip-on); }
.ny-linkbtn { font-size: 11px; color: var(--accent); font-weight: 600; }
.ny-more { --r: 12px; --ring-fill: var(--surface2); width: 100%; height: 38px; margin-top: 10px; font-weight: 700; font-size: 12px; color: var(--text); display: flex; align-items: center; justify-content: center; gap: 6px; }
.ny-empty { text-align: center; padding: 18px 8px; color: var(--muted); font-size: 12.5px; }
.ny-err { color: var(--bad); }

/* ---------- لودینگ: رادار + اسکلتون ---------- */
.ny-loading { display: grid; justify-items: center; gap: 10px; padding: 14px 0 4px; }
.ny-radar { width: 120px; height: 120px; border-radius: 50%; position: relative; overflow: hidden; background: radial-gradient(circle, var(--surface2) 0 62%, var(--surface3) 100%); border: 1px solid var(--line2); }
.ny-radar .ny-rg { position: absolute; border-radius: 50%; border: 1px solid var(--line2); inset: 20%; }
.ny-radar .ny-rg.r2 { inset: 38%; }
.ny-radar .ny-ax { position: absolute; left: 50%; top: 0; bottom: 0; width: 1px; background: var(--line); }
.ny-radar .ny-ay { position: absolute; top: 50%; left: 0; right: 0; height: 1px; background: var(--line); }
.ny-radar .ny-sweep { position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(from 0deg, transparent 0deg, transparent 280deg, rgba(138,180,248,.08) 300deg, rgba(138,180,248,.55) 360deg); animation: ny-rot2 1.7s linear infinite; will-change: transform; }
.ny[data-theme="light"] .ny-radar .ny-sweep { background: conic-gradient(from 0deg, transparent 0deg, transparent 280deg, rgba(26,115,232,.06) 300deg, rgba(26,115,232,.45) 360deg); }
.ny-radar .ny-blip { position: absolute; width: 6px; height: 6px; border-radius: 50%; animation: ny-blip 1.7s ease-out infinite both; }
.ny-radar .ny-ping { position: absolute; inset: 46%; border-radius: 50%; border: 1px solid var(--accent); animation: ny-ping 1.7s ease-out infinite; }
@keyframes ny-blip { 0%, 40% { opacity: 0; transform: scale(.4); } 55% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(.8); } }
@keyframes ny-ping { from { transform: scale(1); opacity: .9; } to { transform: scale(9); opacity: 0; } }
.ny-ltxt { font-size: 12px; color: var(--muted); text-align: center; }
.ny-ltxt b { color: var(--text); }
.ny-skel { position: relative; overflow: hidden; background: var(--surface2); border-radius: 14px; }
.ny-skel::after { content: ""; position: absolute; inset: 0; transform: translate3d(100%,0,0); background: linear-gradient(90deg, transparent, rgba(255,255,255,.06), transparent); animation: ny-shim 1.3s ease-in-out infinite; will-change: transform; }
.ny[data-theme="light"] .ny-skel::after { background: linear-gradient(90deg, transparent, rgba(255,255,255,.75), transparent); }
@keyframes ny-shim { to { transform: translate3d(-100%,0,0); } }
.ny-skrow { height: 70px; display: grid; grid-template-columns: 52px 1fr 70px; gap: 10px; align-items: center; padding: 9px 10px; }
.ny-skrow .a, .ny-skrow .b, .ny-skrow .c { background: var(--surface3); border-radius: 8px; }
.ny-skrow .a { width: 52px; height: 52px; border-radius: 11px; }
.ny-skrow .b { height: 12px; box-shadow: 0 18px 0 -2px var(--surface3); width: 85%; }
.ny-skrow .c { height: 16px; }

/* ---------- تاریخچه ---------- */
.ny-hist { margin-top: 14px; padding: 12px; border-radius: 16px; background: var(--surface2); border: 1px solid var(--line); }
.ny-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin: 8px 0 6px; }
.ny-stat { padding: 7px 8px; border-radius: 10px; background: var(--surface); border: 1px solid var(--line); }
.ny-stat small { display: block; font-size: 10.5px; color: var(--muted); }
.ny-stat b { font-size: 12.5px; font-weight: 800; }
.ny-up { color: var(--bad); } .ny-down { color: var(--good); }
.ny-chart { position: relative; margin-top: 4px; }
.ny-chart svg { width: 100%; height: auto; overflow: visible; }
.ny-chart .ny-tip { position: absolute; top: 0; transform: translateX(-50%); pointer-events: none; background: var(--surface3); border: 1px solid var(--line2); border-radius: 8px; padding: 3px 8px; font-size: 11px; white-space: nowrap; opacity: 0; transition: opacity .12s; }
.ny-chart:hover .ny-tip { opacity: 1; }
.ny-chart .ny-tip:empty { display: none; }
.ny-axis { direction: ltr; }
.ny-axis > span { unicode-bidi: isolate; }
:where(.ny-panel button, .ny-fab) > svg { width: 16px; height: 16px; flex: none; }
.ny-watch { --r: 11px; --ring-fill: var(--surface); height: 34px; padding: 0 12px; display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 700; }
.ny-watch svg { width: 15px; height: 15px; }
.ny-watch.ny-on { color: var(--good); }

/* ---------- اعلان کوچک ---------- */
.ny-toast { position: fixed; left: 50%; bottom: 28px; transform: translate3d(-50%, 20px, 0); opacity: 0; z-index: 9; padding: 9px 16px; border-radius: 12px; background: var(--surface3); color: var(--text); border: 1px solid var(--line2); font-size: 12.5px; box-shadow: var(--shadow); transition: transform .3s cubic-bezier(.2,.8,.2,1), opacity .3s; pointer-events: none; }
.ny-toast.ny-show { transform: translate3d(-50%, 0, 0); opacity: 1; }

@media (max-width: 520px) { .ny-panel { width: calc(100vw - 12px); } .ny-best .ny-big { font-size: 18px; } }
`;
})(typeof globalThis !== 'undefined' ? globalThis : self);
