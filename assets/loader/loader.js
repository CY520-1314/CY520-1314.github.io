/* 站内统一的加载动画组件（红蓝杠杆）：CSS 由本脚本注入，HTML 由 SiteLoader.html() 给出。
   用法：<script src="assets/loader/loader.js"></script>；任何需要加载的地方调用 SiteLoader.html()
   或直接用类名：<span class="rb-loader"><i class="rb-red"></i><i class="rb-blue"></i></span> */
(function () {
  'use strict';
  if (window.SiteLoader) return;
  var CSS = ''
    + '.rb-loader{position:relative;display:inline-block;width:30px;height:34px;vertical-align:middle;flex:0 0 auto}'
    + '.rb-loader i{position:absolute;top:0;display:block;width:10px;height:18px;border-radius:3px}'
    + '.rb-loader i::before{content:"";position:absolute;left:50%;top:-4px;bottom:-4px;width:1px;border-radius:1px;transform:translateX(-50%);background:currentColor}'
    + '.rb-loader .rb-red{left:2px;color:#e2556f;background:#e2556f;animation:rb-down 1.05s cubic-bezier(.45,0,.2,1) infinite alternate}'
    + '.rb-loader .rb-blue{right:2px;color:#3f7fd6;background:#3f7fd6;animation:rb-up 1.05s cubic-bezier(.45,0,.2,1) infinite alternate}'
    + '@keyframes rb-up{0%{transform:translateY(14px)}100%{transform:translateY(0)}}'
    + '@keyframes rb-down{0%{transform:translateY(0)}100%{transform:translateY(14px)}}'
    + '.rb-loader.is-lg{width:40px;height:46px}'
    + '.rb-loader.is-lg i{width:14px;height:24px;border-radius:4px}'
    + '.rb-loader.is-lg i::before{top:-6px;bottom:-6px;width:2px}'
    + '.rb-loader.is-lg .rb-red{left:2px;animation:rb-down-lg 1.05s cubic-bezier(.45,0,.2,1) infinite alternate}'
    + '.rb-loader.is-lg .rb-blue{right:2px;animation:rb-up-lg 1.05s cubic-bezier(.45,0,.2,1) infinite alternate}'
    + '@keyframes rb-up-lg{0%{transform:translateY(19px)}100%{transform:translateY(0)}}'
    + '@keyframes rb-down-lg{0%{transform:translateY(0)}100%{transform:translateY(19px)}}'
    + '.rb-loader.is-sm{width:22px;height:26px}'
    + '.rb-loader.is-sm i{width:8px;height:14px;border-radius:2px}'
    + '.rb-loader.is-sm i::before{top:-3px;bottom:-3px}'
    + '.rb-loader.is-sm .rb-red{left:1px;animation:rb-down-sm 1.05s cubic-bezier(.45,0,.2,1) infinite alternate}'
    + '.rb-loader.is-sm .rb-blue{right:1px;animation:rb-up-sm 1.05s cubic-bezier(.45,0,.2,1) infinite alternate}'
    + '@keyframes rb-up-sm{0%{transform:translateY(10px)}100%{transform:translateY(0)}}'
    + '@keyframes rb-down-sm{0%{transform:translateY(0)}100%{transform:translateY(10px)}}'
    + '.rb-loader-host{display:inline-flex;align-items:center;justify-content:center;min-height:34px}'
    + '.rb-loader-host.is-block{display:flex;width:100%;padding:14px 0}'
    + '@media (prefers-reduced-motion: reduce){.rb-loader i{animation:none}.rb-loader .rb-red{transform:translateY(0)}.rb-loader .rb-blue{transform:translateY(14px)}}';
  function inject() {
    if (document.getElementById('rb-loader-css')) return;
    var st = document.createElement('style');
    st.id = 'rb-loader-css';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }
  function html(size) {
    var cls = 'rb-loader' + (size ? ' is-' + size : '');
    return '<span class="' + cls + '" role="status" aria-label="正在加载"><i class="rb-red"></i><i class="rb-blue"></i></span>';
  }
  function mount(el, size) {
    if (!el) return;
    el.innerHTML = html(size);
    if (el.classList) el.classList.add('rb-loader-host');
  }
  /* 把页面里残留的“正在加载/加载…”文字占位统一替换成动画 */
  function isLoaderText(t) { return /^(正在加载|加载中|加载)/.test((t || '').replace(/\s+/g, '')); }
  function scan(root) {
    root = root || document.body;
    if (!root) return;
    var list = root.querySelectorAll('.loading, .k-empty, .tool-empty, .empty, li, p, span, div');
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (!el || el.__rbDone) continue;
      if (el.children && el.children.length) continue;
      /* 不要替换整页加载遮罩自己的文字，也不要嵌入在加载动画/灯箱内部 */
      if (el.closest && el.closest('.loader, #loader, .rb-loader, .img-lightbox')) continue;
      if (el.classList && (el.classList.contains('loader-text') || el.classList.contains('rb-loader'))) continue;
      if (!isLoaderText(el.textContent)) continue;
      el.__rbDone = 1;
      el.innerHTML = html();
      if (el.classList) el.classList.add('rb-loader-host');
    }
  }
  inject();
  window.SiteLoader = { html: html, mount: mount, scan: scan, css: CSS };
  function ready() {
    inject();
    scan(document.body);
    if (window.MutationObserver) {
      var t = null;
      try {
        new MutationObserver(function () {
          if (t) return;
          t = setTimeout(function () { t = null; scan(document.body); }, 30);
        }).observe(document.body, { childList: true, subtree: true });
      } catch (e) {}
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
  else ready();
})();
