/* 生成四个静态页面（index / settings / tools / articles）。
   页面自带：内联首屏关键样式（避免慢网纯文本）、双主题单文件样式包链接、
   静态回退内容（JS/WebGL 不可用时仍可读可导航）、React + 玻璃运行时脚本。
   改页面后运行：node scripts/build-pages.js
   改样式后先运行 node scripts/build-css.js，再把下面 CSS_V 递增。 */
var fs = require('fs');
var path = require('path');
var ROOT = path.join(__dirname, '..');
var CSS_V = '6';
var JS_V = '6';

var CRITICAL = `
*{margin:0;padding:0;box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{width:100%;height:100%;overflow:hidden;overscroll-behavior:none}
html,body{background:#fbf3f6}
body{position:fixed;inset:0;font-family:"Noto Serif SC","Songti SC","SimSun",Georgia,serif;color:#33262f;line-height:1.85;letter-spacing:.02em;touch-action:none;-webkit-text-size-adjust:100%}
a{color:inherit;text-decoration:none;outline:none}
img{max-width:100%}
.bg{position:fixed;inset:-2%;z-index:-2;pointer-events:none;background:radial-gradient(55rem 42rem at 88% -5%,rgba(196,132,158,.30),transparent 62%),radial-gradient(42rem 36rem at -12% 30%,rgba(122,131,104,.22),transparent 66%),radial-gradient(50rem 44rem at 75% 100%,rgba(226,207,229,.32),transparent 62%)}
.wrap{max-width:46rem;margin:0 auto;padding:0 1.6rem;height:100%;overflow:hidden}
#root,.app{height:100%}
.nav{position:fixed;top:0;left:0;right:0;z-index:10;display:flex;align-items:center;justify-content:space-between;padding:.95rem 1.4rem}
.nav .brand{font-weight:700;font-size:1.05rem;letter-spacing:.14em}
.brand-avatar{display:inline-flex;width:38px;height:38px}
.brand-avatar img{width:100%;height:100%;object-fit:cover;border-radius:9px}
.burger{width:42px;height:42px;border:none;background:transparent;color:inherit;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:6px;cursor:pointer;padding:0}
.burger span{display:block;width:22px;height:1.5px;background:currentColor}
.menu{position:fixed;top:0;left:0;right:0;z-index:9;padding:4.8rem 1.6rem 1.8rem;visibility:hidden}
.nav.open ~ .menu{visibility:visible}
.menu-body{margin-top:.5rem;border-radius:24px;overflow:hidden}
.menu-fb{display:flex;align-items:center;min-height:48px;padding:0 20px;border-radius:999px;font-size:1rem;background:rgba(250,250,250,.26);margin-bottom:16px}
.menu-fb:last-child{margin-bottom:0}
.navmask{position:fixed;inset:0;z-index:8;display:none}
.nav.open ~ .navmask{display:block}
.gslot{position:relative;display:block;overflow:hidden}
.arch-mod{margin-top:.35rem;height:64px;border-radius:16px;overflow:hidden;pointer-events:none;background:rgba(251,243,246,.35)}
.arch-mod .gslot{border-radius:inherit}
header{padding:7.6rem 0 2.9rem;display:flex;align-items:flex-start;gap:1.3rem}
.portrait{flex:0 0 auto;width:112px;height:112px}
.portrait img{display:block;width:100%;height:100%;object-fit:cover;border-radius:10px;transform:rotate(-2.5deg)}
.kicker{font-size:.78rem;letter-spacing:.45em;color:#a86a86;text-transform:uppercase;margin-bottom:1.3rem}
h1{font-size:clamp(2.3rem,8vw,3.4rem);font-weight:700;line-height:1.28;letter-spacing:.04em}
.intro{margin-top:1.5rem;max-width:28em;color:#7d6c76;font-size:1rem}
.arch{margin-top:1.25rem}
.arch-kicker{font-size:.72rem;letter-spacing:.42em;text-transform:uppercase;color:#7d4c62;margin-bottom:.5rem}
.arch-title{font-size:clamp(1.5rem,5.8vw,2rem);font-weight:700;letter-spacing:.04em;line-height:1.3;margin-bottom:1.1rem}
.arch-card{position:relative;padding:.8rem 1rem .85rem;background:rgba(251,243,246,.62);border:1px solid #e9d5dd;border-radius:4px;transform:rotate(-1.1deg)}
.arch-card+.arch-card{margin-top:-.55rem}
.arch-card:nth-child(2){transform:rotate(.8deg)}
.arch-card:nth-child(3){transform:rotate(-.35deg)}
.arch-card .arch-no{display:block;font-size:.68rem;letter-spacing:.2em;color:#a86a86;margin-bottom:.25rem}
.arch-card h3{font-size:1.05rem;font-weight:700;letter-spacing:.04em}
.credit{margin-top:.85rem}
.credit h2{font-size:.95rem;font-weight:700;letter-spacing:.08em;margin-bottom:.3rem}
.credit p{font-size:.86rem;line-height:1.7;color:#7d6c76}
.settings{padding-top:7.5rem}
.settings h1{font-size:clamp(1.9rem,7vw,2.6rem)}
.set-block{margin-top:2.2rem}
.set-block h2{margin-bottom:1rem}
.theme-glass{height:112px;border-radius:24px;overflow:hidden}
.theme-fb{display:flex;flex-direction:column;gap:16px;padding:8px 0}
.theme-fb .theme-opt{min-height:48px;width:100%;text-align:left;padding:0 20px;border-radius:999px;border:none;font:inherit;font-size:1rem;cursor:pointer;color:#33262f;background:rgba(168,106,134,.12)}
.theme-fb .theme-opt.active{background:#a86a86;color:#fff}
.back-glass{width:200px;max-width:100%;height:48px;margin-top:1.8rem;border-radius:999px;overflow:hidden}
.back-fb{display:inline-flex;align-items:center;justify-content:center;width:100%;height:100%;min-height:48px;margin-top:0;padding:0 20px;border-radius:999px;font-size:.95rem;color:#7d4c62;background:rgba(250,250,250,.26)}
.scroll-mod{margin-top:1.2rem;height:min(520px,calc(100vh - 250px));min-height:200px;border-radius:26px;overflow:hidden}
.page-list{list-style:none;padding:1.2rem .4rem}
.page-list li{padding:.9rem 0;border-bottom:1px solid #e9d5dd;font-size:1rem}
.page-list li:last-child{border-bottom:0}
@media (prefers-color-scheme: dark){
html,body{background:#1a1218;color:#f2e6ed}
.bg{background:radial-gradient(30rem 26rem at 12% 10%,rgba(150,84,112,.30),transparent 60%),radial-gradient(24rem 22rem at 92% 20%,rgba(120,98,138,.24),transparent 62%),radial-gradient(30rem 26rem at 72% 96%,rgba(96,106,76,.20),transparent 60%)}
.kicker{color:#d39ab6}.intro{color:#b7a1ad}.arch-kicker{color:#eab8ce}.arch-card{background:rgba(32,22,29,.62);border-color:#3b2c35}.arch-card .arch-no{color:#d39ab6}.credit p{color:#b7a1ad}
.menu-fb,.back-fb{background:rgba(40,32,44,.40)}
.theme-fb .theme-opt{color:#f2e6ed;background:rgba(211,154,182,.14)}
.theme-fb .theme-opt.active{background:#d39ab6;color:#1a1218}
.page-list li{border-color:#3b2c35}
}
@media (max-height: 880px){
.arch{margin-top:.9rem}.arch-title{margin-bottom:.7rem}.arch-card{padding-top:.6rem;padding-bottom:1.2rem}.arch-card h3{font-size:.98rem}.arch-card+.arch-card{margin-top:-.45rem}}
@media (max-height: 700px){
.arch{margin-top:.5rem}.arch-kicker{margin-bottom:.2rem}.arch-title{font-size:1.3rem;margin-bottom:.5rem}.arch-card{padding:.45rem .8rem .9rem}.arch-card h3{font-size:.9rem}.arch-card+.arch-card{margin-top:-.35rem}.arch-mod{height:64px;border-radius:14px}.credit{margin-top:.6rem}.credit p{font-size:.78rem;line-height:1.55}
}
@media (max-height: 640px){
header{padding-top:4.5rem;padding-bottom:.25rem;gap:.7rem}.portrait{width:64px;height:64px}.kicker{font-size:.64rem;letter-spacing:.3em;margin-bottom:.35rem}h1{font-size:1.7rem}.intro{font-size:.82rem;margin-top:.35rem}
.arch{margin-top:.35rem}.arch-title{font-size:1.15rem;margin-bottom:.35rem}.arch-card{padding:.35rem .7rem .7rem}.arch-card h3{font-size:.84rem}.arch-card .arch-no{margin-bottom:.1rem;font-size:.62rem}.arch-mod{height:64px;border-radius:12px;margin-top:.2rem}
}
`;

function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

function navBlock(page) {
  var brand = page === 'settings'
    ? '<span class="brand brand-avatar"><img src="avatar.jpg" alt="我的头像" width="38" height="38"></span>'
    : '<span class="brand">未命名</span>';
  return `  <div class="nav-wrap">
    <nav class="nav glass lq-surface" id="nav" role="navigation" aria-label="主导航">
      ${brand}
      <button class="burger lq-btn lq-btn--icon" id="burger" type="button" aria-label="菜单" aria-expanded="false"><span></span><span></span><span></span></button>
    </nav>
    <div class="menu glass lq-surface" id="menu">
      <div class="menu-body">
        <a class="menu-fb lq-btn" href="index.html" draggable="false">首页</a>
        <a class="menu-fb lq-btn" href="settings.html" draggable="false">设置</a>
        <a class="menu-fb lq-btn" href="tools.html" draggable="false">工具</a>
        <a class="menu-fb lq-btn" href="articles.html" draggable="false">文章</a>
      </div>
    </div>
    <div class="navmask" id="navmask"></div>
  </div>`;
}

function homeBody() {
  return `  <div class="wrap" id="top">
    <header>
      <figure class="portrait enter"><img src="avatar.jpg" alt="我的头像" width="112" height="112"></figure>
      <div class="hero-text">
        <p class="kicker enter">Personal Blog</p>
        <h1 class="enter">未命名</h1>
        <p class="intro enter">这里暂时还什么都没有，<em>名字和内容</em>都还在路上。</p>
      </div>
    </header>
    <section class="arch" aria-labelledby="arch-title">
      <p class="arch-kicker enter">Site Map</p>
      <h2 class="arch-title enter" id="arch-title">博客架构</h2>
      <div class="arch-deck">
        <article class="arch-card enter" role="button" tabindex="0" aria-label="页面，点击切换液态玻璃模块"><div class="arch-head"><span class="arch-no">01</span><h3>页面</h3></div><div class="arch-mod"></div></article>
        <article class="arch-card enter" role="button" tabindex="0" aria-label="主题，点击切换液态玻璃模块"><div class="arch-head"><span class="arch-no">02</span><h3>主题</h3></div><div class="arch-mod"></div></article>
        <article class="arch-card enter" role="button" tabindex="0" aria-label="组件，点击切换液态玻璃模块"><div class="arch-head"><span class="arch-no">03</span><h3>组件</h3></div><div class="arch-mod"></div></article>
      </div>
    </section>
    <div class="credit enter"><h2>制作信息</h2><p>React · Liquid Glass 组件库 · HTML/CSS/JavaScript</p></div>
  </div>`;
}

function settingsBody() {
  return `  <div class="wrap settings">
    <h1 class="enter">设置</h1>
    <div class="set-block">
      <h2 class="enter">主 题</h2>
      <div class="theme-glass">
        <div class="theme-fb">
          <button type="button" class="theme-opt active" data-theme-id="sakura">原生主题</button>
          <button type="button" class="theme-opt" data-theme-id="liquid-glass">液态玻璃</button>
        </div>
      </div>
    </div>
    <div class="back-glass"><a class="back back-fb lq-btn" href="index.html" draggable="false">← 返回首页</a></div>
  </div>`;
}

function listBody(title, empty) {
  return `  <div class="wrap settings">
    <h1 class="enter">${esc(title)}</h1>
    <div class="scroll-mod">
      <ul class="page-list"><li>${esc(empty)}</li></ul>
    </div>
  </div>`;
}

var PAGES = [
  { id: 'index', title: 'CY520-1314 · 博客', body: homeBody() },
  { id: 'settings', title: '设置 · CY520-1314 · 博客', body: settingsBody() },
  { id: 'tools', title: '工具 · CY520-1314 · 博客', body: listBody('工具', '暂无工具') },
  { id: 'articles', title: '文章 · CY520-1314 · 博客', body: listBody('文章', '暂无文章') }
];

var SCRIPTS = `
<script src="theme.js?v=${JS_V}"></script>
<script src="vendor/react/react.min.js"></script>
<script src="vendor/react-dom/react-dom.min.js"></script>
<script src="src/glass.js?v=${JS_V}"></script>
<script src="components/web/liquid-button.js?v=${JS_V}"></script>
<script src="src/app.js?v=${JS_V}"></script>
<script>
/* 锁定缩放：拦掉双指手势与双击放大（老浏览器兜底） */
(function () {
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); }, {passive:false});
  document.addEventListener('dblclick', function (e) { e.preventDefault(); }, {passive:false});
  document.addEventListener('touchmove', function (e) { if (e.touches.length > 1) e.preventDefault(); }, {passive:false});
})();
/* 回退交互：React 未挂载时，让静态导航与主题按钮仍可用 */
(function () {
  function hasClass(el, c) {
    return (' ' + (el.className || '') + ' ').indexOf(' ' + c + ' ') !== -1;
  }
  function findUp(t, id) {
    while (t && t !== document.body) { if (t.id === id) return t; t = t.parentNode; }
    return null;
  }
  function findClassUp(t, c) {
    while (t && t !== document.body) { if (hasClass(t, c)) return t; t = t.parentNode; }
    return null;
  }
  document.addEventListener('click', function (e) {
    if (document.documentElement.getAttribute('data-react') === '1') return;
    var burger = findUp(e.target, 'burger');
    if (burger) {
      var nav = document.getElementById('nav');
      if (!nav) return;
      var open = !hasClass(nav, 'open');
      if (open) nav.className += ' open'; else nav.className = nav.className.replace(/(^|\\s)open(?=\\s|$)/g, '');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      return;
    }
    if (e.target && e.target.id === 'navmask') {
      var nav2 = document.getElementById('nav');
      var b2 = document.getElementById('burger');
      if (nav2) nav2.className = nav2.className.replace(/(^|\\s)open(?=\\s|$)/g, '');
      if (b2) b2.setAttribute('aria-expanded', 'false');
      return;
    }
    var opt = findClassUp(e.target, 'theme-opt');
    if (opt && opt.getAttribute && opt.getAttribute('data-theme-id') && window.BlogTheme) {
      var t = opt.getAttribute('data-theme-id');
      window.BlogTheme.set(t);
      window.BlogTheme.apply(t);
      var all = document.querySelectorAll('.theme-opt[data-theme-id]');
      for (var i = 0; i < all.length; i++) {
        var isA = all[i].getAttribute('data-theme-id') === t;
        all[i].className = ('theme-opt ' + (isA ? 'active' : '')).trim();
      }
    }
  });
})();
</script>`;

PAGES.forEach(function (p) {
  var html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<title>${p.title}</title>
<style>${CRITICAL}@media (prefers-color-scheme: dark){.arch-mod{background:rgba(40,32,44,.35)}}
</style>
<link id="theme-sakura" rel="stylesheet" href="themes/sakura/bundle.css?v=${CSS_V}" media="all">
<link id="theme-liquid-glass" rel="stylesheet" href="themes/liquid-glass/bundle.css?v=${CSS_V}" media="not all">
<script>
/* 首屏主题：两套主题样式表都已加载（用 media 开关），切换只改 media → 不会重新下载 → 不会闪纯文本 */
(function () {
  try {
    var t = localStorage.getItem('blog-theme') || 'sakura';
    var a = document.getElementById('theme-sakura');
    var b = document.getElementById('theme-liquid-glass');
    if (a) a.media = (t === 'sakura') ? 'all' : 'not all';
    if (b) b.media = (t === 'liquid-glass') ? 'all' : 'not all';
    document.documentElement.setAttribute('data-theme', t);
  } catch (e) {}
})();
</script>
</head>
<body data-page="${p.id}">
<div class="bg" aria-hidden="true"></div>
<div id="root">
${navBlock(p.id)}
${p.body}
</div>
${SCRIPTS}
</body>
</html>
`;
  fs.writeFileSync(path.join(ROOT, p.id + '.html'), html);
  console.log(p.id + '.html', html.length, 'bytes');
});
