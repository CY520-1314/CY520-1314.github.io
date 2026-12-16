/* 主题切换（ES5，兼容旧浏览器）
   液态玻璃主题暂时禁用：这里只允许原生 sakura 主题。
   两套主题样式表仍在 <head> 里各一个 <link>，用 media 属性开关：
   media="all" 才生效，media="not all" 保留已下载的文件但不应用。
   液态玻璃的源文件与样式表保留，便于日后恢复。 */
(function () {
  var KEY = 'blog-theme';
  var DEFAULT = 'sakura';
  var IDS = { sakura: 'theme-sakura', 'liquid-glass': 'theme-liquid-glass' };

  function readTheme() {
    return DEFAULT;
  }
  function setTheme(t) {
    try { localStorage.setItem(KEY, DEFAULT); } catch (e) {}
  }
  function applyTheme(t) {
    t = DEFAULT;
    for (var id in IDS) {
      var el = document.getElementById(IDS[id]);
      if (el) el.media = (id === t) ? 'all' : 'not all';
    }
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem(KEY, t); } catch (e) {}
    if (window.LiquidButtons) window.LiquidButtons.init();
    try {
      var ev;
      if (typeof window.CustomEvent === 'function') {
        ev = new CustomEvent('blogthemechange', { detail: { theme: t } });
      } else {
        ev = document.createEvent('CustomEvent');
        ev.initCustomEvent('blogthemechange', false, false, { theme: t });
      }
      window.dispatchEvent(ev);
    } catch (e) {}
  }

  window.BlogTheme = { read: readTheme, set: setTheme, apply: applyTheme, KEY: KEY };
  applyTheme(readTheme());
})();
