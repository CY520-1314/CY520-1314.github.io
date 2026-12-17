/* 首页浏览量区块：站点总览 + 累计浏览量 K 线 + 每日表格。
   数据从服务器 /api/stats.jpg 实时获取并自动刷新。 */
(function () {
  'use strict';
  if (!window.BlogStats) return;

  var timer = null;

  function fmt(n) {
    if (n == null || isNaN(n)) return '—';
    return Number(n).toLocaleString('zh-CN');
  }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function render(stats) {
    var box = document.getElementById('views-chart');
    var table = document.getElementById('views-table');
    var sum = document.getElementById('views-summary');
    if (!box) return;

    if (!stats || !stats.ok) {
      box.innerHTML = '<p class="k-empty">浏览量数据暂时取不到</p>';
      if (table) table.innerHTML = '';
      return;
    }

    if (sum) {
      var todayPct = stats.total > 0 ? (stats.today / stats.total * 100) : 0;
      sum.innerHTML = ''
        + '<div><span>累计浏览</span><b>' + fmt(stats.total) + '</b></div>'
        + '<div><span>今日浏览</span><b>' + fmt(stats.today) + '</b></div>'
        + '<div><span>今日访客</span><b>' + fmt(stats.uniqueToday) + '</b></div>'
        + '<div><span>今日占比</span><b>' + todayPct.toFixed(2) + '%</b></div>';
    }

    var candles = window.BlogKline ? window.BlogKline.candlesFromStats(stats) : [];
    if (window.BlogKline && window.BlogKline.render) {
      window.BlogKline.render(box, candles);
    }

    if (table) {
      var rows = '';
      var days = (stats.days || []).slice();
      for (var i = days.length - 1; i >= 0; i--) {
        var d = days[i];
        if (!d.views) continue;
        var prev = i > 0 ? days[i - 1].views : 0;
        var diff = d.views - prev;
        var pct = prev > 0 ? (diff / prev * 100) : 0;
        var cls = diff > 0 ? 'up' : (diff < 0 ? 'down' : '');
        var isToday = i === days.length - 1;
        rows += '<tr' + (isToday ? ' class="is-today"' : '') + '>'
          + '<td>' + d.day + (isToday ? ' 今天' : '') + '</td>'
          + '<td>' + fmt(d.views) + '</td>'
          + '<td class="' + cls + '">' + (diff > 0 ? '+' : '') + fmt(diff) + '</td>'
          + '<td class="' + cls + '">' + (pct > 0 ? '+' : '') + pct.toFixed(2) + '%</td>'
          + '</tr>';
      }
      if (!rows) {
        rows = '<tr><td colspan="4">还没有访问记录</td></tr>';
      }
      table.innerHTML = '<table class="views-table"><thead><tr>'
        + '<th>日期</th><th>浏览量</th><th>较前日</th><th>涨跌幅</th>'
        + '</tr></thead><tbody>' + rows + '</tbody></table>';
    }

    /* 隐藏 0 值的日期不放进表格，但 K 线仍按 20 天显示 */
    box.className = 'views-chart kline';
  }

  function load() {
    if (!window.BlogStats) return;
    window.BlogStats.fetchStats(function (err, stats) {
      if (err) {
        var box = document.getElementById('views-chart');
        if (box) box.innerHTML = '<p class="k-empty">浏览量数据暂时取不到</p>';
        return;
      }
      render(stats);
    });
  }

  function init() {
    var page = (document.body && document.body.getAttribute('data-page')) || '';
    if (page !== 'index') return;
    load();
    if (timer) clearInterval(timer);
    timer = setInterval(function () {
      if (!document.hidden) load();
    }, 60000);
  }

  window.BlogViews = { init: init, load: load, render: render };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
