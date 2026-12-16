/* 站点 React 应用（React 15.6.2 + ES5，兼容旧浏览器）
   - 由 body[data-page] 决定渲染哪一页：index / settings / tools / articles
   - 液态玻璃模块统一通过 src/glass.js 的 <Glass> 组件挂载
   - 引擎不可用（无 WebGL / customElements / ResizeObserver）时保留纯 DOM 回退
   脚本顺序：react → react-dom → glass.js → 本文件 */
(function () {
  'use strict';
  var R = window.React, D = window.ReactDOM, LGR = window.LiquidGlassReact;
  if (!R || !D || !LGR) return;
  var h = R.createElement;
  var Glass = LGR.Glass;
  var Runtime = LGR.Runtime;

  var PAGE = (document.body && document.body.getAttribute('data-page')) || 'index';

  var ICON_HOME = 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z';
  var ICON_DISCOVER = 'M12 10.9c-.61 0-1.1.49-1.1 1.1s.49 1.1 1.1 1.1c.61 0 1.1-.49 1.1-1.1s-.49-1.1-1.1-1.1zM12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm2.19 12.19L6 18l3.81-8.19L18 6l-3.81 8.19z';
  var ICON_SET = 'M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.03 7.03 0 0 0-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.48.48 0 0 0-.48.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87a.49.49 0 0 0 .12.61l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.48-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.49.49 0 0 0-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z';

  function readTheme() {
    try { if (window.BlogTheme && window.BlogTheme.read) return window.BlogTheme.read(); } catch (e) {}
    return document.documentElement.getAttribute('data-theme') || 'sakura';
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

  /* ── 顶栏胶囊 + 展开菜单（菜单四项 = 液态玻璃 buttons 模块） ── */
  var Nav = R.createClass({
    displayName: 'Nav',
    getInitialState: function () { return { open: false }; },
    toggle: function (force) {
      var open = (typeof force === 'boolean') ? force : !this.state.open;
      this.setState({ open: open });
    },
    handleBurger: function () { this.toggle(); },
    handleMask: function () { this.toggle(false); },
    go: function (id) {
      var href = NAV_MAP[id];
      if (!href) return;
      this.setState({ open: false });
      window.location.href = href;
    },
    render: function () {
      var p = this.props, open = this.state.open;
      var brand = (p.page === 'settings')
        ? h('span', { className: 'brand brand-avatar' },
            h('img', { src: 'avatar.jpg', alt: '我的头像', width: 38, height: 38 }))
        : h('span', { className: 'brand' }, '未命名');
      var burger = h('button', {
        className: 'burger' + (p.liquid ? ' lq-btn lq-btn--icon' : ''), id: 'burger', type: 'button',
        'aria-label': '菜单', 'aria-expanded': open ? 'true' : 'false',
        onClick: this.handleBurger
      }, h('span', null), h('span', null), h('span', null));
      if (!p.liquid) {
        return h('div', { className: 'nav-wrap' },
          h('nav', { className: 'nav glass lq-surface' + (open ? ' open' : ''), id: 'nav', role: 'navigation', 'aria-label': '主导航' },
            brand,
            burger
          ),
          h('div', { className: 'menu glass lq-surface', id: 'menu' },
            NAV_ITEMS.map(function (it) {
              return h('a', {
                key: it.id, className: 'lq-btn', href: NAV_MAP[it.id], draggable: false,
                onClick: function () { this.toggle(false); }.bind(this)
              }, it.label);
            }, this)
          ),
          h('div', { className: 'navmask', id: 'navmask', onClick: this.handleMask })
        );
      }
      var items = NAV_ITEMS.map(function (it) {
        return {
          id: it.id, label: it.label, fullWidth: true,
          style: (p.page === 'index' && it.id === 'nav-home') ? btnActive(p.dark) : btnIdle(p.dark)
        };
      });
      var fallback = open ? NAV_ITEMS.map(function (it) {
        return h('a', {
          key: it.id, className: 'menu-fb lq-btn', href: NAV_MAP[it.id], draggable: false,
          onClick: function () { this.toggle(false); }.bind(this)
        }, it.label);
      }, this) : null;
      return h('div', { className: 'nav-wrap' },
        h('nav', { className: 'nav glass lq-surface' + (open ? ' open' : ''), id: 'nav', role: 'navigation', 'aria-label': '主导航' },
          brand,
          burger
        ),
        h('div', { className: 'menu glass lq-surface', id: 'menu' },
          h('div', { className: 'menu-body' },
            h(Glass, {
              mode: 'buttons', theme: p.theme, dark: p.dark,
              config: { buttons: { items: items, btnH: 48, gap: 16 } },
              onButtonTap: this.go
            }, fallback)
          )
        ),
        h('div', { className: 'navmask', id: 'navmask', onClick: this.handleMask })
      );
    }
  });

  /* ── 首页 ── */
  function cached(fn) {
    var store = {};
    return function (dark) {
      var k = dark ? 'd' : 'l';
      if (!store[k]) store[k] = fn(dark);
      return store[k];
    };
  }

  var TABS_HOME = cached(function () {
    return { tabs: [[
      { icon: ICON_HOME, label: '首页', viewport: 24 },
      { icon: ICON_DISCOVER, label: '文章', viewport: 24 },
      { icon: ICON_SET, label: '设置', viewport: 24 }
    ]] };
  });
  var TABS_THEME = cached(function () {
    return { tabs: [[
      { icon: ICON_DISCOVER, label: '原生', viewport: 24 },
      { icon: ICON_SET, label: '液态', viewport: 24 }
    ]] };
  });
  var LIQ_PAGE = cached(function (dark) {
    return { liquid: { label: '页面', style: dark
      ? { tintColor: [0, 0, 0, 0], surfaceColor: [1, 1, 1, 0.14], labelColor: [1, 1, 1, 0.92] }
      : 'pinkSurface' } };
  });
  var LIQ_COMP = cached(function (dark) {
    return { liquid: { label: '组件', style: dark
      ? { tintColor: [0, 0, 0, 0], surfaceColor: [1, 1, 1, 0.14], labelColor: [1, 1, 1, 0.92] }
      : 'pinkSurface' } };
  });
  var BTN_COMP = cached(function (dark) {
    return { buttons: { items: [{ id: 'arch-btn', label: '组件按钮', fullWidth: true, style: btnActive(dark) }], btnH: 48, gap: 16 } };
  });
  var STATE_ON = cached(function () { return { state: { toggleOn: true, sliderValue: 68, ratingValue: 3 } }; });

  var ARCH_MODULES = {
    pages: [
      { mode: 'single-bottom-tabs', name: '底部标签栏', config: TABS_HOME },
      { mode: 'liquid-button', name: '液态按钮', config: LIQ_PAGE },
      { mode: 'single-slider', name: '滑块', config: STATE_ON }
    ],
    theme: [
      { mode: 'single-toggle', name: '开关', config: STATE_ON },
      { mode: 'single-bottom-tabs', name: '底部标签栏', config: TABS_THEME },
      { mode: 'single-slider', name: '滑块', config: STATE_ON }
    ],
    comps: [
      { mode: 'buttons', name: '按钮组', config: BTN_COMP },
      { mode: 'rating', name: '评分', config: STATE_ON },
      { mode: 'liquid-button', name: '液态按钮', config: LIQ_COMP }
    ]
  };

  var ArchCard = R.createClass({
    displayName: 'ArchCard',
    getInitialState: function () { return { idx: 0 }; },
    next: function () {
      var n = this.props.modules.length;
      this.setState({ idx: (this.state.idx + 1) % n });
    },
    onKey: function (e) {
      var k = e.key || '', c = e.keyCode;
      if (k === 'Enter' || k === ' ' || c === 13 || c === 32) {
        e.preventDefault();
        this.next();
      }
    },
    render: function () {
      var p = this.props;
      var idx = this.state.idx % p.modules.length;
      var mod = p.modules[idx];
      var cfg = mod.config ? mod.config(p.dark) : null;
      return h('article', {
        className: 'arch-card enter', role: 'button', tabIndex: 0,
        'aria-label': p.title + '，点击切换液态玻璃模块',
        onClick: this.next, onKeyDown: this.onKey
      },
        h('div', { className: 'arch-head' },
          h('span', { className: 'arch-no' }, p.no),
          h('h3', null, p.title)
        ),
        h('div', { className: 'arch-mod' },
          h(Glass, {
            mode: mod.mode, theme: p.theme, dark: p.dark,
            config: cfg, width: '100%', height: '100%'
          }, h('span', { className: 'arch-mod-fb' }, mod.name))
        )
      );
    }
  });

  var ARCH_NATIVE = [
    { no: '01', title: '页面', desc: '首页、文章、工具、设置，共用同一套导航与主题。' },
    { no: '02', title: '主题', desc: '原生主题与液态玻璃，颜色、控件各自分层。' },
    { no: '03', title: '组件', desc: '胶囊导航、玻璃按钮、开关与滑块，数值取自组件库。' }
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
          h('h1', { className: 'enter' }, '未命名'),
          h('p', { className: 'intro enter' },
            '这里暂时还什么都没有，', h('em', null, '名字和内容'), '都还在路上。')
        )
      );
      if (!p.liquid) {
        return h('div', { className: 'wrap', id: 'top' },
          header,
          h('section', { className: 'arch', 'aria-labelledby': 'arch-title' },
            h('p', { className: 'arch-kicker enter' }, 'Site Map'),
            h('h2', { className: 'arch-title enter', id: 'arch-title' }, '博客架构'),
            h('div', { className: 'arch-deck' },
              ARCH_NATIVE.map(function (c) {
                return h('article', { key: c.no, className: 'arch-card enter' },
                  h('span', { className: 'arch-no' }, c.no),
                  h('h3', null, c.title),
                  h('p', null, c.desc)
                );
              })
            )
          )
        );
      }
      return h('div', { className: 'wrap', id: 'top' },
        header,
        h('section', { className: 'arch', 'aria-labelledby': 'arch-title' },
          h('p', { className: 'arch-kicker enter' }, 'Site Map'),
          h('h2', { className: 'arch-title enter', id: 'arch-title' }, '博客架构'),
          h('div', { className: 'arch-deck' },
            h(ArchCard, { no: '01', title: '页面', modules: ARCH_MODULES.pages, theme: p.theme, dark: p.dark }),
            h(ArchCard, { no: '02', title: '主题', modules: ARCH_MODULES.theme, theme: p.theme, dark: p.dark }),
            h(ArchCard, { no: '03', title: '组件', modules: ARCH_MODULES.comps, theme: p.theme, dark: p.dark })
          )
        ),
        h('div', { className: 'credit enter' },
          h('h2', null, '制作信息'),
          h('p', null, 'React · Liquid Glass 组件库 · HTML/CSS/JavaScript')
        )
      );
    }
  });

  /* ── 设置页 ── */
  var SettingsPage = R.createClass({
    displayName: 'SettingsPage',
    handlePick: function (id) { this.pick(id); },
    handleBack: function () { window.location.href = 'index.html'; },
    pick: function (id) {
      if (id !== 'sakura' && id !== 'liquid-glass') return;
      if (window.BlogTheme) {
        window.BlogTheme.set(id);
        window.BlogTheme.apply(id);
      }
      if (this.props.onThemeChange) this.props.onThemeChange(id);
    },
    render: function () {
      var p = this.props;
      var activeId = p.theme === 'liquid-glass' ? 'liquid-glass' : 'sakura';
      if (!p.liquid) {
        var nativeOpt = function (id, name, sub) {
          return h('button', {
            key: id, type: 'button',
            className: 'theme-opt lq-btn' + (activeId === id ? ' active' : ''),
            'data-theme-id': id,
            onClick: function () { this.pick(id); }.bind(this)
          },
            h('span', { className: 'tname' }, name),
            h('span', { className: 'tsub' }, sub),
            h('span', { className: 'tick' }, '✓')
          );
        };
        return h('div', { className: 'wrap settings' },
          h('h1', null, '设置'),
          h('div', { className: 'set-block' },
            h('h2', null, '主 题'),
            nativeOpt.call(this, 'sakura', '原生主题', '樱粉 · 头像取色'),
            nativeOpt.call(this, 'liquid-glass', '液态玻璃', '高光弯边 · 通透折射')
          ),
          h('a', { className: 'back lq-btn', href: 'index.html', draggable: false }, '← 返回首页')
        );
      }
      var buttons = [
        { id: 'sakura', label: '原生主题', fullWidth: true, style: activeId === 'sakura' ? btnActive(p.dark) : btnIdle(p.dark) },
        { id: 'liquid-glass', label: '液态玻璃', fullWidth: true, style: activeId === 'liquid-glass' ? btnActive(p.dark) : btnIdle(p.dark) }
      ];
      var backLiquid = p.dark
        ? { label: '返回首页', fullWidth: true, style: { tintColor: [0, 0, 0, 0], surfaceColor: [1, 1, 1, 0.14], labelColor: [1, 1, 1, 0.92] } }
        : { label: '返回首页', fullWidth: true, style: 'pinkSurface' };
      return h('div', { className: 'wrap settings' },
        h('h1', { className: 'enter' }, '设置'),
        h('div', { className: 'set-block' },
          h('h2', { className: 'enter' }, '主 题'),
          h('div', { className: 'theme-glass' },
            h(Glass, {
              mode: 'buttons', theme: p.theme, dark: p.dark,
              config: { buttons: { items: buttons, btnH: 48, gap: 16 } },
              onButtonTap: this.handlePick
            },
              h('div', { className: 'theme-fb' },
                h('button', {
                  type: 'button', className: 'theme-opt lq-btn' + (activeId === 'sakura' ? ' active' : ''),
                  'data-theme-id': 'sakura',
                  onClick: function () { this.pick('sakura'); }.bind(this)
                }, '原生主题'),
                h('button', {
                  type: 'button', className: 'theme-opt lq-btn' + (activeId === 'liquid-glass' ? ' active' : ''),
                  'data-theme-id': 'liquid-glass',
                  onClick: function () { this.pick('liquid-glass'); }.bind(this)
                }, '液态玻璃')
              )
            )
          )
        ),
        h('div', { className: 'back-glass' },
          h(Glass, {
            mode: 'liquid-button', theme: p.theme, dark: p.dark,
            config: { liquid: backLiquid },
            onButtonTap: this.handleBack
          },
            h('a', { className: 'back back-fb lq-btn', href: 'index.html', draggable: false }, '← 返回首页')
          )
        )
      );
    }
  });

  /* ── 工具 / 文章页（滚动列表 = scroll-container） ── */
  var ListPage = R.createClass({
    displayName: 'ListPage',
    render: function () {
      var p = this.props;
      if (!p.liquid) {
        return h('div', { className: 'wrap settings' },
          h('h1', null, p.title),
          h('p', { className: 'page-desc' }, p.desc)
        );
      }
      var items = p.items || [];
      var fallback = h('ul', { className: 'page-list' }, items.map(function (it, i) {
        return h('li', { key: i }, it.title);
      }));
      return h('div', { className: 'wrap settings' },
        h('h1', { className: 'enter' }, p.title),
        h('div', { className: 'scroll-mod' },
          h(Glass, {
            mode: 'scroll-container', theme: p.theme, dark: p.dark,
            config: { scroll: items },
            onLinkTap: p.onLinkTap
          }, fallback)
        )
      );
    }
  });

  /* ── 根组件 ── */
  var LIST_DATA = {
    tools: [{ title: '暂无工具' }],
    articles: [{ title: '暂无文章' }]
  };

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
      var desc = s.page === 'tools' ? '这里暂时还没有工具，等你来放。' : '文章还没有写，名字和内容都还在路上。';
      if (s.page === 'settings') {
        pageEl = h(SettingsPage, {
          theme: s.theme, dark: s.dark, liquid: liquid,
          onThemeChange: function (t) { this.setState({ theme: t }); }.bind(this)
        });
      } else if (s.page === 'tools' || s.page === 'articles') {
        pageEl = h(ListPage, {
          title: s.page === 'tools' ? '工具' : '文章',
          desc: desc,
          items: LIST_DATA[s.page],
          theme: s.theme, dark: s.dark, liquid: liquid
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
