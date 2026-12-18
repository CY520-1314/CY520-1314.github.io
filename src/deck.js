/* 博客架构堆叠卡片交互（ES5，不依赖 React）
   - 静态 HTML 回退与 React 渲染共用
   - 上滑下一张、下滑上一张；首尾循环（真循环，无边界阻尼）
   - 卡片区域纵向拖动时锁定页面滚动；横向手势不切换
   - 支持触屏与鼠标拖拽；键盘与圆点切换；主题切换 / React 重渲染后恢复索引
   由 scripts/build-pages.js 在 app.js 之后加载。 */
(function () {
  'use strict';
  if (!document.querySelectorAll) return;

  var cache = {}; /* data-for -> 当前索引 */
  var supportsPassive = false;
  try {
    var testOpts = Object.defineProperty({}, 'passive', {
      get: function () { supportsPassive = true; }
    });
    window.addEventListener('arch-passive-test', null, testOpts);
    window.removeEventListener('arch-passive-test', null, testOpts);
  } catch (e) {}

  function now() {
    return (typeof Date.now === 'function') ? Date.now() : new Date().getTime();
  }
  function hasClass(el, c) {
    return (' ' + (el.className || '') + ' ').indexOf(' ' + c + ' ') !== -1;
  }
  function addClass(el, c) {
    if (el && !hasClass(el, c)) {
      el.className = (el.className ? el.className + ' ' : '') + c;
    }
  }
  function removeClass(el, c) {
    if (!el) return;
    el.className = (' ' + (el.className || '') + ' ')
      .replace(new RegExp(' ' + c + ' ', 'g'), ' ')
      .replace(/^\s+|\s+$/g, '');
  }
  function closestClass(el, cls) {
    while (el && el !== document.body) {
      if (el.nodeType === 1 && hasClass(el, cls)) return el;
      el = el.parentNode;
    }
    return null;
  }
  function keyOf(el) {
    return (el && el.getAttribute && el.getAttribute('data-for')) || '';
  }
  function setDy(deck, y) {
    if (deck && deck.style && deck.style.setProperty) {
      deck.style.setProperty('--dy', y + 'px');
    }
  }
  function resetDrag(deck) {
    removeClass(deck, 'is-dragging');
    setDy(deck, 0);
  }

  function findParts(deck) {
    var section = closestClass(deck, 'arch') || document;
    var key = keyOf(deck);
    var dots = null;
    var hint = null;
    if (key) {
      dots = section.querySelector('.arch-dots[data-for="' + key + '"]');
      hint = section.querySelector('.arch-hint[data-for="' + key + '"]');
    }
    if (!dots) dots = section.querySelector('[data-arch-dots]');
    if (!hint) hint = section.querySelector('.arch-hint');
    return { key: key, dots: dots, hint: hint };
  }

  function applyState(deck, index, parts) {
    var cards = deck.querySelectorAll('.arch-card');
    if (!cards.length) return;
    if (index < 0) index = 0;
    if (index >= cards.length) index = cards.length - 1;
    parts = parts || findParts(deck);

    /* 卡片高度平滑：换卡前锁定旧高，换卡后过渡到新高，避免下方内容跳动 */
    var prevH = deck.getBoundingClientRect ? deck.getBoundingClientRect().height : 0;

    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      removeClass(c, 'is-active');
      removeClass(c, 'is-prev');
      removeClass(c, 'is-next');
      if (i === index) addClass(c, 'is-active');
      else if (i === index - 1) addClass(c, 'is-prev');
      else if (i === index + 1) addClass(c, 'is-next');
      c.setAttribute('aria-hidden', i === index ? 'false' : 'true');
    }

    if (prevH > 0 && cards[index]) {
      var wantH = cards[index].offsetHeight;
      if (wantH > 0 && Math.abs(wantH - prevH) >= 1) {
        deck.style.height = prevH + 'px';
        void deck.offsetHeight; /* 强制回流，让浏览器先应用旧高 */
        deck.style.height = wantH + 'px';
        if (deck.__hTimer) clearTimeout(deck.__hTimer);
        deck.__hTimer = setTimeout(function () {
          deck.__hTimer = null;
          deck.style.height = '';
        }, 520); /* 略长于 .42s 过渡，结束后交还给内容自适应 */
      }
    }

    if (parts.dots) {
      var btns = parts.dots.querySelectorAll('.arch-dot');
      for (var j = 0; j < btns.length; j++) {
        if (j === index) btns[j].setAttribute('aria-current', 'true');
        else btns[j].removeAttribute('aria-current');
      }
      addClass(parts.dots, 'is-ready');
    }
    if (parts.hint) addClass(parts.hint, 'is-ready');

    addClass(deck, 'is-ready');
    removeClass(deck, 'is-dragging');
    setDy(deck, 0);
    deck.setAttribute('data-arch-index', String(index));
  }

  function setIndex(deck, index) {
    var parts = findParts(deck);
    var key = parts.key || 'default';
    var cards = deck.querySelectorAll('.arch-card');
    if (!cards.length) return;
    if (index < 0) index = 0;
    if (index >= cards.length) index = cards.length - 1;
    cache[key] = index;
    applyState(deck, index, parts);
  }

  function step(deck, dir) {
    var key = keyOf(deck) || 'default';
    var idx = (typeof cache[key] === 'number') ? cache[key] : 0;
    var cards = deck.querySelectorAll('.arch-card');
    var next = idx + dir;
    if (next < 0) next = cards.length - 1;
    if (next >= cards.length) next = 0;
    setIndex(deck, next);
  }

  function bindDots(dots) {
    dots.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== dots) {
        if (t.getAttribute && t.getAttribute('data-arch-to') !== null) {
          var idx = parseInt(t.getAttribute('data-arch-to'), 10);
          var section = closestClass(dots, 'arch') || document;
          var key = keyOf(dots);
          var deck = key
            ? section.querySelector('.arch-deck[data-for="' + key + '"]')
            : section.querySelector('.arch-deck');
          if (deck && !isNaN(idx)) setIndex(deck, idx);
          return;
        }
        t = t.parentNode;
      }
    }, false);
  }

  function bindDeck(deck) {
    var state = null;

    function eventPoint(e, changed) {
      var list = changed ? e.changedTouches : e.touches;
      if (list && list.length) return list[0];
      if (typeof e.clientX === 'number' && typeof e.clientY === 'number') return e;
      return null;
    }

    function start(e) {
      if (e.type === 'mousedown' && e.button !== 0) return;
      var t = eventPoint(e, false);
      if (!t || (e.touches && e.touches.length !== 1)) {
        if (state) resetDrag(deck);
        state = null;
        return;
      }
      state = {
        startX: t.clientX,
        startY: t.clientY,
        lastY: t.clientY,
        axis: null,
        startTime: now()
      };
    }

    function move(e) {
      if (!state) return;
      var t = eventPoint(e, false);
      if (!t || (e.touches && e.touches.length !== 1)) {
        resetDrag(deck);
        state = null;
        return;
      }
      var dx = t.clientX - state.startX;
      var dy = t.clientY - state.startY;

      if (!state.axis) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (Math.abs(dx) > Math.abs(dy)) {
          state.axis = 'x';
          return;
        }
        state.axis = 'y';
        addClass(deck, 'is-dragging');
      }
      if (state.axis !== 'y') return;

      if (e.cancelable) e.preventDefault();
      if (e.type === 'mousemove') deck.__archDragged = true;

      setDy(deck, dy);
      state.lastY = t.clientY;
    }

    function finish(e) {
      if (!state) return;
      var s = state;
      state = null;

      if (s.axis !== 'y') {
        resetDrag(deck);
        return;
      }

      var dy = s.lastY - s.startY;
      var endPoint = eventPoint(e, true);
      if (endPoint) dy = endPoint.clientY - s.startY;
      var dt = Math.max(1, now() - s.startTime);
      var h = deck.getBoundingClientRect ? deck.getBoundingClientRect().height : 0;
      var threshold = Math.max(42, Math.min(70, h * 0.22));
      var velocity = Math.abs(dy) / dt;
      var quick = Math.abs(dy) >= 20 && velocity >= 0.4;
      var delta = 0;
      if (Math.abs(dy) >= threshold || quick) {
        delta = (dy < 0) ? 1 : -1;
      }

      var key = keyOf(deck) || 'default';
      var idx = (typeof cache[key] === 'number') ? cache[key] : 0;
      var cards = deck.querySelectorAll('.arch-card');
      var next = idx + delta;
      if (next < 0) next = cards.length - 1;
      if (next >= cards.length) next = 0;

      resetDrag(deck);
      if (next !== idx) {
        cache[key] = next;
        applyState(deck, next, findParts(deck));
      }
    }

    function cancel() {
      if (!state) return;
      state = null;
      resetDrag(deck);
    }

    function onMouseMove(e) {
      move(e);
      if (!state) unbindMouse();
    }
    function onMouseUp(e) {
      finish(e);
      unbindMouse();
    }
    function unbindMouse() {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    }

    function onKey(e) {
      var k = e.key;
      var code = e.keyCode || e.which;
      if (k === 'ArrowUp' || k === 'ArrowLeft' || code === 38 || code === 37) {
        if (e.preventDefault) e.preventDefault();
        step(deck, -1);
      } else if (k === 'ArrowDown' || k === 'ArrowRight' || code === 40 || code === 39) {
        if (e.preventDefault) e.preventDefault();
        step(deck, 1);
      }
    }

    deck.addEventListener('touchstart', start, false);
    deck.addEventListener('touchmove', move, supportsPassive ? { passive: false } : false);
    deck.addEventListener('touchend', finish, false);
    deck.addEventListener('touchcancel', cancel, false);
    deck.addEventListener('keydown', onKey, false);

    /* 鼠标拖拽：mousedown 在卡区，move/up 挂 document 防止拖出区域丢事件 */
    deck.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      deck.__archDragged = false;
      start(e);
      if (state) {
        document.addEventListener('mousemove', onMouseMove, supportsPassive ? { passive: false } : false);
        document.addEventListener('mouseup', onMouseUp, false);
      }
    }, false);
    deck.addEventListener('click', function (e) {
      /* 刚完成一次纵向拖拽时吞掉 click，避免误触 */
      if (deck.__archDragged) {
        deck.__archDragged = false;
        if (e.preventDefault) e.preventDefault();
        e.stopPropagation();
      }
    }, true);
  }

  function initDeck(deck) {
    if (hasClass(deck, 'is-dragging')) return;
    var parts = findParts(deck);
    var key = parts.key || 'default';
    var cards = deck.querySelectorAll('.arch-card');
    if (!cards.length) return;

    var idx = cache[key];
    if (typeof idx !== 'number') idx = 0;
    if (idx >= cards.length) idx = 0;
    cache[key] = idx;
    applyState(deck, idx, parts);

    if (!deck.__archBound) {
      deck.__archBound = true;
      bindDeck(deck);
    }
    if (parts.dots && !parts.dots.__archBound) {
      parts.dots.__archBound = true;
      bindDots(parts.dots);
    }
  }

  function initAll() {
    var decks = document.querySelectorAll('.arch-deck');
    for (var i = 0; i < decks.length; i++) initDeck(decks[i]);
  }

  function observe() {
    var root = document.getElementById('root');
    if (!root || !window.MutationObserver || root.__archObserved) return;
    root.__archObserved = true;
    var scheduled = false;
    var mo = new MutationObserver(function () {
      if (scheduled) return;
      scheduled = true;
      setTimeout(function () {
        scheduled = false;
        initAll();
      }, 0);
    });
    mo.observe(root, { childList: true, subtree: true });
  }

  function start() {
    initAll();
    observe();
  }

  window.BlogArch = { refresh: initAll };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }

  window.addEventListener('blogthemechange', function () {
    setTimeout(initAll, 0);
  }, false);
})();
