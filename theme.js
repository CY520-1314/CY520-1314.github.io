/* 主题切换（ES5，兼容旧浏览器）
   两套主题样式表在 <head> 里各一个 <link>，用 media 属性开关：
   media="all" 才生效，media="not all" 保留已下载的文件但不应用。
   切换 = 只改 media → 不重新加载 → 不会出现无样式纯文本、也不会闪。
   切换后派发 blogthemechange 事件，供 React 应用与玻璃组件同步更新。 */
(function () {
  var KEY = 'blog-theme';
  var DEFAULT = 'sakura';
  var IDS = { sakura: 'theme-sakura', 'liquid-glass': 'theme-liquid-glass' };

  function readTheme() {
    var t = null;
    try { t = localStorage.getItem(KEY); } catch (e) {}
    return (t && IDS[t]) ? t : DEFAULT;
  }
  function setTheme(t) {
    try { localStorage.setItem(KEY, t); } catch (e) {}
  }
  function applyTheme(t) {
    if (!IDS[t]) t = DEFAULT;
    for (var id in IDS) {
      var el = document.getElementById(IDS[id]);
      if (el) el.media = (id === t) ? 'all' : 'not all';
    }
    document.documentElement.setAttribute('data-theme', t);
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
