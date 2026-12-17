/* K 线图渲染（ES5 + SVG，不依赖第三方库）
   输入 candles: [{t, open, high, low, close, views, pct}]
   页面或 React 组件传入容器与蜡烛数组即可。 */
(function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* 把 /api/stats 的 days 数组换算成累计浏览量的 K 线：
     open = 当天开始前累计；close = 当天结束累计；
     high/low = 当天分时累计的最大/最小值。 */
  function candlesFromStats(stats) {
    if (!stats || !stats.days || !stats.days.length) return [];
    var days = stats.days;
    var total = typeof stats.total === 'number' ? stats.total : 0;
    var sum = 0;
    for (var i = 0; i < days.length; i++) sum += (days[i].views || 0);
    var base = total - sum;
    if (base < 0) base = 0;
    var cum = base;
    var out = [];
    for (var d = 0; d < days.length; d++) {
      var day = days[d];
      var hours = day.hours || [];
      var running = 0;
      var maxRun = 0;
      var minRun = 0;
      for (var h = 0; h < 24; h++) {
        running += (hours[h] || 0);
        if (running > maxRun) maxRun = running;
        if (running < minRun) minRun = running;
      }
      var viewCount = day.views || 0;
      var open = cum;
      var close = cum + viewCount;
      out.push({
        t: day.day,
        open: open,
        high: cum + maxRun,
        low: cum + minRun,
        close: close,
        views: viewCount,
        pct: open > 0 ? ((close - open) / open * 100) : 0
      });
      cum = close;
    }
    return out;
  }

  function render(container, candles, opts) {
    if (!container) return;
    opts = opts || {};
    if (!candles || !candles.length) {
      container.innerHTML = '<p class="k-empty">暂无足够数据绘制 K 线</p>';
      return;
    }
    var W = 640, H = 240;
    var padL = 10, padR = 54, padT = 14, padB = 26;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var min = Infinity, max = -Infinity;
    for (var i = 0; i < candles.length; i++) {
      if (candles[i].low < min) min = candles[i].low;
      if (candles[i].high > max) max = candles[i].high;
    }
    /* 全是 0 时给一个可见范围 */
    if (min === max) { max = min + 1; }
    var span = max - min;
    function y(v) { return padT + (max - v) / span * plotH; }

    var svg = [];
    svg.push('<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="站点浏览量 K 线图">');
    /* 横向网格 */
    var grid = 4;
    for (var g = 0; g <= grid; g++) {
      var gy = padT + plotH * g / grid;
      var val = max - span * g / grid;
      svg.push('<line class="k-grid" x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gy.toFixed(1) + '"></line>');
      svg.push('<text class="k-axis" x="' + (W - padR + 5) + '" y="' + (gy + 3).toFixed(1) + '">' + esc(Math.round(val)) + '</text>');
    }
    var n = candles.length;
    var slot = plotW / n;
    var bodyW = Math.max(2, Math.min(14, slot * 0.56));
    for (var c = 0; c < n; c++) {
      var k = candles[c];
      var cx = padL + slot * (c + 0.5);
      var up = k.close >= k.open;
      var cls = up ? 'k-up' : 'k-down';
      var yHigh = y(k.high), yLow = y(k.low), yOpen = y(k.open), yClose = y(k.close);
      var top = Math.min(yOpen, yClose);
      var bh = Math.max(1, Math.abs(yClose - yOpen));
      svg.push('<line class="' + cls + '" x1="' + cx.toFixed(1) + '" y1="' + yHigh.toFixed(1) + '" x2="' + cx.toFixed(1) + '" y2="' + yLow.toFixed(1) + '"></line>');
      svg.push('<rect class="' + cls + '" x="' + (cx - bodyW / 2).toFixed(1) + '" y="' + top.toFixed(1) + '" width="' + bodyW.toFixed(1) + '" height="' + bh.toFixed(1) + '"></rect>');
    }
    /* 日期刻度：首、中、尾 */
    var labels = [0, Math.floor((n - 1) / 2), n - 1];
    for (var l = 0; l < labels.length; l++) {
      var idx = labels[l];
      var lx = padL + slot * (idx + 0.5);
      var label = String(candles[idx].t || '').slice(5);
      var anchor = l === 0 ? 'start' : (l === labels.length - 1 ? 'end' : 'middle');
      svg.push('<text class="k-axis" x="' + lx.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="' + anchor + '">' + esc(label) + '</text>');
    }
    svg.push('</svg>');
    container.innerHTML = svg.join('');
  }

  window.BlogKline = { render: render, candlesFromStats: candlesFromStats };
})();
