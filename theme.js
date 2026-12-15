/* 主题切换（ES5，兼容旧浏览器）：localStorage 里存主题 id，换 theme.css */
(function () {
  var KEY = 'blog-theme';
  var DEFAULT = 'sakura';
  function readTheme() {
    var t = null;
    try { t = localStorage.getItem(KEY); } catch (e) {}
    return t || DEFAULT;
  }
  function setTheme(t) {
    try { localStorage.setItem(KEY, t); } catch (e) {}
  }
  function applyTheme(t) {
    var link = document.getElementById('theme-link');
    if (link) link.href = 'themes/' + t + '/theme.css';
    document.documentElement.setAttribute('data-theme', t);
    if (window.LiquidButtons) window.LiquidButtons.init();
  }
  window.BlogTheme = { read: readTheme, set: setTheme, apply: applyTheme, KEY: KEY };
  applyTheme(readTheme());
})();
