/* React 封装：把 <liquid-glass> 自定义元素包成可复用的 React 组件（ES5）
   同时提供引擎加载、挂载队列、主题壁纸生成。
   用法：
     <Glass mode="buttons" config={{buttons:[...]}} theme="sakura" dark={false}
            onButtonTap={fn} width="100%" height={120}>
       fallback 内容
     </Glass>
   引擎不可用 / WebGL 初始化失败时，保持 fallback 内容。 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('react'));
  } else {
    root.LiquidGlassReact = factory(root.React);
  }
}(typeof self !== 'undefined' ? self : this, function (React) {
  'use strict';
  var h = React.createElement;

  var RUNTIME = {
    ready: false,
    failed: false,
    started: false,
    listeners: [],
    queue: [],
    pumping: false,
    cache: {},
    cacheOrder: []
  };

  function subscribe(fn) {
    RUNTIME.listeners.push(fn);
  }
  function unsubscribe(fn) {
    var i = RUNTIME.listeners.indexOf(fn);
    if (i >= 0) RUNTIME.listeners.splice(i, 1);
  }
  function notify() {
    var list = RUNTIME.listeners.slice();
    for (var i = 0; i < list.length; i++) {
      try { list[i](RUNTIME); } catch (e) {}
    }
  }
  function loadScript(src, cb) {
    var s = document.createElement('script');
    s.src = src;
    s.async = true;
    var done = false;
    s.onload = function () { if (done) return; done = true; cb(true); };
    s.onerror = function () { if (done) return; done = true; cb(false); };
    (document.head || document.body || document.documentElement).appendChild(s);
  }
  function pump() {
    if (RUNTIME.pumping) return;
    if (!RUNTIME.queue.length) return;
    RUNTIME.pumping = true;
    var fn = RUNTIME.queue.shift();
    try { fn(); } catch (e) {
      if (window.console && console.warn) console.warn('[glass] mount error:', e);
    }
    setTimeout(function () {
      RUNTIME.pumping = false;
      if (RUNTIME.queue.length) pump();
    }, 180);
  }
  RUNTIME.enqueue = function (fn) {
    RUNTIME.queue.push(fn);
    if (RUNTIME.ready) pump();
  };
  RUNTIME.begin = function () {
    if (RUNTIME.started || typeof window === 'undefined') return;
    RUNTIME.started = true;
    if (!window.customElements || !window.ResizeObserver) {
      RUNTIME.failed = true;
      notify();
      return;
    }
    var start = function () {
      setTimeout(function () {
        if (RUNTIME.failed) return;
        var src = window.__GLASS_SCRIPT__ || 'vendor/liquid-glass/Liquidglass.min.js';
        loadScript(src, function (ok) {
          if (!ok) { RUNTIME.failed = true; notify(); return; }
          var done = function () {
            if (RUNTIME.ready) return;
            RUNTIME.ready = true;
            notify();
            pump();
          };
          if (window.customElements.whenDefined) {
            try {
              window.customElements.whenDefined('liquid-glass').then(done, done);
            } catch (e) { done(); }
          } else {
            done();
          }
        });
      }, 60);
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start);
  };
  RUNTIME.makeFailed = function () {
    if (!RUNTIME.failed) {
      RUNTIME.failed = true;
      notify();
    }
  };
  RUNTIME.subscribe = subscribe;
  RUNTIME.unsubscribe = unsubscribe;

  function cssVar(name, fallback) {
    try {
      var cs = window.getComputedStyle(document.documentElement);
      var v = cs.getPropertyValue(name);
      if (v && v.replace(/\s+/g, '')) return v.trim();
    } catch (e) {}
    return fallback;
  }

  /* 生成与页面背景同色的壁纸（粉 / 绿 / 奶油光斑，禁用默认蓝紫渐变） */
  function makeWallpaper(theme, dark, w, h) {
    w = Math.max(8, Math.round(w || 320));
    h = Math.max(8, Math.round(h || 120));
    var key = theme + '|' + (dark ? 'd' : 'l') + '|' + w + 'x' + h;
    if (RUNTIME.cache[key]) return RUNTIME.cache[key];
    try {
      var c = document.createElement('canvas');
      c.width = Math.min(900, Math.round(w * 1.5));
      c.height = Math.min(900, Math.round(h * 1.5));
      var ctx = c.getContext('2d');
      if (!ctx) return '';
      var paper = cssVar('--paper', dark ? '#1a1218' : '#fbf3f6');
      var ga = cssVar('--glow-a', 'rgba(196,132,158,.42)');
      var gb = cssVar('--glow-b', 'rgba(122,131,104,.30)');
      var gc = cssVar('--glow-c', 'rgba(226,207,229,.42)');
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, c.width, c.height);
      function blob(x, y, rx, ry, col) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(rx, ry);
        var rg = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        rg.addColorStop(0, col);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
      }
      var W = c.width, H = c.height;
      blob(W * 0.12, H * 0.15, W * 0.90, H * 0.85, ga);
      blob(W * 0.95, H * 0.25, W * 0.85, H * 0.80, gc);
      blob(W * 0.75, H * 0.95, W * 0.95, H * 0.80, gb);
      blob(W * 0.15, H * 0.85, W * 0.80, H * 0.70, ga);
      var url = c.toDataURL('image/jpeg', 0.88);
      RUNTIME.cache[key] = url;
      RUNTIME.cacheOrder.push(key);
      if (RUNTIME.cacheOrder.length > 48) {
        var old = RUNTIME.cacheOrder.shift();
        delete RUNTIME.cache[old];
      }
      return url;
    } catch (e) {
      return '';
    }
  }
  RUNTIME.wallpaper = makeWallpaper;

  function applyConfig(el, config) {
    if (!config) return;
    if (config.tabs) el.setTabs(config.tabs);
    if (config.buttons) el.setButtons(config.buttons);
    if (config.dialog) el.setDialog(config.dialog);
    if (config.scroll) el.setScroll(config.scroll);
    if (config.state) el.setState(config.state);
    if (config.liquid) el.setLiquid(config.liquid);
  }

  var Glass = React.createClass({
    displayName: 'LiquidGlass',
    getInitialState: function () {
      return { ready: RUNTIME.ready, live: false, failed: RUNTIME.failed };
    },
    componentDidMount: function () {
      this._mounted = true;
      this._sub = this.handleRuntime;
      this._resize = this.handleResize;
      subscribe(this._sub);
      window.addEventListener('resize', this._resize);
      if (RUNTIME.ready && !this.state.ready) this.setState({ ready: true, failed: false }, this.tryMount);
      else this.tryMount();
    },
    componentDidUpdate: function (prevProps) {
      if (!this._wantMount()) {
        if (this._el || this.state.live) this.unmountElement();
        return;
      }
      if (!this._el) {
        if (!this.state.live) this.tryMount();
        return;
      }
      var el = this._el;
      var dark = !!this.props.dark;
      var prevDark = !!prevProps.dark;
      if (dark !== prevDark) {
        if (dark) el.setAttribute('dark', '');
        else el.removeAttribute('dark');
      }
      if (prevProps.mode !== this.props.mode) {
        el.setAttribute('mode', this.props.mode);
        applyConfig(el, this.props.config);
      } else if (prevProps.config !== this.props.config) {
        applyConfig(el, this.props.config);
      }
      if (prevProps.theme !== this.props.theme || dark !== prevDark) {
        this.updateWallpaper();
      }
    },
    componentWillUnmount: function () {
      this._mounted = false;
      if (this._sub) unsubscribe(this._sub);
      if (this._resize) window.removeEventListener('resize', this._resize);
      if (this._resizeTimer) { clearTimeout(this._resizeTimer); this._resizeTimer = 0; }
      this.unmountElement();
    },
    handleRuntime: function (st) {
      if (!this._mounted) return;
      if (st.ready && !this.state.ready) this.setState({ ready: true }, this.tryMount);
      else if (st.failed && !this.state.failed) {
        this.unmountElement();
        this.setState({ failed: true });
      }
    },
    handleResize: function () {
      if (!this._el || !this._slot) return;
      var self = this;
      if (this._resizeTimer) clearTimeout(this._resizeTimer);
      this._resizeTimer = setTimeout(function () {
        self._resizeTimer = 0;
        if (!self._el || !self._slot) return;
        var w = self._slot.clientWidth, hh = self._slot.clientHeight;
        if (Math.abs(w - self._w) > 8 || Math.abs(hh - self._h) > 8) self.updateWallpaper();
      }, 240);
    },
    _wantMount: function () {
      return !!(this.state.ready && !this.state.failed && this._mounted && this.props.active !== false);
    },
    tryMount: function () {
      if (typeof window === 'undefined') return;
      if (!this._wantMount() || this._el || this._mounting) return;
      var self = this;
      this._mounting = true;
      RUNTIME.enqueue(function () {
        self._mounting = false;
        if (!self._wantMount() || self._el || !self._mounted) return;
        self.setState({ live: true }, function () {
          if (!self._mounted || !self._slot || self._el) return;
          self.createElement();
        });
      });
    },
    createElement: function () {
      var slot = this._slot;
      if (!slot) return;
      var el = document.createElement('liquid-glass');
      var mode = this.props.mode || 'glass-surface';
      el.setAttribute('mode', mode);
      el.setAttribute('transparent', '');
      el.setAttribute('dpr', '2');
      el.setAttribute('blur-tap-cap', '9');
      el.style.display = 'block';
      el.style.width = '100%';
      el.style.height = '100%';
      el.style.borderRadius = 'inherit';
      var theme = this.props.theme || 'sakura';
      var dark = !!this.props.dark;
      if (dark) el.setAttribute('dark', '');
      var w = slot.clientWidth || 0, hh = slot.clientHeight || 0;
      this._w = w; this._h = hh;
      var wp = makeWallpaper(theme, dark, w, hh);
      if (wp) el.setAttribute('wallpaper', wp);
      var self = this;
      this._handlers = {
        'lg-buttontap': function (e) { if (self.props.onButtonTap) self.props.onButtonTap(e.detail ? e.detail.id : ''); },
        'lg-linktap': function (e) {
          if (self.props.onLinkTap) self.props.onLinkTap(e.detail ? e.detail.index : -1, e.detail ? e.detail.href : null);
        },
        'lg-dialogtap': function (e) { if (self.props.onDialogTap) self.props.onDialogTap(e.detail ? e.detail.action : ''); },
        'lg-back': function () { if (self.props.onBack) self.props.onBack(); },
        'lg-statechange': function (e) { if (self.props.onStateChange) self.props.onStateChange(e.detail); }
      };
      for (var k in this._handlers) {
        if (Object.prototype.hasOwnProperty.call(this._handlers, k)) el.addEventListener(k, this._handlers[k]);
      }
      slot.appendChild(el);
      this._el = el;
      applyConfig(el, this.props.config);
      var onLost = function () {
        if (!self._mounted || self._el !== el) return;
        self.failElement(el);
      };
      el.__glassLost = onLost;
      if (el._canvas) el._canvas.addEventListener('webglcontextlost', onLost, false);
      setTimeout(function () {
        if (!self._mounted || self._el !== el) return;
        if (el._failed || !el._renderer || (el._renderer.gl && el._renderer.gl.isContextLost())) {
          self.failElement(el);
        }
      }, 120);
    },
    updateWallpaper: function () {
      if (!this._slot || !this._el) return;
      var w = this._slot.clientWidth || 0, hh = this._slot.clientHeight || 0;
      this._w = w; this._h = hh;
      var theme = this.props.theme || 'sakura';
      var wp = makeWallpaper(theme, !!this.props.dark, w, hh);
      if (wp) this._el.setAttribute('wallpaper', wp);
    },
    failElement: function (el) {
      if (!this._mounted || this._el !== el) return;
      var engineFailed = !!el._failed;
      this.unmountElement();
      if (!this.state.failed) this.setState({ live: false, failed: true });
      // 引擎根本没初始化起来（无 WebGL / 上下文创建失败）：全局标记失败，
      // 其它玻璃组件直接显示静态回退，不再逐个尝试创建上下文。
      if (engineFailed) RUNTIME.makeFailed();
    },
    unmountElement: function () {
      if (this._resizeTimer) { clearTimeout(this._resizeTimer); this._resizeTimer = 0; }
      if (this._el) {
        var el = this._el;
        this._el = null;
        if (el._canvas && el.__glassLost) el._canvas.removeEventListener('webglcontextlost', el.__glassLost, false);
        if (el.parentNode) el.parentNode.removeChild(el);
      }
      this._mounting = false;
      if (this._mounted && this.state.live) this.setState({ live: false });
    },
    setSlot: function (node) {
      this._slot = node;
    },
    render: function () {
      var style = {
        width: this.props.width == null ? '100%' : this.props.width,
        height: this.props.height == null ? '100%' : this.props.height
      };
      var cls = 'gslot' + (this.props.className ? ' ' + this.props.className : '');
      if (this.state.live) {
        return h('div', { className: cls, style: style, ref: this.setSlot });
      }
      return h('div', { className: cls, style: style }, this.props.children);
    }
  });

  return { Glass: Glass, Runtime: RUNTIME };
}));
