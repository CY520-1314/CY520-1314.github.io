/* 文章系统：
   - 列表与正文优先读服务器 /api/posts.jpg（可后台发布），失败时回退到 src/content.js 的静态文章
   - 正文 block 渲染：段落/小标题/引用/代码/图片/视频
   - 链接语法 [文字](地址) → 蓝色可点链接
   - 图片点击用 FLIP 从缩略图真实位置放大到全屏，关闭时缩回原位置
   - 文章/页面浏览量记录走 BlogStats */
(function () {
  'use strict';

  function fmt(n) {
    if (n == null || isNaN(n)) return '—';
    return Number(n).toLocaleString('zh-CN');
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function escAttr(s) { return esc(s).replace(/'/g, '&#39;'); }

  var apiCache = null, apiCacheAt = 0, apiList = null;

  function parseJSON(text) {
    var t = String(text == null ? '' : text).replace(/^\uFEFF/, '');
    try { return JSON.parse(t); } catch (e) { return null; }
  }
  function apiBase() {
    if (window.BlogStats && window.BlogStats.apiBase != null) return window.BlogStats.apiBase;
    return '';
  }
  function fixedUrl(u) {
    u = String(u || '');
    if (!u) return '';
    if (/^(https?:)?\/\//i.test(u) || u.charAt(0) === '/') return u;
    var base = apiBase() || (location.protocol + '//' + location.host);
    return base + '/' + u.replace(/^\.?\//, '');
  }

  function fetchPosts(cb) {
    var now = Date.now();
    if (apiList && now - apiCacheAt < 10000) { cb(null, apiList); return; }
    var url = apiBase() + '/api/posts.jpg?t=' + now;
    var xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.timeout = 8000;
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      var d = parseJSON(xhr.responseText);
      if (xhr.status >= 200 && xhr.status < 300 && d && d.ok && d.posts) {
        apiList = d.posts; apiCacheAt = now; cb(null, d.posts);
      } else cb(new Error('list unavailable'));
    };
    xhr.onerror = xhr.ontimeout = function () { cb(new Error('list unavailable')); };
    try { xhr.send(); } catch (e) { cb(e); }
  }

  function fetchPost(id, cb) {
    var now = Date.now();
    if (apiCache && apiCache[id] && now - apiCacheAt < 10000) { cb(null, apiCache[id]); return; }
    var url = apiBase() + '/api/posts.jpg?id=' + encodeURIComponent(id) + '&t=' + now;
    var xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.timeout = 8000;
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      var d = parseJSON(xhr.responseText);
      if (xhr.status >= 200 && xhr.status < 300 && d && d.ok && d.post) {
        if (!apiCache) apiCache = {};
        apiCache[id] = d.post; cb(null, d.post);
      } else cb(new Error('post unavailable'));
    };
    xhr.onerror = xhr.ontimeout = function () { cb(new Error('post unavailable')); };
    try { xhr.send(); } catch (e) { cb(e); }
  }

  /* 静态文章列表（content.js）；服务器有文章时以服务器为准并合并静态兜底 */
  function staticList() {
    return (window.BlogArticles && window.BlogArticles.list) ? window.BlogArticles.list : [];
  }
  function staticGet(id) {
    if (window.BlogArticles && window.BlogArticles.get) {
      try { return window.BlogArticles.get(id); } catch (e) {}
    }
    var arr = staticList();
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }

  /* 行内语法：**粗体**、`代码`、[文字](链接) → 蓝色链接 */
  function inline(text) {
    var s = esc(String(text == null ? '' : text));
    /* 代码先占位 */
    var codes = [];
    s = s.replace(/`([^`]+)`/g, function (_m, c) { codes.push(c); return '\u0000' + (codes.length - 1) + '\u0000'; });
    s = s.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g, function (_m, label, href) {
      var bad = /^javascript:/i.test(href);
      if (bad) return label;
      return '<a class="article-link" href="' + escAttr(href) + '" target="_blank" rel="noopener">' + label + '</a>';
    });
    s = s.replace(/\u0000(\d+)\u0000/g, function (_m, i) { return '<code>' + codes[+i] + '</code>'; });
    return s;
  }

  function renderBlocks(blocks) {
    var html = '';
    if (!blocks || !blocks.length) return '';
    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i] || {};
      var t = b.type || 'p';
      if (t === 'p') html += '<p class="anim-block">' + inline(b.text) + '</p>';
      else if (t === 'h2') html += '<h2 class="anim-block">' + inline(b.text) + '</h2>';
      else if (t === 'h3') html += '<h3 class="anim-block">' + inline(b.text) + '</h3>';
      else if (t === 'quote') html += '<blockquote class="anim-block">' + inline(b.text) + '</blockquote>';
      else if (t === 'code') html += '<pre class="anim-block"><code>' + esc(b.text) + '</code></pre>';
      else if (t === 'image') {
        var u = fixedUrl(b.url);
        if (!u) continue;
        html += '<figure class="article-figure anim-block">'
          + '<img class="article-img" src="' + escAttr(u) + '" alt="' + escAttr(b.caption || '文章图片') + '" loading="lazy" decoding="async">'
          + (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') + '</figure>';
      } else if (t === 'video') {
        var v = fixedUrl(b.url);
        if (!v) continue;
        html += '<figure class="article-figure article-video anim-block">'
          + '<video controls playsinline preload="metadata" src="' + escAttr(v) + '"></video>'
          + (b.caption ? '<figcaption>' + esc(b.caption) + '</figcaption>' : '') + '</figure>';
      }
    }
    return html;
  }

  /* 图片灯箱：从图片实际位置放大，关闭缩回原位置（FLIP + 多关键帧，GPU 变换） */
  function easeSamples(n, ease) {
    /* 用标准缓动曲线采样成多段关键帧，避免单段过渡的卡顿感 */
    n = n || 16;
    var out = [];
    var x1 = ease[0], y1 = ease[1], x2 = ease[2], y2 = ease[3];
    function bez(t, p1, p2) { var u = 1 - t; return u * u * u * 0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t; }
    function solveX(t) {
      var lo = 0, hi = 1;
      for (var i = 0; i < 20; i++) {
        var mid = (lo + hi) / 2;
        if (bez(mid, x1, x2) < t) lo = mid; else hi = mid;
      }
      return (lo + hi) / 2;
    }
    for (var i = 0; i <= n; i++) {
      var t = i / n;
      var e = bez(solveX(t), y1, y2);
      out.push({ t: t, e: e });
    }
    return out;
  }
  var LB_EASE = [0.22, 1, 0.36, 1];
  var LB_SAMPLES = null;

  function ensureLightbox() {
    var lb = document.getElementById('img-lightbox');
    if (lb) return lb;
    lb = document.createElement('div');
    lb.id = 'img-lightbox';
    lb.className = 'img-lightbox';
    lb.setAttribute('aria-hidden', 'true');
    lb.innerHTML = '<div class="lb-backdrop"></div>'
      + '<button class="lb-close" type="button" aria-label="关闭图片">×</button>'
      + '<div class="lb-stage"><img class="lb-img" alt="" draggable="false"></div>';
    document.body.appendChild(lb);
    lb.querySelector('.lb-close').addEventListener('click', function (e) { e.stopPropagation(); closeLightbox(); });
    /* 点空白区域（除图片本身与关闭按钮外的任意位置）都可以关闭 */
    lb.addEventListener('click', function (e) {
      if (e.target && e.target.classList && e.target.classList.contains('lb-img')) return;
      closeLightbox();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.keyCode === 27) closeLightbox();
    });
    return lb;
  }

  var lbState = null;

  function lbCleanup(lb) {
    var img = lb.querySelector('.lb-img');
    img.getAnimations && img.getAnimations().forEach(function (a) { try { a.cancel(); } catch (e) {} });
    lb.classList.remove('is-open', 'is-closing');
    lb.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('lb-lock');
    img.removeAttribute('src');
    img.style.transform = '';
    img.style.opacity = '';
    img.style.borderRadius = '';
  }

  function openLightbox(src, originEl, alt) {
    if (lbState && lbState.open) return;
    var lb = ensureLightbox();
    var img = lb.querySelector('.lb-img');
    var from = originEl && originEl.getBoundingClientRect ? originEl.getBoundingClientRect() : null;
    var vw = window.innerWidth || document.documentElement.clientWidth;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    var nw = (originEl && originEl.naturalWidth) || img.naturalWidth || (from ? from.width : vw * .8);
    var nh = (originEl && originEl.naturalHeight) || img.naturalHeight || (from ? from.height : vh * .6);
    var maxW = vw * .92, maxH = vh * .86;
    var ratio = Math.min(maxW / nw, maxH / nh);
    var tw = Math.max(60, nw * ratio), th = Math.max(60, nh * ratio);
    var toRect = { left: (vw - tw) / 2, top: (vh - th) / 2, width: tw, height: th };
    var start = from ? { left: from.left, top: from.top, width: from.width, height: from.height }
      : { left: vw / 2 - 1, top: vh / 2 - 1, width: 2, height: 2 };
    lbState = { origin: originEl, start: start, to: toRect, open: true };
    img.getAnimations && img.getAnimations().forEach(function (an) { try { an.cancel(); } catch (e) {} });
    img.src = src;
    img.alt = alt || '';
    /* 最终位置直接定好；动画只改 transform/opacity，走合成层不触发重排 */
    img.style.left = toRect.left + 'px';
    img.style.top = toRect.top + 'px';
    img.style.width = toRect.width + 'px';
    img.style.height = toRect.height + 'px';
    img.style.transformOrigin = '0 0';
    var dx = start.left - toRect.left, dy = start.top - toRect.top;
    var sx = start.width / toRect.width, sy = start.height / toRect.height;
    lb.classList.add('is-open');
    lb.classList.remove('is-closing');
    lb.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('lb-lock');

    if (!LB_SAMPLES) LB_SAMPLES = easeSamples(16, LB_EASE);
    var frames = [];
    for (var i = 0; i < LB_SAMPLES.length; i++) {
      var s = LB_SAMPLES[i];
      var k = s.e;
      var tx = dx * (1 - k), ty = dy * (1 - k);
      var scx = sx + (1 - sx) * k, scy = sy + (1 - sy) * k;
      var rad = 10 + (4 - 10) * k;
      frames.push({ offset: s.t, transform: 'translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0) scale(' + scx.toFixed(4) + ',' + scy.toFixed(4) + ')', borderRadius: rad.toFixed(1) + 'px' });
    }
    frames.push({ offset: 1, transform: 'translate3d(0,0,0) scale(1,1)', borderRadius: '4px' });
    try {
      var a = img.animate(frames, { duration: 380, easing: 'linear', fill: 'both' });
      a.onfinish = function () { try { if (lbState && lbState.open) { img.style.transform = ''; img.style.borderRadius = '4px'; a.cancel(); } } catch (e) {} };
    } catch (e) { img.style.transition = 'transform .38s cubic-bezier(.22,1,.36,1)'; img.style.transform = ''; }
    var bd = lb.querySelector('.lb-backdrop');
    if (bd && bd.animate) {
      try { bd.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' }); } catch (e) {}
    }
  }

  function closeLightbox() {
    var lb = document.getElementById('img-lightbox');
    if (!lb || !lb.classList.contains('is-open') || !lbState) return;
    if (lbState.closing) return;
    var img = lb.querySelector('.lb-img');
    var st = lbState;
    var origin = st.origin;
    var to = st.to;
    var from = st.start;
    if (!origin || !origin.getBoundingClientRect) { lbCleanup(lb); lbState = null; return; }
    var cur = origin.getBoundingClientRect();
    var dx = cur.left - to.left, dy = cur.top - to.top;
    var sx = cur.width / to.width, sy = cur.height / to.height;
    st.closing = true;
    lb.classList.add('is-closing');

    if (!LB_SAMPLES) LB_SAMPLES = easeSamples(16, LB_EASE);
    var frames = [];
    for (var i = 0; i < LB_SAMPLES.length; i++) {
      var s = LB_SAMPLES[i];
      var k = s.e;
      var tx = dx * k, ty = dy * k;
      var scx = 1 + (sx - 1) * k, scy = 1 + (sy - 1) * k;
      var rad = 4 + (10 - 4) * k;
      frames.push({ offset: s.t, transform: 'translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0) scale(' + scx.toFixed(4) + ',' + scy.toFixed(4) + ')', borderRadius: rad.toFixed(1) + 'px' });
    }
    frames.push({ offset: 1, transform: 'translate3d(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px,0) scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ')', borderRadius: '10px' });
    var done = function () { lbCleanup(lb); lbState = null; };
    try {
      var a = img.animate(frames, { duration: 320, easing: 'linear', fill: 'both' });
      a.onfinish = done;
      setTimeout(function () { if (lbState === st && st.closing) done(); }, 420);
    } catch (e) { done(); }
    var bd = lb.querySelector('.lb-backdrop');
    if (bd && bd.animate) {
      try {
        var curOp = parseFloat(getComputedStyle(bd).opacity) || 1;
        bd.animate([{ opacity: curOp }, { opacity: 0 }], { duration: 280, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' });
      } catch (e) {}
    }
  }

  function bindLightbox(root) {
    var imgs = root.querySelectorAll('.article-img');
    for (var i = 0; i < imgs.length; i++) {
      if (imgs[i].__lbBound) continue;
      imgs[i].__lbBound = true;
      imgs[i].addEventListener('click', function (e) {
        e.stopPropagation();
        openLightbox(this.getAttribute('src'), this, this.getAttribute('alt'));
      });
    }
  }

  /* 列表 */
  function renderList(items, viewsById) {
    var list = document.getElementById('article-list');
    if (!list) return;
    if (!items || !items.length) { list.innerHTML = '<li>还没有文章</li>'; return; }
    var html = '';
    for (var i = 0; i < items.length; i++) {
      var a = items[i];
      if (a.hidden) continue;
      var v = viewsById && typeof viewsById[a.id] === 'number' ? viewsById[a.id] : 0;
      html += '<li><a href="article.html?id=' + encodeURIComponent(a.id) + '">'
        + '<span class="article-title">' + esc(a.title) + '</span>'
        + '<span class="article-meta"><span>' + esc(a.date || '') + '</span>'
        + '<span class="article-view">浏览 ' + fmt(v) + '</span></span>'
        + (a.excerpt ? '<p class="article-excerpt">' + esc(a.excerpt) + '</p>' : '')
        + '</a></li>';
    }
    list.innerHTML = html || '<li>还没有文章</li>';
  }

  function fetchStats(cb) {
    if (!window.BlogStats) { cb(new Error('no stats')); return; }
    window.BlogStats.fetchStats(function (err, stats) {
      if (err || !stats) { cb(err || new Error('stats unavailable')); return; }
      var map = {};
      var arts = stats.articles || [];
      for (var i = 0; i < arts.length; i++) map[arts[i].id] = arts[i].views;
      cb(null, map);
    });
  }

  function initArticles() {
    var page = (document.body && document.body.getAttribute('data-page')) || '';
    if (page !== 'articles') return;
    var listEl = document.getElementById('article-list');
    if (!listEl || listEl.__artListDone) return;
    listEl.__artListDone = true;
    var render = function (items) {
      renderList(items, null);
      fetchStats(function (err, map) { if (!err) renderList(items, map); });
    };
    fetchPosts(function (err, posts) {
      if (!err && posts && posts.length) {
        /* 服务器文章优先，保留静态文章里服务器没有的 */
        var seen = {};
        var merged = [];
        var i;
        for (i = 0; i < posts.length; i++) { seen[posts[i].id] = true; merged.push(posts[i]); }
        var st = staticList();
        for (i = 0; i < st.length; i++) if (!seen[st[i].id]) merged.push(st[i]);
        render(merged);
      } else {
        render(staticList());
      }
    });
  }

  function renderArticleView(container, art) {
    var html = '<p class="article-date">' + esc(art.date || '') + '</p>'
      + '<h1>' + esc(art.title) + '</h1>';
    if (art.excerpt) html += '<p class="page-desc">' + esc(art.excerpt) + '</p>';
    html += '<div class="article-body">' + renderBlocks(art.blocks) + '</div>'
      + '<a class="back lq-btn article-back" href="articles.html" draggable="false">← 返回文章列表</a>';
    container.innerHTML = html;
    document.title = art.title + ' · 久留美';
    bindLightbox(container);
    /* 正文块依次浮现 */
    var blocks = container.querySelectorAll('.anim-block');
    for (var i = 0; i < blocks.length; i++) {
      blocks[i].style.animationDelay = (0.05 + i * 0.04) + 's';
    }
  }

  function initArticle() {
    var root = document.getElementById('article-root');
    if (!root) return;
    var m = /[?&]id=([^&]+)/.exec(window.location.search || '');
    var id = m ? decodeURIComponent(m[1]) : '';
    if (root.__artDone === id) return;
    root.__artDone = id;
    var fromStatic = staticGet(id);
    var after = function (art, isServer) {
      if (!art) {
        root.innerHTML = '<h1>文章不存在</h1><p class="page-desc">没有找到这篇文章。</p>'
          + '<a class="back lq-btn" href="articles.html">← 返回文章列表</a>';
        return;
      }
      renderArticleView(root, art);
      if (window.BlogStats) {
        window.BlogStats.trackArticle(id, art.title);
        var vp = document.createElement('p');
        vp.className = 'article-views';
        vp.textContent = '浏览 —';
        var meta = root.querySelector('.article-date');
        if (meta && meta.parentNode) meta.parentNode.insertBefore(vp, meta.nextSibling);
        window.BlogStats.fetchStats(function (err, stats) {
          if (err || !stats) return;
          var arts = stats.articles || [];
          for (var i = 0; i < arts.length; i++) {
            if (arts[i].id === id) { vp.textContent = '浏览 ' + fmt(arts[i].views); return; }
          }
          vp.textContent = '浏览 0';
        });
      }
    };
    fetchPost(id, function (err, post) {
      if (!err && post) {
        if (!post.blocks && post.body) {
          post.blocks = [];
          for (var i = 0; i < post.body.length; i++) post.blocks.push({ type: 'p', text: post.body[i] });
        }
        after(post, true);
      } else {
        after(fromStatic, false);
      }
    });
  }

  function init() {
    var page = (document.body && document.body.getAttribute('data-page')) || '';
    if (page === 'articles') {
      initArticles();
    }
    if (document.getElementById('article-root')) initArticle();
  }

  window.BlogArticles = window.BlogArticles || {};
  window.BlogArticles.initList = initArticles;
  window.BlogArticles.initArticle = initArticle;
  window.BlogArticles.renderInline = inline;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
