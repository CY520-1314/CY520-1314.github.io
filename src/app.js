/* 站点 React 应用（React 15.6.2 + ES5，兼容旧浏览器）
   - 由 body[data-page] 决定渲染哪一页：index / settings / tools / articles
   - 液态玻璃模块统一通过 src/glass.js 的 <Glass> 组件挂载
   - 引擎不可用（无 WebGL / customElements / ResizeObserver）时保留纯 DOM 回退
   脚本顺序：react → react-dom → glass.js → 本文件 → deck.js */
(function () {
  'use strict';
  var R = window.React, D = window.ReactDOM, LGR = window.LiquidGlassReact;
  if (!R || !D || !LGR) return;
  var h = R.createElement;
  var Glass = LGR.Glass;
  var Runtime = LGR.Runtime;

  var PAGE = (document.body && document.body.getAttribute('data-page')) || 'index';

  function readTheme() {
    return 'sakura';
  }
  function readDark() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) { return false; }
  }

  /* 按钮配色：选中 = 粉底；未选中 = 通透玻璃 */
  function btnActive(dark) {
    return dark
      ? { tintColor: [211 / 255, 154 / 255, 182 / 255, 0.92], surfaceColor: [0, 0, 0, 0], labelColor: [26 / 255, 18 / 255, 24 / 255, 1] }
      : { tintColor: [168 / 255, 106 / 255, 134 / 255, 1], surfaceColor: [0, 0, 0, 0], labelColor: [1, 1, 1, 1] };
  }
  function btnIdle(dark) {
    return dark
      ? { tintColor: [0, 0, 0, 0], surfaceColor: [1, 1, 1, 0.14], labelColor: [1, 1, 1, 0.92] }
      : { tintColor: [0, 0, 0, 0], surfaceColor: [1, 1, 1, 0.32], labelColor: [51 / 255, 38 / 255, 47 / 255, 1] };
  }

  var NAV_MAP = { 'nav-home': 'index.html', 'nav-settings': 'settings.html', 'nav-tools': 'tools.html', 'nav-articles': 'articles.html' };
  var NAV_ITEMS = [
    { id: 'nav-home', label: '首页' },
    { id: 'nav-settings', label: '设置' },
    { id: 'nav-tools', label: '工具' },
    { id: 'nav-articles', label: '文章' }
  ];

  /* ── 顶栏胶囊 + 展开菜单（玻璃面板为背景，菜单项为普通文字行） ── */
  var Nav = R.createClass({
    displayName: 'Nav',
    getInitialState: function () { return { open: false }; },
    toggle: function (force) {
      var open = (typeof force === 'boolean') ? force : !this.state.open;
      this.setState({ open: open });
    },
    handleBurger: function () { this.toggle(); },
    handleMask: function () { this.toggle(false); },
    render: function () {
      var p = this.props, open = this.state.open;
      var brand = (p.page === 'settings')
        ? h('span', { className: 'brand brand-avatar' },
            h('img', { src: 'avatar.jpg', alt: '我的头像', width: 38, height: 38 }))
        : h('span', { className: 'brand' }, '久留美');
      var burger = h('button', {
        className: 'burger', id: 'burger', type: 'button',
        'aria-label': '菜单', 'aria-expanded': open ? 'true' : 'false',
        onClick: this.handleBurger
      }, h('span', null), h('span', null), h('span', null));
      if (!p.liquid) {
        return h('div', { className: 'nav-wrap' },
          h('nav', { className: 'nav glass lq-surface' + (open ? ' open' : ''), id: 'nav', role: 'navigation', 'aria-label': '主导航' },
            brand,
            burger
          ),
          h('div', { className: 'menu glass', id: 'menu' },
            NAV_ITEMS.map(function (it) {
              return h('a', {
                key: it.id, href: NAV_MAP[it.id], draggable: false,
                onClick: function () { this.toggle(false); }.bind(this)
              }, it.label);
            }, this)
          ),
          h('div', { className: 'navmask', id: 'navmask', onClick: this.handleMask })
        );
      }
      return h('div', { className: 'nav-wrap' },
        h('nav', { className: 'nav glass lq-surface' + (open ? ' open' : ''), id: 'nav', role: 'navigation', 'aria-label': '主导航' },
          brand,
          burger
        ),
        h('div', { className: 'menu glass', id: 'menu' },
          NAV_ITEMS.map(function (it) {
            return h('a', {
              key: it.id, href: NAV_MAP[it.id], draggable: false,
              onClick: function () { this.toggle(false); }.bind(this)
            }, it.label);
          }, this)
        ),
        h('div', { className: 'navmask', id: 'navmask', onClick: this.handleMask })
      );
    }
  });

  /* ── 首页 ── */
  var ARCH_NATIVE = [
    { no: '02', title: '后端与托管', desc: '新主机服务器托管站点：PHP 8.4、SQLite 记录访问量、/api 提供统计与行情代理；GitHub Pages 同步保留，域名 github.xitide.top。' },
    { no: '01', title: '前端与渲染', desc: '由 HTML、CSS、JavaScript 写成，React 15.6.2 用 ES5 渲染界面；静态 HTML 先给出首屏，再由 React 接管交互，不经过框架构建。' },
    { no: '03', title: '主题与构建', desc: 'theme.js 负责主题样式开关；Node 脚本打包 CSS、生成页面与首屏关键样式；设置页可调模糊、亮度、宽度与缩放。' }
  ];

  var ARCH_LIQUID = [
    { no: '02', title: '后端与托管', glass: true, desc: '服务器跑 PHP 与 SQLite：访问记录、文章浏览量、K 线统计都由服务器保存；/api 代理行情接口；GitHub Pages 作为备用入口。' },
    { no: '01', title: '前端与渲染', glass: false, desc: '同样由 HTML、CSS、JavaScript 与 React 15.6.2 写成；导航栏与展开菜单使用 .glass 表面样式，首页卡片是带 backdrop-filter 的玻璃卡片。' },
    { no: '03', title: '主题与构建', glass: true, desc: 'theme.js 切换主题；Node 脚本打包 CSS、生成页面；设置面板由设置模块统一控制模糊、透明、缩放等参数。' }
  ];

  var HomePage = R.createClass({
    displayName: 'HomePage',
    render: function () {
      var p = this.props;
      var header = h('header', null,
        h('figure', { className: 'portrait enter' },
          h('img', { src: 'avatar.jpg', alt: '我的头像', width: 112, height: 112 })
        ),
        h('div', { className: 'hero-text' },
          h('p', { className: 'kicker enter' }, 'Personal Blog'),
          h('h1', { className: 'enter' }, '久留美'),
          h('p', { className: 'intro enter' },
            '这里是久留美，我的个人博客。', h('em', null, '读过的、写下的、做过的'), '，都会慢慢存进来。')
        )
      );
      var archFor = p.liquid ? 'liquid' : 'sakura';
      var archData = p.liquid ? ARCH_LIQUID : ARCH_NATIVE;
      var archSection = h('section', { className: 'arch', 'aria-labelledby': 'arch-title' },
        h('p', { className: 'arch-kicker enter' }, 'Site Map'),
        h('h2', { className: 'arch-title enter', id: 'arch-title' }, '博客架构'),
        h('div', { className: 'arch-deck enter', 'data-for': archFor, tabIndex: 0, role: 'group', 'aria-label': '博客架构' },
          archData.map(function (c, i) {
            return h('article', { key: c.no, className: 'arch-card', 'aria-hidden': i === 0 ? 'false' : 'true' },
              p.liquid
                ? h('div', { className: 'arch-head' },
                    h('span', { className: 'arch-no' }, c.no),
                    h('h3', null, c.title),
                    c.glass ? h('span', { className: 'glass-tag' }, '玻璃UI') : null
                  )
                : h('span', { className: 'arch-no' }, c.no),
              p.liquid ? null : h('h3', null, c.title),
              h('p', null, c.desc)
            );
          })
        ),
        h('nav', { className: 'arch-dots enter', 'data-for': archFor, 'aria-label': '卡片指示器' },
          archData.map(function (c, i) {
            return h('button', {
              key: c.no,
              type: 'button',
              className: 'arch-dot',
              'data-arch-to': String(i),
              'aria-label': '第 ' + (i + 1) + ' 张卡片',
              'aria-current': i === 0 ? 'true' : undefined
            });
          })
        ),
        h('p', { className: 'arch-hint enter', 'data-for': archFor }, '上下轻扫或按键换卡')
      );
      var viewsSection = h('section', { className: 'views', 'aria-labelledby': 'views-title' },
        h('p', { className: 'views-kicker enter' }, 'Site Views'),
        h('h2', { className: 'views-title enter', id: 'views-title' }, '站点浏览量'),
        h('div', { className: 'views-summary enter', id: 'views-summary' },
          h('div', null, h('span', null, '累计浏览'), h('b', null, '—')),
          h('div', null, h('span', null, '今日浏览'), h('b', null, '—')),
          h('div', null, h('span', null, '今日访客'), h('b', null, '—')),
          h('div', null, h('span', null, '今日占比'), h('b', null, '—'))
        ),
        h('div', { className: 'views-legend' },
          h('span', null, h('i', { className: 'k-up' }), '上涨日'),
          h('span', null, h('i', { className: 'k-down' }), '下跌日')
        ),
        h('div', { className: 'views-chart kline enter', id: 'views-chart' },
          h('p', { className: 'k-empty' }, '正在加载浏览量…')
        ),
        h('div', { className: 'views-table-wrap enter', id: 'views-table' })
      );
      if (!p.liquid) {
        return h('div', { className: 'wrap', id: 'top' }, header, archSection, viewsSection);
      }
      return h('div', { className: 'wrap', id: 'top' },
        header,
        archSection,
        viewsSection,
        h('div', { className: 'credit enter' },
          h('h2', null, '制作信息'),
          h('p', null, 'React · Liquid Glass 组件库 · HTML/CSS/JavaScript')
        )
      );
    }
  });

  /* ── 其余页面：直接使用构建脚本生成的静态 HTML，由对应脚本增强 ── */
  function bootModules() {
    var page = PAGE;
    if (page === 'index' && window.BlogViews) window.BlogViews.init();
    if (page === 'settings' && window.BlogSettings) {
      var el = document.getElementById('settings-panel');
      if (el) window.BlogSettings.mount(el);
    }
    if (page === 'tools' && window.BlogTools) window.BlogTools.refresh();
    if (page === 'articles' && window.BlogArticles && window.BlogArticles.initList) window.BlogArticles.initList();
    if (page === 'article' && window.BlogArticles && window.BlogArticles.initArticle) window.BlogArticles.initArticle();
  }

  /* ── 根组件 ── */

  var App = R.createClass({
    displayName: 'App',
    getInitialState: function () {
      return { theme: readTheme(), dark: readDark(), page: PAGE };
    },
    componentDidMount: function () {
      var self = this;
      this._onTheme = function () {
        var t = readTheme();
        if (t !== self.state.theme) self.setState({ theme: t });
        if (t === 'liquid-glass') { try { Runtime.begin(); } catch (e) {} }
        if (window.LiquidButtons) window.LiquidButtons.init();
      };
      this._onMedia = function () {
        var d = readDark();
        if (d !== self.state.dark) self.setState({ dark: d });
      };
      window.addEventListener('blogthemechange', this._onTheme);
      if (window.matchMedia) {
        try {
          var mq = window.matchMedia('(prefers-color-scheme: dark)');
          if (mq.addEventListener) mq.addEventListener('change', this._onMedia);
          else if (mq.addListener) mq.addListener(this._onMedia);
          this._mq = mq;
        } catch (e) {}
      }
      randomizeEnter();
      if (window.LiquidButtons) window.LiquidButtons.init();
      if (this.state.theme === 'liquid-glass') { try { Runtime.begin(); } catch (e) {} }
      bootModules();
    },
    componentWillUnmount: function () {
      if (this._onTheme) window.removeEventListener('blogthemechange', this._onTheme);
      if (this._mq) {
        try {
          if (this._mq.removeEventListener) this._mq.removeEventListener('change', this._onMedia);
          else if (this._mq.removeListener) this._mq.removeListener(this._onMedia);
        } catch (e) {}
      }
    },
    componentDidUpdate: function () {
      randomizeEnter();
      if (window.LiquidButtons) window.LiquidButtons.init();
    },
    render: function () {
      var s = this.state;
      var pageEl;
      var liquid = s.theme === 'liquid-glass';
      if (s.page === 'index') {
        pageEl = h(HomePage, { theme: s.theme, dark: s.dark, liquid: liquid });
      } else if (typeof window.__PAGE_BODY__ === 'string') {
        pageEl = h('div', {
          className: 'react-body',
          dangerouslySetInnerHTML: { __html: window.__PAGE_BODY__ }
        });
      } else {
        pageEl = h(HomePage, { theme: s.theme, dark: s.dark, liquid: liquid });
      }
      return h('div', { className: 'app' },
        h(Nav, { theme: s.theme, dark: s.dark, page: s.page, liquid: liquid }),
        pageEl
      );
    }
  });

  /* 首次进入：内容随机顺序出现（同一元素只分配一次） */
  function randomizeEnter() {
    var els = document.querySelectorAll('.enter');
    if (!els.length) return;
    var list = [];
    for (var i = 0; i < els.length; i++) {
      if (els[i].getAttribute('data-enter-set')) continue;
      els[i].setAttribute('data-enter-set', '1');
      list.push(els[i]);
    }
    if (!list.length) return;
    var n = list.length;
    var order = [];
    for (var a = 0; a < n; a++) order.push(a);
    for (var j = n - 1; j > 0; j--) {
      var k = Math.floor(Math.random() * (j + 1));
      var tmp = order[j]; order[j] = order[k]; order[k] = tmp;
    }
    for (var m = 0; m < n; m++) {
      var slot = order[m] * 0.07;
      list[m].style.setProperty('--enter-delay', (0.04 + slot).toFixed(2) + 's');
    }
  }

  function mount() {
    var root = document.getElementById('root');
    if (!root) return;
    var saved = root.innerHTML;
    try {
      D.render(h(App, null), root);
      document.documentElement.setAttribute('data-react', '1');
    } catch (err) {
      if (window.console && console.error) console.error('[app] render failed:', err);
      document.documentElement.removeAttribute('data-react');
      try { root.innerHTML = saved; } catch (e2) {}
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
