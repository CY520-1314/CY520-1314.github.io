/* 工具页逻辑：股票搜索、实时报价、K 线、指数快览与站点欢迎页。
   数据全部走本机服务器的 /api/search.jpg、/api/quote.jpg、/api/kline.jpg。 */
(function () {
  'use strict';
  if (!window.BlogStats) return;

  var INDEXES = [
    { code: '000001', secid: '1.000001', name: '上证指数' },
    { code: '399001', secid: '0.399001', name: '深证成指' },
    { code: '399006', secid: '0.399006', name: '创业板指' }
  ];

  var state = {
    code: '',
    name: '',
    klt: '101',
    timer: null,
    lastQuote: null
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function fmt(n, digits) {
    if (n == null || isNaN(n)) return '—';
    return Number(n).toLocaleString('zh-CN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }

  function signClass(v) { return v > 0 ? 'q-up' : (v < 0 ? 'q-down' : 'q-flat'); }
  function signText(v, suffix) {
    if (v == null || isNaN(v)) return '—';
    var s = v > 0 ? '+' : '';
    return s + Number(v).toFixed(suffix === '%' ? 2 : 2) + (suffix || '');
  }

  function loadJSON(url, cb) {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.timeout = 12000;
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      var data = null;
      try { data = JSON.parse(xhr.responseText); } catch (e) {}
      cb(data, xhr);
    };
    xhr.onerror = xhr.ontimeout = function () { cb(null, xhr); };
    try { xhr.send(); } catch (e) { cb(null, null); }
  }

  function api(path, params) {
    return window.BlogStats.request(path, params);
  }

  /* 指数快览 */
  function renderIndexes() {
    var box = $('#tool-indexes');
    if (!box) return;
    box.innerHTML = '';
    INDEXES.forEach(function (idx) {
      var item = document.createElement('div');
      item.className = 'index-item';
      item.innerHTML = '<span class="index-name">' + idx.name + '</span>'
        + '<span class="index-price" data-idx="' + idx.code + '">—</span>'
        + '<span class="index-pct" data-idxp="' + idx.code + '">—</span>';
      box.appendChild(item);
      loadJSON(api('quote', { code: idx.code, secid: idx.secid, t: Date.now() }), function (d) {
        if (!d || !d.ok || !d.quote) return;
        var q = d.quote;
        var pe = box.querySelector('[data-idx="' + idx.code + '"]');
        var pp = box.querySelector('[data-idxp="' + idx.code + '"]');
        if (pe) pe.textContent = fmt(q.price, q.price >= 1000 ? 2 : 2);
        if (pp) {
          pp.textContent = signText(q.pct, '%');
          pp.className = 'index-pct ' + signClass(q.pct);
        }
      });
    });
  }

  /* 搜索联想 */
  var searchTimer = null;
  var lastSearchQ = '';
  function renderSearchItems(input) {
    var list = $('#tool-suggestions');
    if (!list) return;
    var q = (input || '').trim().slice(0, 24);
    if (!q) { list.innerHTML = ''; list.style.display = 'none'; return; }
    lastSearchQ = q;
    loadJSON(api('search', { q: q, t: Date.now() }), function (d) {
      /* 输入已变或已选中结果，丢弃过期响应 */
      var nowInput = $('#tool-search-input');
      var nowQ = nowInput ? nowInput.value.trim() : '';
      if (nowQ !== q) return;
      /* 免费主机偶发失败/空响应：自动重试一次再报空 */
      if (!d || !d.ok || !d.items || !d.items.length) {
        if (list.getAttribute('data-retry') !== q) {
          list.setAttribute('data-retry', q);
          setTimeout(function () {
            var cur = $('#tool-search-input');
            if (cur && cur.value.trim() === q) renderSearchItems(q);
          }, 700);
          return;
        }
        list.removeAttribute('data-retry');
        list.innerHTML = '<li class="suggest-empty">' + (d && d.ok ? '没有找到匹配的股票' : '搜索暂时不可用，请稍后再试') + '</li>';
        list.style.display = 'block';
        return;
      }
      list.removeAttribute('data-retry');
      var html = '';
      d.items.forEach(function (it) {
        html += '<li><button type="button" data-code="' + it.code + '" data-market="' + it.market + '">'
          + '<span class="sg-name">' + it.name + '</span>'
          + '<span class="sg-code">' + it.market + ' ' + it.code + '</span></button></li>';
      });
      list.innerHTML = html;
      list.style.display = 'block';
    });
  }

  /* 列表点击用事件委托：refresh 重跑不会重复绑定 */
  function bindSuggestDelegation(list) {
    if (list.getAttribute('data-delegate')) return;
    list.setAttribute('data-delegate', '1');
    list.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('button[data-code]') : null;
      if (!btn) return;
      var code = btn.getAttribute('data-code');
      var market = btn.getAttribute('data-market');
      var nameEl = btn.querySelector('.sg-name');
      var name = nameEl ? nameEl.textContent : code;
      list.style.display = 'none';
      var input = $('#tool-search-input');
      if (input) input.value = name + ' ' + code;
      pick(code, name, market);
    });
  }

  /* 实时报价 */
  function pick(code, name, market) {
    state.code = code;
    state.name = name || code;
    try {
      localStorage.setItem('blog-stock-last', JSON.stringify({ code: code, name: name || code, market: market || '' }));
    } catch (e) {}
    var head = $('#tool-quote-title');
    if (head) head.textContent = state.name;
    loadQuote();
    loadKline();
    if (state.timer) clearInterval(state.timer);
    state.timer = setInterval(function () {
      if (document.hidden) return;
      loadQuote();
    }, 15000);
  }

  function loadQuote() {
    if (!state.code) return;
    var box = $('#tool-quote');
    if (box) {
      box.setAttribute('data-loading', '1');
      if (window.SiteLoader && !box.__hasQuote) box.innerHTML = '<div class="rb-loader-host is-block">' + SiteLoader.html() + '</div>';
    }
    loadJSON(api('quote', { code: state.code, t: Date.now() }), function (d) {
      if (box) box.removeAttribute('data-loading');
      if (!d || !d.ok || !d.quote) {
        if (box) box.innerHTML = '<p class="tool-empty">报价暂时取不到，请稍后再试。</p>';
        return;
      }
      var q = d.quote;
      state.lastQuote = q;
      if (box) box.__hasQuote = 1;
      renderQuote(box, q);
    });
  }

  function renderQuote(box, q) {
    if (!box) return;
    var cls = signClass(q.change);
    box.innerHTML = ''
      + '<div class="quote-main">'
      +   '<span class="quote-price ' + cls + '">' + fmt(q.price, 2) + '</span>'
      +   '<span class="quote-change ' + cls + '">' + signText(q.change, '') + '</span>'
      +   '<span class="quote-pct ' + cls + '">' + signText(q.pct, '%') + '</span>'
      + '</div>'
      + '<div class="quote-grid">'
      +   '<div><span>昨收</span><b>' + fmt(q.prevClose, 2) + '</b></div>'
      +   '<div><span>今开</span><b>' + fmt(q.open, 2) + '</b></div>'
      +   '<div><span>最高</span><b>' + fmt(q.high, 2) + '</b></div>'
      +   '<div><span>最低</span><b>' + fmt(q.low, 2) + '</b></div>'
      +   '<div><span>成交量</span><b>' + fmt(q.volume, 0) + '</b></div>'
      +   '<div><span>换手率</span><b>' + (q.turnover == null ? '—' : fmt(q.turnover, 2) + '%') + '</b></div>'
      +   '<div><span>市盈率</span><b>' + (q.pe == null ? '—' : fmt(q.pe, 2)) + '</b></div>'
      +   '<div><span>时间</span><b>' + (q.time ? fmtTime(q.time) : '—') + '</b></div>'
      + '</div>'
      + '<p class="quote-note">行情数据来自公开接口，仅供参考，不构成投资建议。</p>';
  }

  function fmtTime(t) {
    var s = String(t);
    if (s.length === 14) {
      return s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6, 8) + ' ' + s.slice(8, 10) + ':' + s.slice(10, 12);
    }
    return s;
  }

  function loadKline() {
    if (!state.code) return;
    var box = $('#tool-kline');
    if (!box) return;
    if (window.SiteLoader) box.innerHTML = '<div class="rb-loader-host is-block">' + SiteLoader.html() + '</div>';
    loadJSON(api('kline', { code: state.code, klt: state.klt, lmt: 60, t: Date.now() }), function (d) {
      if (!d || !d.ok || !d.klines || !d.klines.length) {
        box.innerHTML = '<p class="tool-empty">K 线暂时取不到，请稍后再试。</p>';
        return;
      }
      var candles = d.klines.map(function (k) {
        return { t: k.t, open: k.open, high: k.high, low: k.low, close: k.close, volume: k.volume, pct: k.pct };
      });
      if (window.BlogKline) window.BlogKline.render(box, candles);
    });
  }

  function bindKlt() {
    all('[data-klt]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.klt = btn.getAttribute('data-klt');
        all('[data-klt]').forEach(function (b) { b.className = 'klt-btn'; });
        btn.className = 'klt-btn active';
        loadKline();
      });
    });
  }

  /* ── 板块视图切换：目录 → 子工具 → 返回；hash 记忆（#/stock） ── */
  function showView(name) {
    var home = $('#tool-home');
    var views = all('.tool-view');
    var target = null;
    views.forEach(function (v) {
      var match = v.id === 'tool-view-' + name;
      v.hidden = !match;
      if (match) target = v;
    });
    if (home) home.hidden = !!target;
    if (target) {
      /* 进入板块时滚到顶部，避免停留在目录滚动位置 */
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
      if (name === 'views') renderViewsBlock();
    }
    try {
      var want = target ? '#/' + name : '#';
      if (location.hash !== want) history.replaceState(null, '', want);
    } catch (e) {}
  }

  function currentView() {
    var visible = all('.tool-view').filter(function (v) { return !v.hidden; });
    if (!visible.length) return 'home';
    return visible[0].id.replace('tool-view-', '');
  }

  function bindViewSwitch() {
    document.addEventListener('click', function (e) {
      var dir = e.target && e.target.closest ? e.target.closest('[data-tool-view]') : null;
      if (dir) { showView(dir.getAttribute('data-tool-view')); return; }
      if (e.target && e.target.closest && e.target.closest('[data-tool-back]')) { showView('home'); }
    });
    window.addEventListener('hashchange', function () {
      var m = /^#\/(\w[\w-]*)$/.exec(location.hash || '');
      if (m) showView(m[1]); else showView('home');
    });
    /* 初始：带 hash 直接进板块 */
    var m = /^#\/(\w[\w-]*)$/.exec(location.hash || '');
    if (m) showView(m[1]);
  }

  /* 浏览量板块：容器直接用 views-summary/chart/table 这些 id（tools 页上无首页容器冲突），
     首次进入时拉数据并借用 BlogViews.render 渲染 */
  function renderViewsBlock() {
    var chart = document.getElementById('views-chart');
    if (!chart || chart.getAttribute('data-rendered')) return;
    chart.setAttribute('data-rendered', '1');
    if (!window.BlogStats || !window.BlogStats.fetchStats || !window.BlogViews) {
      chart.innerHTML = '<p class="k-empty">浏览量数据暂时取不到</p>';
      return;
    }
    window.BlogStats.fetchStats(function (err, stats) {
      if (err || !stats || !stats.ok) {
        chart.innerHTML = '<p class="k-empty">浏览量数据暂时取不到</p>';
        return;
      }
      window.BlogViews.render(stats);
    });
  }

  var inited = false;
  function init() {
    var page = (document.body && document.body.getAttribute('data-page')) || '';
    if (page !== 'tools') return;
    if (inited) {
      var root0 = document.getElementById('tool-indexes');
      if (root0 && root0.children.length) return;
    }
    inited = true;

    renderIndexes();
    bindKlt();
    bindViewSwitch();

    var input = $('#tool-search-input');
    if (input) {
      if (!input.getAttribute('data-bound')) {
        input.setAttribute('data-bound', '1');
        /* 聚焦全选：旧值是「名称 代码」占位，直接打字即可整体替换，避免拼出垃圾查询 */
        input.addEventListener('focus', function () {
          try { input.select(); } catch (e) {}
          setTimeout(function () { try { input.select(); } catch (e) {} }, 60);
        });
        input.addEventListener('input', function () {
          if (searchTimer) clearTimeout(searchTimer);
          var val = input.value;
          searchTimer = setTimeout(function () { renderSearchItems(val); }, 350);
        });
        input.addEventListener('keydown', function (e) {
          if ((e.key === 'Enter' || e.keyCode === 13) && input.value.trim()) {
            var m = /(\d{6}|\d{5})/.exec(input.value);
            if (m) {
              var raw = m[1];
              var market = '';
              if (/^(6|9)/.test(raw)) market = 'SH';
              else if (/^(0|2|3)/.test(raw)) market = 'SZ';
              else if (/^(4|8)/.test(raw)) market = 'BJ';
              pick(raw, raw, market);
              $('#tool-suggestions').style.display = 'none';
              e.preventDefault();
            }
          }
        });
      }
      var sug = $('#tool-suggestions');
      if (sug) bindSuggestDelegation(sug);
    }

    (function () {
      var saved = null;
      try { saved = JSON.parse(localStorage.getItem('blog-stock-last') || 'null'); } catch (e) {}
      /* 只在输入框为空时回填，避免覆盖用户正在输入的内容 */
      if (saved && saved.code) {
        pick(saved.code, saved.name, saved.market);
        if (input && !input.value) input.value = (saved.name || '') + ' ' + saved.code;
      } else {
        pick('600519', '贵州茅台', 'SH');
        if (input && !input.value) input.value = '贵州茅台 600519';
      }
    })();

    var form = $('#tool-search-form');
    if (form && !form.getAttribute('data-bound')) {
      form.setAttribute('data-bound', '1');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = input ? input.value : '';
        var m = /(\d{6}|\d{5})/.exec(v);
        var raw = input ? input.value.trim() : '';
        if (m) {
          var code = m[1];
          var market = '';
          if (/^(6|9)/.test(code)) market = 'SH';
          else if (/^(0|2|3)/.test(code)) market = 'SZ';
          else if (/^(4|8)/.test(code)) market = 'BJ';
          pick(code, code, market);
          if ($('#tool-suggestions')) $('#tool-suggestions').style.display = 'none';
          return;
        }
        if (raw) renderSearchItems(raw);
      });
    }

    /* 点击外部关闭联想 */
    document.addEventListener('click', function (e) {
      var list = $('#tool-suggestions');
      if (!list) return;
      if (list.contains(e.target)) return;
      if (e.target && e.target.id === 'tool-search-input') return;
      list.style.display = 'none';
    });
  }

  window.BlogTools = { init: init, refresh: function () { inited = false; init(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
