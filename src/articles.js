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

  /* 图片灯箱：从图片实际位置放大，关闭缩回原位置（FLIP） */
  function ensureLightbox() {
    var lb = document.getElementById('img-lightbox');
    if (lb) return lb;
    lb = document.createElement('div');
    lb.id = 'img-lightbox';
    lb.className = 'img-lightbox';
    lb.setAttribute('aria-hidden', 'true');
    lb.innerHTML = '<div class="lb-backdrop"></div>'
      + '<button class="lb-close" type="button" aria-label="关闭图片">×</button>'
      + '<div class="lb-stage"><img class="lb-img" alt=""></div>';
    document.body.appendChild(lb);
    lb.querySelector('.lb-backdrop').addEventListener('click', function () { closeLightbox(); });
    lb.querySelector('.lb-close').addEventListener('click', function () { closeLightbox(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' || e.keyCode === 27) closeLightbox(); });
    return lb;
  }

  var lbState = null;

  function openLightbox(src, originEl, alt) {
    var lb = ensureLightbox();
    var stage = lb.querySelector('.lb-stage');
    var img = lb.querySelector('.lb-img');
    var from = originEl && originEl.getBoundingClientRect ? originEl.getBoundingClientRect() : null;
    var vw = window.innerWidth || document.documentElement.clientWidth;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    /* 目标尺寸：按原图自然比例放大到不超出视口（点击时用缩略图已加载的自然尺寸） */
    var nw = (originEl && originEl.naturalWidth) || img.naturalWidth || (from ? from.width : vw * .8);
    var nh = (originEl && originEl.naturalHeight) || img.naturalHeight || (from ? from.height : vh * .6);
    var maxW = vw * .92, maxH = vh * .86;
    var ratio = Math.min(maxW / nw, maxH / nh);
    var tw = Math.max(60, nw * ratio), th = Math.max(60, nh * ratio);
    var toRect = { left: (vw - tw) / 2, top: (vh - th) / 2, width: tw, height: th };
    var start = from ? { left: from.left, top: from.top, width: from.width, height: from.height }
      : { left: vw / 2 - 1, top: vh / 2 - 1, width: 2, height: 2 };
    lbState = { origin: originEl, start: start };
    img.src = src;
    img.alt = alt || '';
    img.style.transition = 'none';
    img.style.left = start.left + 'px';
    img.style.top = start.top + 'px';
    img.style.width = start.width + 'px';
    img.style.height = start.height + 'px';
    img.style.borderRadius = '10px';
    lb.className = 'img-lightbox is-open';
    lb.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('lb-lock');
    /* 下一帧开始放大 */
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        img.style.transition = 'left .38s cubic-bezier(.22,1,.36,1), top .38s cubic-bezier(.22,1,.36,1), width .38s cubic-bezier(.22,1,.36,1), height .38s cubic-bezier(.22,1,.36,1), border-radius .38s cubic-bezier(.22,1,.36,1)';
        img.style.left = toRect.left + 'px';
        img.style.top = toRect.top + 'px';
        img.style.width = toRect.width + 'px';
        img.style.height = toRect.height + 'px';
        img.style.borderRadius = '4px';
      });
    });
  }

  function closeLightbox() {
    var lb = document.getElementById('img-lightbox');
    if (!lb || !lb.classList.contains('is-open')) return;
    var img = lb.querySelector('.lb-img');
    var st = lbState;
    var to = st && st.origin && st.origin.getBoundingClientRect ? st.origin.getBoundingClientRect() : st.start;
    if (to && to.width > 0) {
      img.style.transition = 'left .34s cubic-bezier(.22,1,.36,1), top .34s cubic-bezier(.22,1,.36,1), width .34s cubic-bezier(.22,1,.36,1), height .34s cubic-bezier(.22,1,.36,1), border-radius .34s cubic-bezier(.22,1,.36,1)';
      img.style.left = to.left + 'px';
      img.style.top = to.top + 'px';
      img.style.width = to.width + 'px';
      img.style.height = to.height + 'px';
      img.style.borderRadius = '10px';
    }
    lb.className = 'img-lightbox';
    lb.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('lb-lock');
    setTimeout(function () {
      if (!lb.classList.contains('is-open')) { img.src = ''; img.style.left = ''; img.style.top = ''; img.style.width = ''; img.style.height = ''; }
    }, 380);
  }

  function bindLightbox(root) {
    var imgs = root.querySelectorAll('.article-img');
    for (var i = 0; i < imgs.length; i++) {
      if (imgs[i].__lbBound) continue;
      imgs[i].__lbBound = true;
      imgs[i].addEventListener('click', function () {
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
