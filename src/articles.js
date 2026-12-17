/* 文章页与文章列表的增强：列表按 POSTS 渲染并显示浏览量，
   文章页按 ?id= 渲染正文并向服务器记录该文章浏览。 */
(function () {
  'use strict';

  function fmt(n) {
    if (n == null || isNaN(n)) return '—';
    return Number(n).toLocaleString('zh-CN');
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function getArt() {
    return (window.BlogArticles && window.BlogArticles.list) ? window.BlogArticles.list : [];
  }

  function renderList(viewsById) {
    var list = document.getElementById('article-list');
    if (!list) return;
    var posts = getArt();
    if (!posts.length) {
      list.innerHTML = '<li>还没有文章</li>';
      return;
    }
    var html = '';
    for (var i = 0; i < posts.length; i++) {
      var a = posts[i];
      var v = viewsById && typeof viewsById[a.id] === 'number' ? viewsById[a.id] : 0;
      html += '<li><a href="article.html?id=' + encodeURIComponent(a.id) + '">'
        + '<span class="article-title">' + esc(a.title) + '</span>'
        + '<span class="article-meta"><span>' + esc(a.date || '') + '</span>'
        + '<span class="article-view">浏览 ' + fmt(v) + '</span></span>'
        + '<p class="article-excerpt">' + esc(a.excerpt || '') + '</p>'
        + '</a></li>';
    }
    list.innerHTML = html;
  }

  function initArticles() {
    var page = (document.body && document.body.getAttribute('data-page')) || '';
    if (page !== 'articles') return;
    renderList(null);
    if (window.BlogStats) {
      window.BlogStats.fetchStats(function (err, stats) {
        if (err || !stats) return;
        var map = {};
        var arts = stats.articles || [];
        for (var i = 0; i < arts.length; i++) map[arts[i].id] = arts[i].views;
        renderList(map);
        var viewMap = map;
        /* 后续刷新保持最新浏览量 */
        window.__articleViewsRefresh = function () {
          window.BlogStats.fetchStats(function (e2, s2) {
            if (e2 || !s2) return;
            var m = {};
            var arr = s2.articles || [];
            for (var j = 0; j < arr.length; j++) m[arr[j].id] = arr[j].views;
            renderList(m);
          });
        };
        return viewMap;
      });
    }
  }

  function initList() {
    initArticles();
  }
  function initArticle() {
    var root = document.getElementById('article-root');
    if (!root) return;
    var m = /[?&]id=([^&]+)/.exec(window.location.search || '');
    var id = m ? decodeURIComponent(m[1]) : '';
    if (!window.BlogArticles) return;
    window.BlogArticles.renderArticle(root, id);
    var art = window.BlogArticles.get(id);
    if (!art) return;
    var vp = document.createElement('p');
    vp.className = 'article-views';
    vp.textContent = '浏览 —';
    var meta = root.querySelector('.article-date');
    if (meta && meta.parentNode) meta.parentNode.insertBefore(vp, meta.nextSibling);
    var fill = function (count) { vp.textContent = '浏览 ' + fmt(count); };
    if (window.BlogStats) {
      window.BlogStats.trackArticle(id, art.title);
      window.BlogStats.fetchStats(function (err, stats) {
        if (err || !stats) return;
        var arts = stats.articles || [];
        for (var i = 0; i < arts.length; i++) {
          if (arts[i].id === id) { fill(arts[i].views); return; }
        }
        fill(0);
      });
    }
  }
  window.BlogArticles = window.BlogArticles || {};
  window.BlogArticles.initList = initList;
  window.BlogArticles.initArticle = initArticle;

  function init() {
    initArticles();
    var root = document.getElementById('article-root');
    if (root) initArticle();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
