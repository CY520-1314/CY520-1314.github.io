/* 站点文章数据（静态兜底；服务器文章见 /api/posts.jpg）
   blocks: [{type:'p'|'h2'|'h3'|'quote'|'image'|'video'|'code', text/url/caption}]
   正文支持 [文字](链接) 语法（蓝色可点）；可穿插颜文字与图片。 */
(function () {
  'use strict';
  var POSTS = [
    {
      id: 'ai-aggregate',
      title: 'AI 聚合站：把各家模型收进一个入口',
      date: '2026-12-20',
      excerpt: '一个只属于自己的 AI 聚合站：多个供应商、多个模型、自己的密钥和用量统计。',
      blocks: [
        { type: 'p', text: '最近把 AI 聚合站搭好了，入口在 [AI 聚合站](http://admin.xitide.top/)。(๑•̀ㅂ•́)و✧ 简单说，它把各家供应商的 API 收进同一个入口，再签发一把自己的密钥来调用。' },
        { type: 'image', url: 'assets/images/agg-login.jpg', caption: '聚合站登录页 · 账号体系 + 图形验证码 + 邮箱验证' },
        { type: 'h2', text: '为什么做它' },
        { type: 'p', text: '平时写东西、查资料、跑点小工具，常常要在好几个平台之间来回切换：这个模型在这家便宜，那个模型在那家快，密钥还要记一堆。聚合站把这件事收拢了——一个后台、一把密钥、一份用量账单，省心 (´▽`ʃ♡ƪ)。' },
        { type: 'p', text: '而且它是**按用户隔离**的：每个账号只管自己的供应商、模型和密钥，数据存在数据库里，互不串门。管理员能看全局，但看不到别人的完整明文密钥，安全感拉满。' },
        { type: 'image', url: 'assets/images/agg-register.jpg', caption: '注册页 · 图形验证码 + 邮箱验证码 + 密码强度校验' },
        { type: 'h2', text: '它长什么样' },
        { type: 'p', text: '后台分成几块：总览、供应商、模型与路由、对外密钥、用量明细、用户管理、设置。每个用户都有自己的一份视图；管理员额外能看每个用户的详情：供应商、模型、密钥前缀、调用量和计费，全部一目了然。' },
        { type: 'h2', text: '三步用起来' },
        { type: 'p', text: '第一步，在「供应商」里填 Base URL、接口类型和 API Key，点一下拉取模型列表，勾选要用的模型导入；第二步，到「对外密钥」新建一把 sk-agw 开头的密钥；第三步，把 Base URL 指向聚合站的 /v1，就能像调普通 OpenAI 接口一样使用了 (•̀ᴗ•́)و。' },
        { type: 'quote', text: '一套密钥，一个入口，所有模型。' },
        { type: 'h2', text: '账号安全' },
        { type: 'p', text: '注册需要 QQ 号或邮箱、密码、图形验证码和邮箱验证码四道关。密码至少 8 位，要同时包含大写字母、小写字母、数字和符号——别嫌麻烦，这是保护自己的账号呀 (*/ω＼*)。' },
        { type: 'p', text: '另外，密钥创建后只显示一次完整值，之后数据库里只存哈希；供应商的 API Key 用 AES-256-GCM 加密保存，列表里只露末四位。这些细节都做在了后台里。' },
        { type: 'p', text: '想试试的话，直接去 [AI 聚合站](http://admin.xitide.top/) 看看。有不懂的，回头再写一篇细讲 (｡･ω･｡)ﾉ♡' }
      ]
    },
    {
      id: 'build-blog',
      title: '这个博客是怎么搭起来的',
      date: '2026-12-16',
      excerpt: '从静态页面、React 15 到免费主机，一共改了几版。',
      blocks: [
        { type: 'p', text: '最初这里只有一张首页。后来页面拆成四个：首页、文章、工具、设置，导航共用一套 (๑•̀ㅂ•́)و✧' },
        { type: 'image', url: 'assets/images/blog-home.jpg', caption: '首页 · 纸墨风与粉发色系' },
        { type: 'h2', text: '前端是怎么写的' },
        { type: 'p', text: '前端用 HTML、CSS、JavaScript 写，React 15.6.2 只负责把静态首屏接管成可交互的界面，不经过打包器。主题分原生和液态玻璃两套，颜色和控件都收在主题文件夹里，切换的时候直接去对应目录取。' },
        { type: 'h2', text: '托管与统计' },
        { type: 'p', text: '站点现在放在免费主机上，根目录 /htdocs；GitHub Pages 保留了另一份，域名是 github.xitide.top。浏览量由服务器记录：每次打开页面，前端把访问记录发到服务器上的统计接口，数据存在服务器本地。' },
        { type: 'image', url: 'assets/images/blog-arch.jpg', caption: '首页的博客架构堆叠卡片' },
        { type: 'p', text: '文章系统也升级了：正文按块渲染，支持段落、小标题、引用、代码、图片和视频；点图片会从缩略图的位置放大到全屏，再点一下缩回原来的位置，像变魔术一样 (✧ω✧)。' },
        { type: 'quote', text: '慢慢搭，慢慢写，这里会越来越像自己。' }
      ]
    },
    {
      id: 'views-counter',
      title: '浏览量是怎么记的',
      date: '2026-12-16',
      excerpt: '同一访客 60 秒内只记一次，GitHub 那边也会把数据发回服务器。',
      blocks: [
        { type: 'p', text: '访问记录由服务器统一保存，不依赖浏览器本地存储 (・ω・)ノ' },
        { type: 'image', url: 'assets/images/blog-views.jpg', caption: '首页的站点浏览量 K 线与每日表格' },
        { type: 'p', text: '主页和文章页打开时，前端向 /api/track 发一条记录；同一个人对同一个页面 60 秒内只记一次。GitHub Pages 上的页面也接入了同一套统计：记录会跨域发回主机域名，由服务器汇总。' },
        { type: 'p', text: '首页的浏览量图表按天聚合，画出累计浏览量的 K 线，和股票走势图一样；工具页的「查股票」也是同一套 K 线画法，只是数据源换成了公开行情接口。' },
        { type: 'image', url: 'assets/images/blog-stock.jpg', caption: '工具页 · 指数快览与个股 K 线' },
        { type: 'quote', text: '数据放在自己手里，心里才踏实。' }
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
