/* ── LiquidButton 按压交互：直搬 InteractiveHighlight 的数值 ──
   KT_BASE_ALPHA 0.08 / KT_SPOT_ALPHA 0.15 / KT_RADIUS_MULTIPLIER 1.5
   spring: dampingRatio 0.5, stiffness 300, visibilityThreshold 0.001
   press scale: 1 → 1 + 4dp / height   (LiquidButton.updateInteractiveTransform)
   translation: maxOffset * tanh(0.05 * offset / maxOffset)
   ES5，兼容旧浏览器。 */
(function () {
  var K = 300, C = 2 * 0.5 * Math.sqrt(300);

  function Spring(initial) {
    this.value = initial || 0;
    this.target = this.value;
    this.velocity = 0;
  }
  Spring.prototype.step = function (dt) {
    var a = K * (this.target - this.value) - C * this.velocity;
    this.velocity += a * dt;
    this.value += this.velocity * dt;
    if (Math.abs(this.target - this.value) < 0.001 && Math.abs(this.velocity) < 0.01) {
      this.value = this.target; this.velocity = 0; return false;
    }
    return true;
  };

  function setup(el) {
    if (el.__lqBound) return;
    el.__lqBound = true;
    var surfaceOnly = (el.className || '').indexOf('lq-surface') !== -1 && (el.className || '').indexOf('lq-btn') === -1;
    var p = new Spring(0);          // pressProgress
    var px = new Spring(0), py = new Spring(0);
    var startX = 0, startY = 0;
    var raf = 0, last = 0, pressed = false;
    var rect = null;                 // 按下时锁定，避免 transform 导致 rect 抖动

    function apply() {
      var w = el.offsetWidth || 1, h = el.offsetHeight || 1;
      var v = p.value;
      el.style.setProperty('--lq-base', (0.08 * v).toFixed(3));
      el.style.setProperty('--lq-spot', (0.15 * v).toFixed(3));
      el.style.setProperty('--lq-x', px.value.toFixed(1) + 'px');
      el.style.setProperty('--lq-y', py.value.toFixed(1) + 'px');
      el.style.setProperty('--lq-r', (1.5 * Math.min(w, h)).toFixed(1) + 'px');

      var ox = px.value - startX, oy = py.value - startY;
      var maxOffset = Math.min(w, h);
      var tx = maxOffset * Math.tanh(0.05 * ox / maxOffset);
      var ty = maxOffset * Math.tanh(0.05 * oy / maxOffset);
      // .lq-surface（导航条等）的 CSS 已有 translateX(-50%)，不能覆盖 transform，只上高光
      if (!surfaceOnly) {
        var scale = 1 + (4 / h) * v;
        el.style.transform = 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) scale(' + scale.toFixed(4) + ')';
      }
    }

    function tick(now) {
      raf = 0;
      var dt = last ? Math.min(0.032, (now - last) / 1000) : 1 / 60;
      last = now;
      var active = false;
      active = p.step(dt) || active;
      active = px.step(dt) || active;
      active = py.step(dt) || active;
      apply();
      if (active) raf = requestAnimationFrame(tick);
      else last = 0;
    }
    function kick() { if (!raf && requestAnimationFrame) raf = requestAnimationFrame(tick); }

    function local(e) {
      if (!rect) rect = el.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    el.addEventListener('pointerdown', function (e) {
      if (document.documentElement.getAttribute('data-theme') !== 'liquid-glass') return;
      rect = el.getBoundingClientRect();     // 按下瞬间量一次，之后不再量（transform 会改 rect）
      var q = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      pressed = true; startX = q.x; startY = q.y;
      p.target = 1; px.value = q.x; py.value = q.y; px.target = q.x; py.target = q.y;
      px.velocity = 0; py.velocity = 0;
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      if (e.stopPropagation) e.stopPropagation();
      el.classList.add('lq-pressing');   // CSS 过渡暂停，拖动才跟手
      kick();
      if (e.pointerType === 'mouse') e.preventDefault();
    });
    el.addEventListener('pointermove', function (e) {
      if (!pressed) return;
      var q = local(e);
      px.value = q.x; py.value = q.y;   // snapTo(pointer)
      px.target = q.x; py.target = q.y; // 关键：target 一起改，否则弹簧会往起点拉 → 抽搐
      px.velocity = 0; py.velocity = 0;  // snapTo 同时清速度
      apply();                            // 立即重绘（否则弹簧停下后没有帧循环 → 拖了没反应）
      kick();
    });
    function release() {
      if (!pressed) return;
      pressed = false;
      el.classList.remove('lq-pressing');
      p.target = 0; px.target = startX; py.target = startY;
      kick();
    }
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
  }

  window.LiquidButtons = { init: function () {
    if (document.documentElement.getAttribute('data-theme') !== 'liquid-glass') {
      // 切回原生主题：清掉上次按压留下的 inline 变量/transform
      var all = document.querySelectorAll('.lq-btn, .lq-surface');
      for (var j = 0; j < all.length; j++) {
        all[j].style.transform = '';
        all[j].style.removeProperty('--lq-base');
        all[j].style.removeProperty('--lq-spot');
      }
      return;
    }
    var els = document.querySelectorAll('.lq-btn, .lq-surface');
    for (var i = 0; i < els.length; i++) setup(els[i]);
  } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', window.LiquidButtons.init);
  else window.LiquidButtons.init();
})();
