/*!
 * نرخ‌یاب هوشمند — سند Offscreen (فقط برای DOMParser؛ Service Worker به DOM دسترسی ندارد)
 * سازنده: محمد سیدمحمدی
 */
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.target !== 'offscreen') return false;
  if (msg.type === 'parse-cards') {
    let items = [];
    try { items = self.NY.cards.parseHtml(msg.html, msg.base, msg.unit, msg.limit); } catch (e) { console.warn('[NerkhYaab] parse', e); }
    sendResponse({ items });
  }
  return false;
});
