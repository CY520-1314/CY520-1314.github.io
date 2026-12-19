/* 站点文章数据（静态兜底；服务器文章见 /api/posts.jpg）
   blocks: [{type:'p'|'h2'|'h3'|'quote'|'image'|'video'|'code', text/url/caption}]
   正文支持 [文字](链接) 语法：渲染成蓝色可点链接。 */
(function () {
  'use strict';
  var POSTS = [
    {
      id: 'ai-aggregate',
      title: 'AI 聚合站：把各家模型收进一个入口',
      date: '2026-12-20',
      excerpt: '一个只属于自己的 AI 聚合站：多供应商密钥、模型路由、对外密钥和用量统计。',
      blocks: [
        { type: 'p', text: '这阵子把 AI 聚合站搭好了，入口在 [AI 聚合站](http://admin.xitide.top/)。它做的事很简单：把各家供应商的 API 收进同一个入口，然后用一把自己签发的密钥去调用。' },
        { type: 'h2', text: '它长什么样' },
        { type: 'p', text: '后台分成几块：总览、供应商、模型与路由、对外密钥、用量明细、用户管理、设置。每个用户都管自己那一份数据——自己的供应商、自己的模型、自己的密钥，互不串门。' },
        { type: 'p', text: '管理员能看全局：所有用户的供应商、密钥前缀、调用量和计费，但看不到别人的完整明文密钥。' },
        { type: 'h2', text: '怎么用' },
        { type: 'p', text: '先在「供应商」里填 Base URL、接口类型和 API Key，拉一下模型列表，勾选要用的模型导入；再到「对外密钥」新建一把 sk-agw 开头的密钥。之后把 Base URL 指向聚合站，就能像调普通 OpenAI 接口一样使用。' },
        { type: 'quote', text: '一套密钥，一个入口，所有模型。' },
        { type: 'p', text: '注册需要 QQ 号或邮箱、密码、图形验证码和邮箱验证码；密码至少 8 位，要同时包含大写字母、小写字母、数字和符号。' },
        { type: 'p', text: '去 [AI 聚合站](http://admin.xitide.top/) 看看。' }
      ]
    },
    {
      id: 'build-blog',
      title: '这个博客是怎么搭起来的',
      date: '2026-12-16',
      excerpt: '从静态页面、React 15 到免费主机，一共改了几版。',
      blocks: [
        { type: 'p', text: '最初这里只有一张首页。后来页面拆成四个：首页、文章、工具、设置，导航共用一套。' },
        { type: 'p', text: '前端用 HTML、CSS、JavaScript 写，React 15.6.2 只负责把静态首屏接管成可交互的界面，不经过打包器。' },
        { type: 'p', text: '站点现在放在免费主机上，根目录 /htdocs；GitHub Pages 保留了另一份，域名是 github.xitide.top。' },
        { type: 'p', text: '浏览量由服务器记录：每次打开页面，前端把访问记录发到服务器上的统计接口，数据存在服务器本地。' }
      ]
    },
    {
      id: 'views-counter',
      title: '浏览量是怎么记的',
      date: '2026-12-16',
      excerpt: '同一访客 60 秒内只记一次，GitHub 那边也会把数据发回服务器。',
      blocks: [
        { type: 'p', text: '访问记录由服务器统一保存，不依赖浏览器本地存储。' },
        { type: 'p', text: '主页和文章页打开时，前端向 /api/track 发一条记录；同一个人对同一个页面 60 秒内只记一次。' },
        { type: 'p', text: 'GitHub Pages 上的页面也接入了同一套统计：记录会跨域发回主机域名，由服务器汇总。' },
        { type: 'p', text: '首页的浏览量图表按天聚合，画出累计浏览量的 K 线，和股票走势图一样。' }
      ]
    }
  ];

  /* 兼容旧的 body 字段：转成 blocks */
  for (var i = 0; i < POSTS.length; i++) {
    if (!POSTS[i].blocks && POSTS[i].body) {
      var bl = [];
      for (var j = 0; j < POSTS[i].body.length; j++) bl.push({ type: 'p', text: POSTS[i].body[j] });
      POSTS[i].blocks = bl;
    }
  }

  function get(id) {
    for (var i = 0; i < POSTS.length; i++) {
      if (POSTS[i].id === id) return POSTS[i];
    }
    return null;
  }

  window.BlogArticles = window.BlogArticles || {};
  window.BlogArticles.list = POSTS;
  window.BlogArticles.get = get;
})();
