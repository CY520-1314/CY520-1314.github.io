/* 站点设置：模糊、亮度、对比度、字号、版心宽度、行高、透明度、缩放、字距、主题。
   项目按英文键名字母顺序排列，修改后写入 localStorage 并即时应用 CSS 变量。 */
(function () {
  'use strict';
  var KEY = 'blog-settings-v1';
  var root = document.documentElement;

  var DEFS = [
    { key: 'blur', en: 'Blur', zh: '模糊度', min: 0, max: 200, step: 5, def: 100, unit: '%', css: '--set-blur', kind: 'ratio' },
    { key: 'bright', en: 'Brightness', zh: '亮度', min: 80, max: 140, step: 2, def: 100, unit: '%', css: '--set-bright', kind: 'ratio' },
    { key: 'contrast', en: 'Contrast', zh: '对比度', min: 80, max: 140, step: 2, def: 100, unit: '%', css: '--set-contrast', kind: 'ratio' },
    { key: 'font', en: 'Font Size', zh: '字号', min: 85, max: 130, step: 5, def: 100, unit: '%', css: '--set-font', kind: 'ratio' },
    { key: 'width', en: 'Layout Width', zh: '版心宽度', min: 16, max: 46, step: 1, def: 46, unit: 'rem', css: '--set-width', kind: 'rem' },
    { key: 'lh', en: 'Line Height', zh: '行高', min: 150, max: 220, step: 5, def: 185, unit: '%', css: '--set-lh', kind: 'ratio' },
    { key: 'opacity', en: 'Opacity', zh: '透明度', min: 20, max: 100, step: 5, def: 100, unit: '%', css: '--set-opacity', kind: 'ratio' },
    { key: 'radius', en: 'Radius', zh: '圆角', kind: 'radius', def: 'round' },
    { key: 'scale', en: 'Scale', zh: '比例缩放', min: 85, max: 120, step: 5, def: 100, unit: '%', css: '--set-scale', kind: 'ratio' },
    { key: 'spacing', en: 'Spacing', zh: '字距', min: 0, max: 80, step: 2, def: 20, unit: '', css: '--set-ls', kind: 'em' },
    { key: 'theme', en: 'Theme', zh: '主题', kind: 'theme' }
  ];

  function read() {
    var out = {};
    try {
      var raw = localStorage.getItem(KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      if (parsed && typeof parsed === 'object') out = parsed;
    } catch (e) {}
    for (var i = 0; i < DEFS.length; i++) {
      var d = DEFS[i];
      if (d.kind === 'theme') continue;
      if (d.kind === 'radius') { if (out[d.key] !== 'sharp') out[d.key] = 'round'; continue; }
      if (typeof out[d.key] !== 'number' || !isFinite(out[d.key])) out[d.key] = d.def;
      if (out[d.key] < d.min) out[d.key] = d.min;
      if (out[d.key] > d.max) out[d.key] = d.max;
    }
    return out;
  }

  function write(values) {
    try { localStorage.setItem(KEY, JSON.stringify(values)); } catch (e) {}
  }

  function apply(values) {
    for (var i = 0; i < DEFS.length; i++) {
      var d = DEFS[i];
      if (d.kind === 'theme') continue;
      if (d.kind === 'radius') {
        root.setAttribute('data-radius', values[d.key] === 'sharp' ? 'sharp' : 'round');
        continue;
      }
      var v = values[d.key];
      if (typeof v !== 'number') v = d.def;
      var out;
      if (d.kind === 'res') out = v + 'px';
      else if (d.kind === 'rem') out = v + 'rem';
      else if (d.kind === 'em') out = (v / 1000).toFixed(3) + 'em';
      else out = String(v / 100);
      root.style.setProperty(d.css, out);
    }
    root.setAttribute('data-settings-ready', '1');
  }

  var values = read();
  apply(values);

  function fmt(d, v) {
    if (d.kind === 'ratio') return v + d.unit;
    if (d.kind === 'rem') return v + ' ' + d.unit;
    if (d.kind === 'em') return (v / 1000).toFixed(2) + 'em';
    return String(v);
  }

  function fire() {
    try {
      var ev;
      if (typeof window.CustomEvent === 'function') {
        ev = new CustomEvent('blogsettingschange', { detail: { values: values } });
      } else {
        ev = document.createEvent('CustomEvent');
        ev.initCustomEvent('blogsettingschange', false, false, { values: values });
      }
      window.dispatchEvent(ev);
    } catch (e) {}
  }

  function set(key, val) {
    for (var i = 0; i < DEFS.length; i++) {
      if (DEFS[i].key === key && DEFS[i].kind === 'radius') {
        values[key] = (val === 'sharp') ? 'sharp' : 'round';
      } else if (DEFS[i].key === key && DEFS[i].kind !== 'theme') {
        if (val < DEFS[i].min) val = DEFS[i].min;
        if (val > DEFS[i].max) val = DEFS[i].max;
        values[key] = val;
      }
    }
    write(values);
    apply(values);
    fire();
  }

  function reset() {
    for (var i = 0; i < DEFS.length; i++) {
      if (DEFS[i].kind === 'radius') values[DEFS[i].key] = 'round';
      else if (DEFS[i].kind !== 'theme') values[DEFS[i].key] = DEFS[i].def;
    }
    write(values);
    apply(values);
    fire();
  }

  function build(el) {
    var html = '';
    for (var i = 0; i < DEFS.length; i++) {
      var d = DEFS[i];
      if (d.kind === 'theme') {
        html += '<div class="set-row" data-key="theme">'
          + '<span class="set-name"><b>' + d.en + '</b><span>' + d.zh + '</span></span>'
          + '<span class="set-theme">原生主题 · 樱粉</span></div>';
      } else if (d.kind === 'radius') {
        var sharp = values.radius === 'sharp';
        html += '<div class="set-row" data-key="radius">'
          + '<span class="set-name"><b>' + d.en + '</b><span>' + d.zh + '</span></span>'
          + '<span class="set-control radius-ctl">'
          + '<span class="radius-label r-l">圆角</span>'
          + '<button type="button" class="radius-toggle' + (sharp ? ' is-sharp' : '') + '" id="radius-toggle" role="switch" aria-checked="' + (sharp ? 'true' : 'false') + '" aria-label="圆角/直角切换">'
          + '<span class="radius-thumb"></span></button>'
          + '<span class="radius-label r-r">直角</span></span></div>';
      } else {
        html += '<label class="set-row" for="set-' + d.key + '">'
          + '<span class="set-name"><b>' + d.en + '</b><span>' + d.zh + '</span></span>'
          + '<span class="set-control"><input id="set-' + d.key + '" type="range" data-set-key="' + d.key + '"'
          + ' min="' + d.min + '" max="' + d.max + '" step="' + d.step + '" value="' + values[d.key] + '">'
          + '<output data-out="' + d.key + '">' + fmt(d, values[d.key]) + '</output></span>'
          + '</label>';
      }
    }
    html += '<button type="button" class="set-reset" id="set-reset">恢复默认设置</button>';
    el.innerHTML = html;

    var inputs = el.querySelectorAll('input[data-set-key]');
    for (var k = 0; k < inputs.length; k++) {
      inputs[k].addEventListener('input', function () {
        var key = this.getAttribute('data-set-key');
        var val = parseFloat(this.value);
        set(key, val);
        var out = el.querySelector('[data-out="' + key + '"]');
        for (var j = 0; j < DEFS.length; j++) {
          if (DEFS[j].key === key && out) out.textContent = fmt(DEFS[j], val);
        }
      });
    }
    var rsw = el.querySelector('#radius-toggle');
    if (rsw) {
      var setRadius = function (sharp) {
        rsw.classList.toggle('is-sharp', sharp);
        rsw.setAttribute('aria-checked', sharp ? 'true' : 'false');
        set('radius', sharp ? 'sharp' : 'round');
      };
      /* 点击立即切换；也支持左右拖拽：拖过半即切换，不松手也会生效 */
      var dragging = false, startX = 0, moved = false;
      var startDrag = function (x) { dragging = true; moved = false; startX = x; rsw.classList.add('is-dragging'); };
      var moveDrag = function (x) {
        if (!dragging) return;
        var dx = x - startX;
        if (Math.abs(dx) > 6) moved = true;
        var w = rsw.offsetWidth || 56;
        if (dx > w * 0.35) { setRadius(true); }        /* 向右拖：直角（滑块到右） */
        else if (dx < -w * 0.35) { setRadius(false); }  /* 向左拖：圆角（滑块到左） */
      };
      var endDrag = function () {
        if (!dragging) return;
        dragging = false;
        rsw.classList.remove('is-dragging');
      };
      rsw.addEventListener('pointerdown', function (e) { startDrag(e.clientX); try { rsw.setPointerCapture(e.pointerId); } catch (er) {} });
      rsw.addEventListener('pointermove', function (e) { moveDrag(e.clientX); });
      rsw.addEventListener('pointerup', endDrag);
      rsw.addEventListener('pointercancel', endDrag);
      rsw.addEventListener('touchstart', function (e) { if (!e.touches || !e.touches.length) return; startDrag(e.touches[0].clientX); }, false);
      rsw.addEventListener('touchmove', function (e) { if (e.touches && e.touches.length) moveDrag(e.touches[0].clientX); }, false);
      rsw.addEventListener('touchend', endDrag, false);
      rsw.addEventListener('click', function () {
        if (moved) { moved = false; return; }
        setRadius(!rsw.classList.contains('is-sharp'));
      });
    }
    var btn = el.querySelector('#set-reset');
    if (btn) {
      btn.addEventListener('click', function () {
        reset();
        for (var n = 0; n < inputs.length; n++) {
          var key2 = inputs[n].getAttribute('data-set-key');
          for (var j = 0; j < DEFS.length; j++) {
            if (DEFS[j].key === key2) inputs[n].value = values[key2];
          }
        }
        var outs = el.querySelectorAll('output[data-out]');
        for (var m = 0; m < outs.length; m++) {
          var k3 = outs[m].getAttribute('data-out');
          for (var q = 0; q < DEFS.length; q++) {
            if (DEFS[q].key === k3) outs[m].textContent = fmt(DEFS[q], values[k3]);
          }
        }
      });
    }
  }

  function mount(el) {
    if (!el || el.__blogSettingsMounted) return;
    el.__blogSettingsMounted = true;
    build(el);
  }

  window.BlogSettings = {
    defs: DEFS, read: read, set: set, reset: reset, apply: apply, mount: mount, KEY: KEY,
    init: function () {
      var el = document.getElementById('settings-panel');
      if (el) mount(el);
    }
  };

  function autoMount() {
    var el = document.getElementById('settings-panel');
    if (el) mount(el);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoMount);
  } else {
    autoMount();
  }
})();
