/* 站点文章数据（纯前端口径，供文章列表与访问统计标题使用）。
   新增文章时在 POSTS 里加一条，文章页 article.html?id=<id> 会按 id 渲染。 */
(function () {
  'use strict';
  var POSTS = [
    {
      id: 'build-blog',
      title: '这个博客是怎么搭起来的',
      date: '2026-12-16',
      excerpt: '从静态页面、React 15 到免费主机，一共改了几版。',
      body: [
        '最初这里只有一张首页。后来页面拆成四个：首页、文章、工具、设置，导航共用一套。',
        '前端用 HTML、CSS、JavaScript 写，React 15.6.2 只负责把静态首屏接管成可交互的界面，不经过打包器。',
        '站点现在放在免费主机上，根目录 /htdocs；GitHub Pages 保留了另一份，域名是 github.xitide.top。',
        '浏览量由服务器记录：每次打开页面，前端把访问记录发到服务器上的统计接口，数据存在服务器本地。'
      ]
    },
    {
      id: 'views-counter',
      title: '浏览量是怎么记的',
      date: '2026-12-16',
      excerpt: '同一访客 60 秒内只记一次，GitHub 那边也会把数据发回服务器。',
      body: [
        '访问记录由服务器统一保存，不依赖浏览器本地存储。',
        '主页和文章页打开时，前端向 /api/track 发一条记录；同一个人对同一个页面 60 秒内只记一次。',
        'GitHub Pages 上的页面也接入了同一套统计：记录会跨域发回主机域名，由服务器汇总。',
        '首页的浏览量图表按天聚合，画出累计浏览量的 K 线，和股票走势图一样。'
      ]
    }
  ];

  function get(id) {
    for (var i = 0; i < POSTS.length; i++) {
      if (POSTS[i].id === id) return POSTS[i];
    }
    return null;
  }

  function renderArticle(el, id) {
    var a = get(id);
    if (!a) {
      el.innerHTML = '<h1>文章不存在</h1><p class="page-desc">没有找到这篇文章。</p>'
        + '<a class="back" href="articles.html">← 返回文章列表</a>';
      return;
    }
    var paras = '';
    for (var i = 0; i < a.body.length; i++) {
      paras += '<p>' + a.body[i].replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</p>';
    }
    el.innerHTML = '<p class="article-date">' + a.date + '</p>'
      + '<h1>' + a.title.replace(/</g, '&lt;') + '</h1>'
      + '<div class="article-body">' + paras + '</div>'
      + '<a class="back" href="articles.html">← 返回文章列表</a>';
    document.title = a.title + ' · CY520-1314 · 博客';
  }

  window.BlogArticles = window.BlogArticles || {};
  window.BlogArticles.list = POSTS;
  window.BlogArticles.get = get;
  window.BlogArticles.renderArticle = renderArticle;
})();
