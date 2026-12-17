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
  function renderSearchItems(input) {
    var list = $('#tool-suggestions');
    if (!list) return;
    var q = (input || '').trim();
    if (!q) { list.innerHTML = ''; list.style.display = 'none'; return; }
    loadJSON(api('search', { q: q, t: Date.now() }), function (d) {
      if (!d || !d.ok || !d.items || !d.items.length) {
        list.innerHTML = '<li class="suggest-empty">没有找到匹配的股票</li>';
        list.style.display = 'block';
        return;
      }
      var html = '';
      d.items.forEach(function (it) {
        html += '<li><button type="button" data-code="' + it.code + '" data-market="' + it.market + '">'
          + '<span class="sg-name">' + it.name + '</span>'
          + '<span class="sg-code">' + it.market + ' ' + it.code + '</span></button></li>';
      });
      list.innerHTML = html;
      list.style.display = 'block';
      all('button[data-code]', list).forEach(function (btn) {
        btn.addEventListener('click', function () {
          var code = btn.getAttribute('data-code');
          var market = btn.getAttribute('data-market');
          var name = btn.querySelector('.sg-name').textContent;
          list.style.display = 'none';
          $('#tool-search-input').value = name + ' ' + code;
          pick(code, name, market);
        });
      });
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
    if (box) box.setAttribute('data-loading', '1');
    loadJSON(api('quote', { code: state.code, t: Date.now() }), function (d) {
      if (box) box.removeAttribute('data-loading');
      if (!d || !d.ok || !d.quote) {
        if (box) box.innerHTML = '<p class="tool-empty">报价暂时取不到，请稍后再试。</p>';
        return;
      }
      var q = d.quote;
      state.lastQuote = q;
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

    var input = $('#tool-search-input');
    if (input) {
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

    (function () {
      var saved = null;
      try { saved = JSON.parse(localStorage.getItem('blog-stock-last') || 'null'); } catch (e) {}
      if (saved && saved.code) {
        pick(saved.code, saved.name, saved.market);
        if (input) input.value = (saved.name || '') + ' ' + saved.code;
      } else {
        pick('600519', '贵州茅台', 'SH');
        if (input) input.value = '贵州茅台 600519';
      }
    })();

    var form = $('#tool-search-form');
    if (form) {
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
