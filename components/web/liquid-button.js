/* ── LiquidButton 按压交互：直搬 InteractiveHighlight 的数值 ──
   KT_BASE_ALPHA 0.08 / KT_SPOT_ALPHA 0.15 / KT_RADIUS_MULTIPLIER 1.5
   spring: dampingRatio 0.5, stiffness 300, visibilityThreshold 0.001
   press scale: 1 → 1 + 4dp / height   (LiquidButton.updateInteractiveTransform)
   translation: maxOffset * tanh(0.05 * offset / maxOffset)
   ES5，兼容旧浏览器。 */
(function () {
  /* 临界阻尼弹簧（ω = 40）：解析解，任意 dt 都稳定，松手约 0.1s 内收住 */
  var OMEGA = 40;

  function Spring(initial) {
    this.value = initial || 0;
    this.target = this.value;
    this.velocity = 0;
  }
  Spring.prototype.step = function (dt) {
    if (dt <= 0) return true;
    var x = this.value - this.target;
    var v = this.velocity;
    if (Math.abs(x) < 0.0005 && Math.abs(v) < 0.02) {
      this.value = this.target; this.velocity = 0; return false;
    }
    var e = Math.exp(-OMEGA * dt);
    var c = v + OMEGA * x;
    var nx = (x + c * dt) * e;
    var nv = (v - OMEGA * c * dt) * e;
    this.value = this.target + nx;
    this.velocity = nv;
    if (Math.abs(nx) < 0.0005 && Math.abs(nv) < 0.005) {
      this.value = this.target; this.velocity = 0; return false;
    }
    return true;
  };

  function setup(el) {
    if (el.__lqBound) return;
    el.__lqBound = true;
    var isSurface = (el.className || '').indexOf('lq-surface') !== -1 && (el.className || '').indexOf('lq-btn') === -1;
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
      var scale = 1 + (4 / h) * v;
      if (isSurface) {
        // .lq-surface（导航条/菜单板）的 transform 由 CSS 负责（含 translateX(-50%)），这里只传变量
        el.style.setProperty('--lq-dx', tx.toFixed(2) + 'px');
        el.style.setProperty('--lq-dy', ty.toFixed(2) + 'px');
        el.style.setProperty('--lq-s', scale.toFixed(4));
      } else {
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

    function down(cx, cy) {
      if (document.documentElement.getAttribute('data-theme') !== 'liquid-glass') return;
      rect = el.getBoundingClientRect();     // 按下瞬间量一次，之后不再量（transform 会改 rect）
      var q = { x: cx - rect.left, y: cy - rect.top };
      pressed = true; startX = q.x; startY = q.y;
      p.target = 1; px.value = q.x; py.value = q.y; px.target = q.x; py.target = q.y;
      px.velocity = 0; py.velocity = 0;
      el.classList.add('lq-pressing');   // CSS 过渡暂停，拖动才跟手
      kick();
    }
    function move(cx, cy) {
      if (!pressed) return;
      if (!rect) rect = el.getBoundingClientRect();
      var q = { x: cx - rect.left, y: cy - rect.top };
      px.value = q.x; py.value = q.y;   // snapTo(pointer)
      px.target = q.x; py.target = q.y; // target 一起改，否则弹簧往起点拉 → 抽搐
      px.velocity = 0; py.velocity = 0;
      apply();                            // 立即重绘（否则弹簧停下后没有帧循环 → 拖了没反应）
      kick();
    }
    function release() {
      if (!pressed) return;
      pressed = false;
      el.classList.remove('lq-pressing');
      // 松手立刻回正：位置与按压同时归位，速度清零，避免再等弹簧跑一段
      p.target = 0; p.velocity = 0;
      px.target = startX; px.value = startX; px.velocity = 0;
      py.target = startY; py.value = startY; py.velocity = 0;
      kick();
    }

    el.addEventListener('dragstart', function (e) { e.preventDefault(); });

    if (window.PointerEvent) {
      el.addEventListener('pointerdown', function (e) {
        // 子元素自己也是 .lq-btn/.lq-surface 时交给它处理（否则父级 setPointerCapture 抢走指针，click 会落到父级）
        // 子元素是链接/按钮时也不接管，避免抢走 click 导致链接不跳转（无 WebGL 回退按钮同理）
        var t = e.target;
        while (t && t !== el) {
          if (t.__lqBound) return;
          var tn = (t.tagName || '').toUpperCase();
          if (tn === 'A' || tn === 'BUTTON') return;
          t = t.parentNode;
        }
        down(e.clientX, e.clientY);
        if (!pressed) return;
        if (e.pointerType !== 'mouse' && e.cancelable) { /* 触摸拖动时避免页面滚动/原生拖拽 */ }
        try { el.setPointerCapture(e.pointerId); } catch (err) {}
        kick();
      });
      // 监听放在 window：不依赖 setPointerCapture，老浏览器捕获失败也能继续拖
      window.addEventListener('pointermove', function (e) { move(e.clientX, e.clientY); });
      window.addEventListener('pointerup', function (e) { move(e.clientX, e.clientY); release(); });
      window.addEventListener('pointercancel', release);
    } else {
      // 老 WebView 没有 PointerEvent：用 touch 事件回退，不影响链接点击
      el.addEventListener('touchstart', function (e) {
        var tgt = e.target;
        while (tgt && tgt !== el) {
          if (tgt.__lqBound) return;
          var tg = (tgt.tagName || '').toUpperCase();
          if (tg === 'A' || tg === 'BUTTON') return;
          tgt = tgt.parentNode;
        }
        var t = e.changedTouches && e.changedTouches[0];
        if (t) down(t.clientX, t.clientY);
        kick();
      });
      window.addEventListener('touchmove', function (e) {
        var t = e.changedTouches && e.changedTouches[0];
        if (t) move(t.clientX, t.clientY);
      }, { passive: true });
      window.addEventListener('touchend', function (e) {
        var t = e.changedTouches && e.changedTouches[0];
        if (t) move(t.clientX, t.clientY);
        release();
      });
      window.addEventListener('touchcancel', release);
    }
  }

  window.LiquidButtons = { init: function () {
    if (document.documentElement.getAttribute('data-theme') !== 'liquid-glass') {
      // 切回原生主题：清掉上次按压留下的 inline 变量/transform
      var all = document.querySelectorAll('.lq-btn, .lq-surface');
      for (var j = 0; j < all.length; j++) {
        all[j].style.transform = '';
        all[j].style.removeProperty('--lq-base');
        all[j].style.removeProperty('--lq-spot');
        all[j].style.removeProperty('--lq-x');
        all[j].style.removeProperty('--lq-y');
        all[j].style.removeProperty('--lq-r');
        all[j].style.removeProperty('--lq-dx');
        all[j].style.removeProperty('--lq-dy');
        all[j].style.removeProperty('--lq-s');
      }
      return;
    }
    var els = document.querySelectorAll('.lq-btn, .lq-surface');
    for (var i = 0; i < els.length; i++) setup(els[i]);
  } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', window.LiquidButtons.init);
  else window.LiquidButtons.init();
})();
