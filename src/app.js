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
        : h('span', { className: 'brand' }, '未命名');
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
    { no: '01', title: '前端与渲染', desc: '由 HTML、CSS、JavaScript 写成，React 15.6.2 用 ES5 渲染界面；静态 HTML 先给出首屏，再由 React 接管交互，不经过框架构建。' },
    { no: '02', title: '后端与托管', desc: '没有后端与数据库；GitHub Pages 托管纯静态文件，内容直接写在前端源码里。' },
    { no: '03', title: '主题与构建', desc: 'theme.js 切换原生与液态玻璃两套主题；Node 脚本打包 CSS、生成四个页面与首屏关键样式。' }
  ];

  var ARCH_LIQUID = [
    { no: '01', title: '前端与渲染', glass: true, desc: '同样由 HTML、CSS、JavaScript 与 React 15.6.2 写成；导航栏与展开菜单使用 .glass 表面样式，首页卡片是带 backdrop-filter 的玻璃卡片。' },
    { no: '02', title: '后端与托管', glass: false, desc: '无后端、无数据库；GitHub Pages 托管静态文件；玻璃效果只作用于前端界面。' },
    { no: '03', title: '主题与构建', glass: true, desc: 'theme.js 切换主题；Node 脚本打包 CSS、生成页面；设置页的主题按钮、返回按钮与列表滚动容器由 Glass 组件渲染，组件不可用时回退普通 DOM。' }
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
      var archSection = h('section', { className: 'arch', 'aria-labelledby': 'arch-title' },
        h('p', { className: 'arch-kicker enter' }, 'Site Map'),
        h('h2', { className: 'arch-title enter', id: 'arch-title' }, '博客架构'),
        p.liquid
          ? h('div', { className: 'arch-deck', 'data-for': 'liquid' },
              ARCH_LIQUID.map(function (c) {
                return h('article', { key: c.no, className: 'arch-card enter' },
                  h('div', { className: 'arch-head' },
                    h('span', { className: 'arch-no' }, c.no),
                    h('h3', null, c.title),
                    c.glass ? h('span', { className: 'glass-tag' }, '玻璃UI') : null
                  ),
                  h('p', null, c.desc)
                );
              })
            )
          : h('div', { className: 'arch-deck', 'data-for': 'sakura' },
              ARCH_NATIVE.map(function (c) {
                return h('article', { key: c.no, className: 'arch-card enter' },
                  h('span', { className: 'arch-no' }, c.no),
                  h('h3', null, c.title),
                  h('p', null, c.desc)
                );
              })
            )
      );
      if (!p.liquid) {
        return h('div', { className: 'wrap', id: 'top' }, header, archSection);
      }
      return h('div', { className: 'wrap', id: 'top' },
        header,
        archSection,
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
