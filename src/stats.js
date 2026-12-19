/* 访问统计：统一从服务器读取与记录。
   服务器域名（xitide.top / kurumi.tttttttttt.top）走同源；
   GitHub Pages（github.xitide.top / *.github.io）跨域把数据发回服务器。 */
(function () {
  'use strict';
  var host = window.location.hostname || '';
  var isHost = /(^|\.)tttttttttt\.top$/i.test(host) || /^(www\.)?xitide\.top$/i.test(host);
  var API_BASE = isHost ? '' : 'https://kurumi.tttttttttt.top';

  var cache = null;
  var cacheAt = 0;

  function pageInfo() {
    var page = (document.body && document.body.getAttribute('data-page')) || 'index';
    var kind = 'page';
    var path = page;
    var title = document.title || '';
    if (page === 'article') {
      kind = 'article';
      var m = /[?&]id=([^&]+)/.exec(window.location.search || '');
      path = m ? decodeURIComponent(m[1]).replace(/[^\w\-\.]/g, '') : 'unknown';
      if (window.BlogArticles && window.BlogArticles.get) {
        var a = window.BlogArticles.get(path);
        if (a) title = a.title;
      }
    }
    return { path: path, kind: kind, title: title };
  }

  function request(path, params) {
    var qs = [];
    for (var k in params) {
      if (params.hasOwnProperty(k) && params[k] != null) {
        qs.push(encodeURIComponent(k) + '=' + encodeURIComponent(params[k]));
      }
    }
    var url = API_BASE + '/api/' + path + '.jpg' + (qs.length ? '?' + qs.join('&') : '');
    return url;
  }

  function track() {
    var info = pageInfo();
    var url = request('track', {
      path: info.path, kind: info.kind, title: info.title, t: Date.now()
    });
    /* 图片请求不需要跨域权限，GitHub 页面也能把数据送到服务器 */
    var img = new Image();
    img.onload = img.onerror = function () { img.onload = img.onerror = null; };
    img.src = url;
  }

  function fetchStats(cb) {
    var now = Date.now();
    if (cache && now - cacheAt < 15000) {
      if (cb) cb(null, cache);
      return;
    }
    var xhr = new XMLHttpRequest();
    xhr.open('GET', request('stats', { t: now }), true);
    xhr.timeout = 10000;
    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) return;
      var data = null;
      try { data = JSON.parse(String(xhr.responseText || '').replace(/^\uFEFF/, '')); } catch (e) {}
      if (xhr.status >= 200 && xhr.status < 300 && data && data.ok) {
        cache = data;
        cacheAt = now;
        if (cb) cb(null, data);
      } else {
        if (cb) cb(new Error('stats unavailable'));
      }
    };
    xhr.onerror = xhr.ontimeout = function () {
      if (cb) cb(new Error('stats unavailable'));
    };
    try { xhr.send(); } catch (e) { if (cb) cb(e); }
  }

  function trackArticle(id, title) {
    var url = request('track', { path: id, kind: 'article', title: title || '', t: Date.now() });
    var img = new Image();
    img.onload = img.onerror = function () { img.onload = img.onerror = null; };
    img.src = url;
  }

  window.BlogStats = {
    apiBase: API_BASE,
    request: request,
    track: track,
    trackArticle: trackArticle,
    fetchStats: fetchStats
  };

  function start() {
    track();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
