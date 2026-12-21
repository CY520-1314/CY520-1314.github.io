/* 生成四个静态页面（index / settings / tools / articles）。
   页面自带：内联首屏关键样式（避免慢网纯文本）、双主题单文件样式包链接、
   静态回退内容（JS/WebGL 不可用时仍可读可导航）、React + 玻璃运行时脚本。
   改页面后运行：node scripts/build-pages.js
   改样式后先运行 node scripts/build-css.js，再把下面 CSS_V 递增。 */
var fs = require('fs');
var path = require('path');
var ROOT = path.join(__dirname, '..');
var CSS_V = '26';
var JS_V = '30';

var CRITICAL = `
*{margin:0;padding:0;box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{width:100%;height:100%;overflow:hidden;overscroll-behavior:none}
html,body{background:#fbf3f6}
html{font-size:calc(16px * var(--set-font,1))}
body{position:fixed;top:0;left:0;font-family:"JiuLiumei Serif","Noto Serif SC","Songti SC","SimSun",Georgia,serif;font-weight:400;font-synthesis:none;color:#33262f;line-height:var(--set-lh,1.85);letter-spacing:var(--set-ls,.02em);touch-action:pan-y;-webkit-text-size-adjust:100%;zoom:var(--set-scale,1)}
a{color:inherit;text-decoration:none;outline:none}
img{max-width:100%}
#root,.app{height:100%}
.react-body{height:100%}
.react-body>.wrap{height:100%}
html body .wrap{line-height:var(--set-lh,1.85);letter-spacing:var(--set-ls,.02em)}
html body .wrap p,html body .wrap li,html body .wrap article,html body .wrap .article-body p,html body .wrap .arch-card p,html body .wrap .intro,html body .wrap .page-desc,html body .wrap .article-excerpt{line-height:var(--set-lh,1.85);letter-spacing:var(--set-ls,.02em)}
.bg{position:fixed;inset:-2%;z-index:-2;pointer-events:none;background:radial-gradient(55rem 42rem at 88% -5%,rgba(196,132,158,.42),transparent 62%),radial-gradient(42rem 36rem at -12% 30%,rgba(122,131,104,.32),transparent 66%),radial-gradient(50rem 44rem at 75% 100%,rgba(226,207,229,.45),transparent 62%)}
html[data-theme="sakura"] .wrap{max-width:var(--set-width,46rem);margin:0 auto;padding:0 1.6rem 1.4rem;height:100%;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
html[data-theme="sakura"] .nav{position:fixed;top:0;left:0;right:0;z-index:10;display:flex;align-items:center;justify-content:space-between;padding:.95rem 1.4rem}
html[data-theme="sakura"] .nav .brand{font-weight:700;font-size:1.05rem;letter-spacing:.14em}
html[data-theme="sakura"] .brand-avatar{display:inline-flex;width:34px;height:34px}
html[data-theme="sakura"] .brand-avatar img{display:block;width:100%;height:100%;object-fit:cover;border-radius:6px;transform:rotate(-2.5deg)}
html[data-theme="sakura"] .burger{width:42px;height:42px;border:none;background:transparent;color:inherit;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:6px;cursor:pointer;padding:0}
html[data-theme="sakura"] .burger span{display:block;width:22px;height:1.5px;background:var(--ink,#33262f)}
html[data-theme="sakura"] .menu{position:fixed;top:0;left:0;right:0;z-index:9;padding:4.8rem 1.6rem 1.8rem;clip-path:inset(0 0 100% 0);visibility:hidden;pointer-events:none;transition:clip-path .55s cubic-bezier(.22,1,.36,1),visibility 0s linear .55s}
html[data-theme="sakura"] .nav.open ~ .menu{clip-path:inset(0 0 0% 0);visibility:visible;pointer-events:auto;transition:clip-path .55s cubic-bezier(.22,1,.36,1),visibility 0s}
html[data-theme="sakura"] .menu a{display:flex;align-items:baseline;gap:.9rem;padding:.85rem 0;font-size:1.18rem;font-weight:600;opacity:0}
html[data-theme="sakura"] .nav.open ~ .menu a{opacity:1}
html[data-theme="sakura"] .navmask{position:fixed;inset:0;z-index:8;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .4s cubic-bezier(.22,1,.36,1),visibility 0s linear .4s}
html[data-theme="sakura"] .nav.open ~ .navmask{opacity:1;visibility:visible;pointer-events:auto;transition:opacity .4s cubic-bezier(.22,1,.36,1),visibility 0s}
html[data-theme="sakura"] header{padding:8.5rem 0 3.5rem;display:flex;align-items:flex-start;gap:1.3rem}
html[data-theme="sakura"] .portrait{flex:0 0 auto;width:112px;height:112px}
html[data-theme="sakura"] .portrait img{display:block;width:100%;height:100%;object-fit:cover;border-radius:10px;transform:rotate(-2.5deg)}
html[data-theme="sakura"] .kicker{font-size:.78rem;letter-spacing:.45em;color:#a86a86;text-transform:uppercase;margin-bottom:1.3rem}
html[data-theme="sakura"] h1{font-size:clamp(2.3rem,8vw,3.4rem);font-weight:700;line-height:1.28;letter-spacing:.04em}
html[data-theme="sakura"] .intro{margin-top:1.5rem;max-width:28em;color:#7d6c76;font-size:1rem}
html[data-theme="sakura"] .arch{margin-top:1.6rem}
html[data-theme="sakura"] .arch-kicker{font-size:.72rem;letter-spacing:.42em;text-transform:uppercase;color:#7d4c62;margin-bottom:.5rem}
html[data-theme="sakura"] .arch-title{font-size:clamp(1.5rem,5.8vw,2rem);font-weight:700;letter-spacing:.04em;line-height:1.3;margin-bottom:1.1rem}
html[data-theme="sakura"] .arch-card{position:relative;padding:.9rem 1rem 1.75rem;background:rgba(251,243,246,calc(.38 * var(--set-opacity,1)));-webkit-backdrop-filter:blur(calc(2px + 38px * var(--set-blur,1))) saturate(1.6) contrast(var(--set-contrast,1)) brightness(calc(1.06 * var(--set-bright,1)));backdrop-filter:blur(calc(2px + 38px * var(--set-blur,1))) saturate(1.6) contrast(var(--set-contrast,1)) brightness(calc(1.06 * var(--set-bright,1)));border:1px solid var(--rule,#e9d5dd);border-radius:4px}
html[data-theme="sakura"] .arch-card .arch-no{display:block;font-size:.68rem;letter-spacing:.2em;color:#a86a86;margin-bottom:.25rem}
html[data-theme="sakura"] .arch-card h3{font-size:1.05rem;font-weight:700;letter-spacing:.04em;margin-bottom:.2rem}
html[data-theme="sakura"] .arch-card p{font-size:.86rem;line-height:1.7;color:#7d6c76}
html[data-theme="sakura"] .settings{padding-top:7.5rem}
html[data-theme="sakura"] .settings h1{font-size:clamp(1.9rem,7vw,2.6rem)}
html[data-theme="sakura"] .set-block{margin-top:2.2rem}
html[data-theme="sakura"] .set-block h2{margin-bottom:1rem}
html[data-theme="sakura"] .theme-opt{display:flex;align-items:baseline;gap:1rem;width:100%;text-align:left;font:inherit;color:#33262f;cursor:pointer;background:none;border:none;border-bottom:1px solid #e9d5dd;padding:1rem 0}
html[data-theme="sakura"] .theme-opt .tname{font-size:1.1rem;font-weight:600}
html[data-theme="sakura"] .theme-opt .tsub{font-size:.85rem;color:#7d6c76;flex:1}
html[data-theme="sakura"] .theme-opt .tick{font-size:.8rem;color:#7d4c62;opacity:0}
html[data-theme="sakura"] .theme-opt.active .tick{opacity:1}
html[data-theme="sakura"] .page-desc{margin-top:1.2rem;max-width:28em;color:#7d6c76;font-size:.95rem}
html[data-theme="sakura"] .back{display:inline-block;margin-top:2.4rem;font-size:.95rem;color:#7d4c62}
html[data-theme="liquid-glass"] body{touch-action:pan-y}
html[data-theme="liquid-glass"] .wrap{max-width:var(--set-width,46rem);margin:0 auto;padding:0 1.4rem 1.4rem;height:100%;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
html[data-theme="liquid-glass"] .glass{background:rgba(250,250,250,calc(.26 * var(--set-opacity,1)));-webkit-backdrop-filter:blur(calc(2px + 12px * var(--set-blur,1))) saturate(1.9) contrast(var(--set-contrast,1)) brightness(calc(1.12 * var(--set-bright,1)));backdrop-filter:blur(calc(2px + 12px * var(--set-blur,1))) saturate(1.9) contrast(var(--set-contrast,1)) brightness(calc(1.12 * var(--set-bright,1)));box-shadow:0 4px 24px rgba(0,0,0,.10),inset 0 0 .5px .5px rgba(255,255,255,.90);border:none;outline:none}
html[data-theme="liquid-glass"] .nav{position:fixed;top:.7rem;left:50%;transform:translateX(-50%);z-index:10;display:flex;align-items:center;justify-content:space-between;width:calc(100% - 1.6rem);max-width:var(--set-width,46rem);height:64px;box-sizing:border-box;padding:4px 8px 4px 20px;border-radius:999px}
html[data-theme="liquid-glass"] .nav .brand{font-weight:700;font-size:1.02rem;letter-spacing:.12em}
html[data-theme="liquid-glass"] .brand-avatar{display:inline-flex;width:38px;height:38px}
html[data-theme="liquid-glass"] .brand-avatar img{display:block;width:100%;height:100%;object-fit:cover;border-radius:9px;transform:rotate(-2.5deg)}
html[data-theme="liquid-glass"] .burger{width:45px;height:45px;min-height:45px;border:none;background:transparent;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:6px;cursor:pointer;padding:0;border-radius:50%}
html[data-theme="liquid-glass"] .burger span{display:block;width:20px;height:1.6px;background:#000;border-radius:2px}
html[data-theme="liquid-glass"] .menu{position:fixed;top:.7rem;left:50%;transform:translateX(-50%);z-index:9;width:calc(100% - 1.6rem);max-width:var(--set-width,46rem);box-sizing:border-box;padding:56px 1.2rem 1.2rem;border-radius:32px;clip-path:inset(0 0 100% 0 round 32px);visibility:hidden;pointer-events:none;transition:clip-path .55s cubic-bezier(.22,1,.36,1),visibility 0s linear .55s;display:flex;flex-direction:column;gap:1rem}
html[data-theme="liquid-glass"] .nav.open ~ .menu{clip-path:inset(0 0 0% 0 round 32px);visibility:visible;pointer-events:auto;transition:clip-path .55s cubic-bezier(.22,1,.36,1),visibility 0s}
html[data-theme="liquid-glass"] .menu a{display:flex;align-items:center;padding:.85rem 1rem;font-size:1.1rem;font-weight:600;opacity:0}
html[data-theme="liquid-glass"] .nav.open ~ .menu a{opacity:1}
html[data-theme="liquid-glass"] .navmask{position:fixed;inset:0;z-index:8;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .4s cubic-bezier(.22,1,.36,1),visibility 0s linear .4s}
html[data-theme="liquid-glass"] .nav.open ~ .navmask{opacity:1;visibility:visible;pointer-events:auto;transition:opacity .4s cubic-bezier(.22,1,.36,1),visibility 0s}
html[data-theme="liquid-glass"] .gslot{position:relative;display:block;overflow:hidden}
html[data-theme="liquid-glass"] header{padding:6.8rem 0 1.8rem;display:flex;align-items:flex-start;gap:1.2rem}
html[data-theme="liquid-glass"] .portrait{margin:0;flex:0 0 auto;width:112px;height:112px;padding:6px;border-radius:30px;background:rgba(250,250,250,calc(.26 * var(--set-opacity,1)));-webkit-backdrop-filter:blur(calc(14px * var(--set-blur,1))) saturate(1.9) brightness(calc(1.12 * var(--set-bright,1)));backdrop-filter:blur(calc(14px * var(--set-blur,1))) saturate(1.9) brightness(calc(1.12 * var(--set-bright,1)));box-shadow:0 4px 24px rgba(0,0,0,.10),inset 0 0 .5px .5px rgba(255,255,255,.90)}
html[data-theme="liquid-glass"] .portrait img{display:block;width:100%;height:100%;object-fit:cover;border-radius:24px}
html[data-theme="liquid-glass"] .kicker{font-size:.74rem;letter-spacing:.4em;color:#7d4c62;text-transform:uppercase;margin-bottom:1rem}
html[data-theme="liquid-glass"] h1{font-size:clamp(2.2rem,8vw,3.2rem);font-weight:800;line-height:1.25;letter-spacing:.03em}
html[data-theme="liquid-glass"] .intro{margin-top:1.3rem;max-width:28em;color:#5c5c60;font-size:.97rem}
html[data-theme="liquid-glass"] .arch{margin-top:1.2rem}
html[data-theme="liquid-glass"] .arch-kicker{font-size:.72rem;letter-spacing:.42em;text-transform:uppercase;color:#7d4c62;margin-bottom:.5rem}
html[data-theme="liquid-glass"] .arch-title{font-size:clamp(1.5rem,5.8vw,2rem);font-weight:800;letter-spacing:.04em;line-height:1.3;margin-bottom:1.1rem}
html[data-theme="liquid-glass"] .arch-card{position:relative;padding:.8rem 1rem .85rem;background:rgba(250,250,250,calc(.26 * var(--set-opacity,1)));-webkit-backdrop-filter:blur(calc(14px * var(--set-blur,1))) saturate(1.9) contrast(var(--set-contrast,1)) brightness(calc(1.12 * var(--set-bright,1)));backdrop-filter:blur(calc(14px * var(--set-blur,1))) saturate(1.9) contrast(var(--set-contrast,1)) brightness(calc(1.12 * var(--set-bright,1)));border-radius:22px;box-shadow:0 4px 24px rgba(0,0,0,.10),inset 0 0 .5px .5px rgba(255,255,255,.90)}
html[data-theme="liquid-glass"] .arch-card .arch-no{display:block;font-size:.68rem;letter-spacing:.2em;color:#7d4c62;margin-bottom:.25rem}
html[data-theme="liquid-glass"] .arch-card h3{font-size:1.05rem;font-weight:800;letter-spacing:.04em;margin-bottom:.2rem}
html[data-theme="liquid-glass"] .arch-card p{font-size:.86rem;line-height:1.7;color:#5c5c60}
html[data-theme="liquid-glass"] .arch-head{display:flex;align-items:baseline;gap:.7rem}
html[data-theme="liquid-glass"] .glass-tag{display:inline-block;flex:0 0 auto;padding:.1rem .55rem;border-radius:999px;font-size:.66rem;font-weight:700;letter-spacing:.08em;line-height:1.6;color:#7d4c62;background:rgba(255,255,255,.42);box-shadow:inset 0 0 0 1px rgba(255,255,255,.90)}
.arch-deck[data-for="liquid"]{display:none}
.arch-dots[data-for="liquid"]{display:none}
.arch-hint[data-for="liquid"]{display:none}
html[data-theme="liquid-glass"] .arch-deck[data-for="sakura"]{display:none}
html[data-theme="liquid-glass"] .arch-dots[data-for="sakura"]{display:none}
html[data-theme="liquid-glass"] .arch-hint[data-for="sakura"]{display:none}
html[data-theme="liquid-glass"] .arch-deck[data-for="liquid"]{display:block}
html[data-theme="liquid-glass"] .arch-dots[data-for="liquid"]{display:flex}
html[data-theme="liquid-glass"] .arch-hint[data-for="liquid"]{display:block}
.arch-deck:not(.is-ready) .arch-card:not(:first-child){display:none}
.arch-dots{display:flex;justify-content:center;align-items:center;gap:.35rem;margin-top:.85rem}
.arch-dot{width:24px;height:24px;padding:0;border:none;background:none;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
.arch-dot::after{content:"";display:block;width:7px;height:7px;border-radius:50%;background:var(--rule,#e9d5dd);transition:transform .3s var(--ease),background .3s var(--ease)}
.arch-dot[aria-current="true"]::after{background:var(--accent-deep,#7d4c62);transform:scale(1.3)}
.arch-hint{margin-top:.35rem;text-align:center;font-size:.7rem;letter-spacing:.16em;color:var(--ink-soft,#7d6c76);opacity:.8}
html[data-theme="liquid-glass"] .credit{margin-top:.85rem}
html[data-theme="liquid-glass"] .credit h2{font-size:.95rem;font-weight:700;letter-spacing:.08em;margin-bottom:.3rem}
html[data-theme="liquid-glass"] .credit p{font-size:.86rem;line-height:1.7;color:#5c5c60}
html[data-theme="liquid-glass"] .settings{padding-top:7.2rem}
html[data-theme="liquid-glass"] .settings h1{font-size:clamp(1.8rem,6.8vw,2.4rem)}
html[data-theme="liquid-glass"] .set-block{margin-top:1.8rem}
html[data-theme="liquid-glass"] .set-block h2{font-size:.8rem;letter-spacing:.3em;color:#5c5c60;font-weight:500;margin-bottom:.9rem}
html[data-theme="liquid-glass"] .theme-glass{height:112px;border-radius:24px;overflow:hidden}
html[data-theme="liquid-glass"] .theme-glass .gslot{border-radius:inherit}
html[data-theme="liquid-glass"] .theme-fb{display:flex;flex-direction:column;gap:16px;padding:0;height:100%;justify-content:center}
html[data-theme="liquid-glass"] .theme-fb .theme-opt{display:flex;align-items:center;justify-content:center;min-height:48px;height:48px;width:100%;margin:0;text-align:center;padding:0 20px;border-radius:999px;border:none;font:inherit;font-size:1rem;cursor:pointer;color:#33262f;background:rgba(168,106,134,.12)}
html[data-theme="liquid-glass"] .theme-fb .theme-opt.active{background:#a86a86;color:#fff}
html[data-theme="liquid-glass"] .theme-opt .tsub{display:none}
html[data-theme="liquid-glass"] .theme-opt .tick{opacity:0}
html[data-theme="liquid-glass"] .theme-opt.active .tick{opacity:1}
html[data-theme="liquid-glass"] .back-glass{width:200px;max-width:100%;height:48px;margin-top:1.8rem;border-radius:999px;overflow:hidden}
html[data-theme="liquid-glass"] .back-glass .gslot{border-radius:inherit}
html[data-theme="liquid-glass"] .back.back-fb{display:inline-flex;align-items:center;justify-content:center;width:100%;height:100%;min-height:48px;margin-top:0;padding:0 20px;border-radius:999px;font-size:.95rem;color:#7d4c62;background:rgba(250,250,250,calc(.26 * var(--set-opacity,1)))}
html[data-theme="liquid-glass"] .scroll-mod{margin-top:1.2rem;height:min(520px,calc(100vh - 250px));min-height:200px;border-radius:26px;overflow:hidden}
html[data-theme="liquid-glass"] .scroll-mod .gslot{border-radius:inherit}
html[data-theme="liquid-glass"] .page-desc{margin-top:1.2rem;max-width:28em;color:#5c5c60;font-size:.95rem}
html[data-theme="liquid-glass"] .theme-opt{margin:0;color:#33262f;background:rgba(168,106,134,.12)}
html[data-theme="liquid-glass"] .theme-opt.active{background:#a86a86;color:#fff}
html[data-theme="liquid-glass"] .page-list{list-style:none;padding:1.2rem .4rem}
html[data-theme="liquid-glass"] .page-list li{padding:.9rem 0;border-bottom:1px solid #e9d5dd;font-size:1rem}
html[data-theme="liquid-glass"] .page-list li:last-child{border-bottom:0}
@media (prefers-color-scheme: dark){
html,body{background:#1a1218}
body{color:#f2e6ed}
.bg{background:radial-gradient(30rem 26rem at 12% 10%,rgba(150,84,112,.42),transparent 60%),radial-gradient(24rem 22rem at 92% 20%,rgba(120,98,138,.35),transparent 62%),radial-gradient(30rem 26rem at 72% 96%,rgba(96,106,76,.30),transparent 60%)}
html[data-theme="sakura"] .kicker{color:#d39ab6}html[data-theme="sakura"] .intro{color:#b7a1ad}html[data-theme="sakura"] .arch-kicker{color:#eab8ce}html[data-theme="sakura"] .arch-card{background:rgba(32,22,29,calc(.50 * var(--set-opacity,1)));border-color:#3b2c35}html[data-theme="sakura"] .arch-card .arch-no{color:#d39ab6}html[data-theme="sakura"] .arch-card p{color:#b7a1ad}html[data-theme="sakura"] .theme-opt{color:#f2e6ed}html[data-theme="sakura"] .theme-opt .tsub{color:#b7a1ad}html[data-theme="sakura"] .page-desc{color:#b7a1ad}
html[data-theme="liquid-glass"] .burger span{background:#f0e9ef}
html[data-theme="liquid-glass"] .theme-opt{color:#f0e9ef;background:rgba(255,255,255,.14)}html[data-theme="liquid-glass"] .theme-opt.active{background:#d39ab6;color:#1a1218}html[data-theme="liquid-glass"] .kicker{color:#eab8ce}html[data-theme="liquid-glass"] .intro{color:#b9acb6}html[data-theme="liquid-glass"] .arch-kicker{color:#eab8ce}html[data-theme="liquid-glass"] .arch-card p{color:#b9acb6}html[data-theme="liquid-glass"] .glass-tag{color:#eab8ce;background:rgba(255,255,255,.14)}html[data-theme="liquid-glass"] .credit p{color:#b9acb6}html[data-theme="liquid-glass"] .set-block h2{color:#b9acb6}html[data-theme="liquid-glass"] .page-desc{color:#b9acb6}
}
@media (max-height: 880px){
html[data-theme="sakura"] .arch{margin-top:.9rem}html[data-theme="sakura"] .arch-title{margin-bottom:.7rem}html[data-theme="sakura"] .arch-card{padding-top:.6rem;padding-bottom:1.2rem}html[data-theme="sakura"] .arch-card h3{font-size:.98rem}
html[data-theme="liquid-glass"] .arch{margin-top:.9rem}html[data-theme="liquid-glass"] .arch-title{margin-bottom:.7rem}html[data-theme="liquid-glass"] .arch-card{padding-top:.55rem;padding-bottom:.65rem}html[data-theme="liquid-glass"] .arch-card h3{font-size:.98rem}html[data-theme="liquid-glass"] .arch-card p{font-size:.8rem;line-height:1.55}
}
@media (max-height: 700px){
html[data-theme="sakura"] .arch{margin-top:.5rem}html[data-theme="sakura"] .arch-title{margin-bottom:.5rem}html[data-theme="sakura"] .arch-card{padding:.45rem .8rem .9rem}html[data-theme="sakura"] .arch-card h3{font-size:.9rem}
html[data-theme="liquid-glass"] .arch{margin-top:.5rem}html[data-theme="liquid-glass"] .arch-kicker{margin-bottom:.2rem}html[data-theme="liquid-glass"] .arch-title{font-size:1.3rem;margin-bottom:.5rem}html[data-theme="liquid-glass"] .arch-card{padding:.45rem .8rem .6rem}html[data-theme="liquid-glass"] .arch-card h3{font-size:.9rem}html[data-theme="liquid-glass"] .arch-card p{font-size:.74rem;line-height:1.45}html[data-theme="liquid-glass"] .glass-tag{font-size:.6rem;padding:.05rem .45rem}html[data-theme="liquid-glass"] .credit{margin-top:.6rem}html[data-theme="liquid-glass"] .credit p{font-size:.78rem;line-height:1.55}
}
@media (max-height: 640px){
html[data-theme="sakura"] header{padding-top:4.9rem;padding-bottom:.4rem;gap:.8rem}html[data-theme="sakura"] .portrait{width:64px;height:64px}html[data-theme="sakura"] .kicker{font-size:.64rem;letter-spacing:.3em;margin-bottom:.35rem}html[data-theme="sakura"] h1{font-size:1.7rem}html[data-theme="sakura"] .intro{font-size:.82rem;margin-top:.35rem}
html[data-theme="sakura"] .arch{margin-top:.35rem}html[data-theme="sakura"] .arch-title{font-size:1.15rem;margin-bottom:.35rem}html[data-theme="sakura"] .arch-card{padding:.35rem .7rem .7rem}html[data-theme="sakura"] .arch-card h3{font-size:.84rem}html[data-theme="sakura"] .arch-card p{font-size:.68rem;line-height:1.4}html[data-theme="sakura"] .arch-card .arch-no{margin-bottom:.1rem;font-size:.62rem}
html[data-theme="liquid-glass"] header{padding-top:4.9rem;padding-bottom:.4rem;gap:.8rem}html[data-theme="liquid-glass"] .portrait{width:64px;height:64px}html[data-theme="liquid-glass"] .kicker{font-size:.64rem;letter-spacing:.3em;margin-bottom:.35rem}html[data-theme="liquid-glass"] h1{font-size:1.7rem}html[data-theme="liquid-glass"] .intro{font-size:.82rem;margin-top:.35rem}
html[data-theme="liquid-glass"] .arch{margin-top:.3rem}html[data-theme="liquid-glass"] .arch-kicker{font-size:.6rem}html[data-theme="liquid-glass"] .arch-title{font-size:1.1rem;margin-bottom:.3rem}html[data-theme="liquid-glass"] .arch-card{padding:.3rem .65rem .4rem}html[data-theme="liquid-glass"] .arch-card h3{font-size:.82rem;margin-bottom:0}html[data-theme="liquid-glass"] .arch-card .arch-no{margin-bottom:0;font-size:.6rem}html[data-theme="liquid-glass"] .arch-card p{font-size:.68rem;line-height:1.4}html[data-theme="liquid-glass"] .glass-tag{font-size:.56rem;padding:0 .4rem}
}
.radius-ctl{gap:.5rem;align-items:center}
.radius-label{font-size:.78rem;color:var(--ink-soft);letter-spacing:.04em}
.radius-toggle{position:relative;width:52px;height:28px;flex:0 0 auto;padding:0;border-radius:999px;border:1px solid var(--rule,#e9d5dd);background:var(--glass,rgba(251,243,246,.52));cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:none;display:inline-block;transition:background .3s var(--ease),border-color .3s var(--ease)}
.radius-toggle:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.radius-thumb{position:absolute;top:2px;left:2px;width:22px;height:22px;border-radius:50%;background:var(--accent,#a86a86);box-shadow:0 2px 6px rgba(0,0,0,.18);transition:left .32s var(--ease),border-radius .32s var(--ease)}
.radius-toggle.is-sharp .radius-thumb{left:calc(100% - 24px);border-radius:3px}
.radius-toggle.is-sharp{border-color:var(--accent,#a86a86);background:rgba(168,106,134,.16)}
html[data-radius="sharp"] .arch-card,html[data-radius="sharp"] .portrait img,html[data-radius="sharp"] .brand-avatar img,html[data-radius="sharp"] .views-chart,html[data-radius="sharp"] .tool-quote,html[data-radius="sharp"] .tool-kline,html[data-radius="sharp"] .article-img,html[data-radius="sharp"] .article-video video,html[data-radius="sharp"] .article-body pre,html[data-radius="sharp"] .back,html[data-radius="sharp"] .index-item,html[data-radius="sharp"] .set-reset,html[data-radius="sharp"] .klt-btn,html[data-radius="sharp"] .tool-dir,html[data-radius="sharp"] .tool-search input{border-radius:0!important}
/* 首屏加载遮罩：红蓝 K 线柱一上一下，四周毛玻璃模糊；资源就绪后淡出，不刷新 */
.loader{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:transparent;-webkit-backdrop-filter:blur(22px) saturate(1.35);backdrop-filter:blur(22px) saturate(1.35);opacity:1;visibility:visible;transition:opacity .45s ease,visibility 0s linear .45s}
.loader.is-done{opacity:0;visibility:hidden;pointer-events:none}
.loader-panel{display:flex;flex-direction:column;align-items:center;gap:1rem}
.loader-bars{position:relative;width:58px;height:64px}
.loader-bars i{position:absolute;top:0;display:block;width:20px;height:34px;border-radius:5px}
.loader-bars i::before{content:"";position:absolute;left:50%;top:-8px;bottom:-8px;width:2px;border-radius:1px;transform:translateX(-50%);background:currentColor}
.loader-bars .lb-red{left:3px;color:#e2556f;background:#e2556f;animation:lb-down 1.05s cubic-bezier(.45,0,.2,1) infinite alternate}
.loader-bars .lb-blue{right:3px;color:#3f7fd6;background:#3f7fd6;animation:lb-up 1.05s cubic-bezier(.45,0,.2,1) infinite alternate}
@keyframes lb-up{0%{transform:translateY(28px)}100%{transform:translateY(0)}}
@keyframes lb-down{0%{transform:translateY(0)}100%{transform:translateY(28px)}}
.loader-text{font-size:.78rem;letter-spacing:.22em;text-indent:.22em;color:#7d4c62;line-height:1.4}
@media (prefers-reduced-motion: reduce){.loader-bars i{animation:none}.loader-bars .lb-red{transform:translateY(0)}.loader-bars .lb-blue{transform:translateY(28px)}}
`;

function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

function navBlock(page) {
  var brand = page === 'settings'
    ? '<span class="brand brand-avatar"><img src="avatar.jpg" alt="我的头像" width="38" height="38"></span>'
    : '<span class="brand">久留美</span>';
  return `  <div class="nav-wrap">
    <nav class="nav glass lq-surface" id="nav" role="navigation" aria-label="主导航">
      ${brand}
      <button class="burger" id="burger" type="button" aria-label="菜单" aria-expanded="false"><span></span><span></span><span></span></button>
    </nav>
    <div class="menu glass" id="menu">
      <a href="index.html" draggable="false">首页</a>
      <a href="settings.html" draggable="false">设置</a>
      <a href="tools.html" draggable="false">工具</a>
      <a href="articles.html" draggable="false">文章</a>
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
        <h1 class="enter">久留美</h1>
        <p class="intro enter">这里是久留美，我的个人博客。<em>读过的、写下的、做过的</em>，都会慢慢存进来。</p>
      </div>
    </header>
    <section class="arch" aria-labelledby="arch-title">
      <p class="arch-kicker enter">Site Map</p>
      <h2 class="arch-title enter" id="arch-title">博客架构</h2>
      <div class="arch-deck enter" data-for="sakura" tabindex="0" role="group" aria-label="博客架构">
        <article class="arch-card" aria-hidden="false"><span class="arch-no">02</span><h3>后端与托管</h3><p>新主机服务器托管站点：PHP 8.4、SQLite 记录访问量、/api 提供统计与行情代理；GitHub Pages 同步保留，域名 github.xitide.top。</p></article>
        <article class="arch-card" aria-hidden="true"><span class="arch-no">01</span><h3>前端与渲染</h3><p>由 HTML、CSS、JavaScript 写成，React 15.6.2 用 ES5 渲染界面；静态 HTML 先给出首屏，再由 React 接管交互，不经过框架构建。</p></article>
        <article class="arch-card" aria-hidden="true"><span class="arch-no">03</span><h3>主题与构建</h3><p>theme.js 负责主题样式开关；Node 脚本打包 CSS、生成页面与首屏关键样式；设置页可调模糊、亮度、宽度与缩放。</p></article>
      </div>
      <nav class="arch-dots enter" data-for="sakura" aria-label="卡片指示器">
        <button type="button" class="arch-dot" data-arch-to="0" aria-label="第 1 张卡片" aria-current="true"></button>
        <button type="button" class="arch-dot" data-arch-to="1" aria-label="第 2 张卡片"></button>
        <button type="button" class="arch-dot" data-arch-to="2" aria-label="第 3 张卡片"></button>
      </nav>
      <p class="arch-hint enter" data-for="sakura">上下轻扫或按键换卡</p>
      <div class="arch-deck enter" data-for="liquid" tabindex="0" role="group" aria-label="博客架构">
        <article class="arch-card" aria-hidden="false"><div class="arch-head"><span class="arch-no">02</span><h3>后端与托管</h3><span class="glass-tag">玻璃UI</span></div><p>服务器跑 PHP 与 SQLite：访问记录、文章浏览量、K 线统计都由服务器保存；/api 代理行情接口；GitHub Pages 作为备用入口。</p></article>
        <article class="arch-card" aria-hidden="true"><div class="arch-head"><span class="arch-no">01</span><h3>前端与渲染</h3></div><p>同样由 HTML、CSS、JavaScript 与 React 15.6.2 写成；导航栏与展开菜单使用 .glass 表面样式，首页卡片是带 backdrop-filter 的玻璃卡片。</p></article>
        <article class="arch-card" aria-hidden="true"><div class="arch-head"><span class="arch-no">03</span><h3>主题与构建</h3><span class="glass-tag">玻璃UI</span></div><p>theme.js 切换主题；Node 脚本打包 CSS、生成页面；设置面板由设置模块统一控制模糊、透明、缩放等参数。</p></article>
      </div>
      <nav class="arch-dots enter" data-for="liquid" aria-label="卡片指示器">
        <button type="button" class="arch-dot" data-arch-to="0" aria-label="第 1 张卡片" aria-current="true"></button>
        <button type="button" class="arch-dot" data-arch-to="1" aria-label="第 2 张卡片"></button>
        <button type="button" class="arch-dot" data-arch-to="2" aria-label="第 3 张卡片"></button>
      </nav>
      <p class="arch-hint enter" data-for="liquid">上下轻扫或按键换卡</p>
    </section>
    <section class="views" aria-labelledby="views-title">
      <p class="views-kicker enter">Site Views</p>
      <h2 class="views-title enter" id="views-title">站点浏览量</h2>
      <div class="views-summary enter" id="views-summary">
        <div><span>累计浏览</span><b>—</b></div>
        <div><span>今日浏览</span><b>—</b></div>
        <div><span>今日访客</span><b>—</b></div>
        <div><span>今日占比</span><b>—</b></div>
      </div>
      <div class="views-legend"><span><i class="k-up"></i>上涨日</span><span><i class="k-down"></i>下跌日</span></div>
      <div class="views-chart kline enter" id="views-chart"><p class="k-empty rb-loader-host">正在加载</p></div>
      <div class="views-table-wrap enter" id="views-table"></div>
    </section>
  </div>`;
}

function settingsBody() {
  return `  <div class="wrap settings">
    <h1>设置</h1>
    <p class="page-desc">按字母顺序排列：拖动滑杆即时生效，设置保存在本机浏览器。</p>
    <div class="set-block set-panel" id="settings-panel"></div>
    <a class="back lq-btn" href="index.html" draggable="false">← 返回首页</a>
  </div>`;
}

function toolsBody() {
  return `  <div class="wrap settings">
    <h1>工具</h1>
    <p class="page-desc">看股价、看 K 线、搜股票。数据由服务器代理公开行情接口，仅供参考。</p>
    <div id="tool-home">
      <div class="tool-block">
        <h2>板块</h2>
        <nav class="tool-dirs" aria-label="工具板块">
          <button type="button" class="tool-dir" data-tool-view="stock">
            <span class="td-no">01</span>
            <span class="td-main"><span class="td-name">查股票</span><span class="td-sub">指数快览 · 搜索 · 实时报价 · 日 / 周 / 月 K 线</span></span>
            <span class="td-go" aria-hidden="true">→</span>
          </button>
          <button type="button" class="tool-dir" data-tool-view="views">
            <span class="td-no">02</span>
            <span class="td-main"><span class="td-name">浏览量</span><span class="td-sub">全站访问统计与每日走势</span></span>
            <span class="td-go" aria-hidden="true">→</span>
          </button>
          <a class="tool-dir" href="http://admin.xitide.top/" target="_blank" rel="noopener">
            <span class="td-no">03</span>
            <span class="td-main"><span class="td-name">AI 聚合站</span><span class="td-sub">多供应商模型聚合 · 自建密钥调用</span></span>
            <span class="td-go" aria-hidden="true">→</span>
          </a>
        </nav>
      </div>
    </div>
    <div id="tool-view-stock" class="tool-view" hidden>
      <button type="button" class="tool-back" data-tool-back>← 返回板块</button>
      <div class="tool-block">
        <h2>指数快览</h2>
        <div class="tool-indexes" id="tool-indexes"></div>
      </div>
      <div class="tool-block">
        <h2>查股票</h2>
        <form class="tool-search" id="tool-search-form" autocomplete="off">
          <input id="tool-search-input" type="search" placeholder="输入股票名称或代码，例如 贵州茅台 / 600519" aria-label="搜索股票">
          <ul class="tool-suggestions" id="tool-suggestions"></ul>
        </form>
      </div>
      <div class="tool-stock-head">
        <h2 class="tool-stock-title" id="tool-quote-title">贵州茅台</h2>
      </div>
      <div class="tool-block">
        <h2>实时报价</h2>
        <div class="tool-quote" id="tool-quote"><p class="tool-empty rb-loader-host">正在加载</p></div>
      </div>
      <div class="tool-block">
        <h2>K 线</h2>
        <div class="klt-row">
          <button type="button" class="klt-btn active" data-klt="101">日 K</button>
          <button type="button" class="klt-btn" data-klt="102">周 K</button>
          <button type="button" class="klt-btn" data-klt="103">月 K</button>
        </div>
        <div class="tool-kline" id="tool-kline"><p class="tool-empty rb-loader-host">正在加载</p></div>
      </div>
    </div>
    <div id="tool-view-views" class="tool-view" hidden>
      <button type="button" class="tool-back" data-tool-back>← 返回板块</button>
      <div class="tool-block">
        <h2>站点浏览量</h2>
        <div class="views-summary" id="views-summary">
          <div><span>累计浏览</span><b>—</b></div>
          <div><span>今日浏览</span><b>—</b></div>
          <div><span>今日访客</span><b>—</b></div>
          <div><span>今日占比</span><b>—</b></div>
        </div>
        <div class="views-legend"><span><i class="k-up"></i>上涨日</span><span><i class="k-down"></i>下跌日</span></div>
        <div class="views-chart kline" id="views-chart"><p class="k-empty rb-loader-host">正在加载</p></div>
        <div class="views-table-wrap" id="views-table"></div>
      </div>
    </div>
  </div>`;
}

function articlesBody() {
  return `  <div class="wrap settings">
    <h1>文章</h1>
    <p class="page-desc">这里记录站点搭建与访问统计的做法，每篇都带浏览量。</p>
    <p class="sub small" style="margin-top:.6rem"><a class="article-link" id="pub-link" href="publish.html">写文章</a></p>
    <ul class="article-list" id="article-list"><li class="rb-loader-host">正在加载</li></ul>
    <a class="back lq-btn" href="index.html" draggable="false">← 返回首页</a>
  </div>`;
}

function articleBody() {
  return `  <div class="wrap settings article" id="article-page">
    <article id="article-root"></article>
  </div>`;
}

function notFoundBody() {
  return `  <div class="wrap settings">
    <h1>页面走丢了</h1>
    <p class="page-desc">这个地址没有对应的页面，可能是链接写错了，或者页面被挪走了。(´･ω･\`)</p>
    <p class="nf-links">
      <a class="article-link" href="/index.html">回到首页</a>
      <a class="article-link" href="/articles.html">看看文章</a>
      <a class="article-link" href="/tools.html">去工具页</a>
    </p>
    <a class="back lq-btn" href="/index.html" draggable="false">← 返回首页</a>
  </div>`;
}

/* 404 页专用：全站页面都在根目录，深层路径一定是错误入口。
   这段内联脚本不依赖任何外部资源，在样式/脚本加载前就把地址
   归位到 /404.html，避免相对路径资源全部失效导致页面卡死。 */
var NOT_FOUND_HEAD = `<script>
(function () {
  try {
    var seg = location.pathname.split('/');
    if (seg.length > 2) {
      location.replace('/404.html?from=' + encodeURIComponent(location.pathname + location.search));
    }
  } catch (e) {}
})();
</script>`;

function publishBody() {
  return `  <div class="wrap settings">
    <h1>发布文章</h1>
    <p class="page-desc">标题、摘要、正文块（段落 / 小标题 / 引用 / 代码 / 图片 / 视频）。保存需要发布密钥。</p>
    <div id="pub-app"></div>
    <a class="back lq-btn" href="articles.html" draggable="false">← 返回文章列表</a>
  </div>`;
}

function listBody(title, empty, desc) {
  return `  <div class="wrap settings">
    <h1>${esc(title)}</h1>
    <p class="page-desc">${esc(desc)}</p>
  </div>`;
}

var PAGES = [
  { id: 'index', title: '久留美', body: homeBody() },
  { id: 'settings', title: '设置 · 久留美', body: settingsBody() },
  { id: 'tools', title: '工具 · 久留美', body: toolsBody() },
  { id: 'articles', title: '文章 · 久留美', body: articlesBody() },
  { id: 'article', title: '文章 · 久留美', body: articleBody() },
  { id: 'publish', title: '发布文章 · 久留美', body: publishBody() },
  { id: '404', title: '页面不存在 · 久留美', body: notFoundBody() }
];

var SCRIPTS = `
<script src="theme.js?v=${JS_V}"></script>
<script src="vendor/react/react.min.js"></script>
<script src="vendor/react-dom/react-dom.min.js"></script>
<script src="src/glass.js?v=${JS_V}"></script>
<script src="components/web/liquid-button.js?v=${JS_V}"></script>
<script src="src/settings.js?v=${JS_V}"></script>
<script src="src/content.js?v=${JS_V}"></script>
<script src="src/stats.js?v=${JS_V}"></script>
<script src="src/kline.js?v=${JS_V}"></script>
<script src="src/views.js?v=${JS_V}"></script>
<script src="src/tools.js?v=${JS_V}"></script>
<script src="src/articles.js?v=${JS_V}"></script>
<script src="src/app.js?v=${JS_V}"></script>
<script src="src/deck.js?v=${JS_V}"></script>
<script src="src/publish.js?v=${JS_V}"></script>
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
      if (t !== 'sakura') return;
      window.BlogTheme.set(t);
      window.BlogTheme.apply(t);
      var all = document.querySelectorAll('.theme-opt[data-theme-id]');
      for (var i = 0; i < all.length; i++) {
        var isA = all[i].getAttribute('data-theme-id') === t;
        all[i].className = ('theme-opt lq-btn ' + (isA ? 'active' : '')).trim();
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
${p.id === '404' ? NOT_FOUND_HEAD : ''}
<style>${CRITICAL}
</style>
<link rel="preload" href="assets/fonts/noto-serif-sc-400.woff2" as="font" type="font/woff2" crossorigin>
<script src="assets/loader/loader.js?v=${JS_V}"></script>
<link id="theme-sakura" rel="stylesheet" href="themes/sakura/bundle.css?v=${CSS_V}" media="all">
<link id="theme-liquid-glass" rel="stylesheet" href="themes/liquid-glass/bundle.css?v=${CSS_V}" media="not all">
<script>
/* 首屏主题：液态玻璃暂时禁用，强制使用原生 sakura 主题 */
(function () {
  try {
    var a = document.getElementById('theme-sakura');
    var b = document.getElementById('theme-liquid-glass');
    if (a) a.media = 'all';
    if (b) b.media = 'not all';
    document.documentElement.setAttribute('data-theme', 'sakura');
    try { localStorage.setItem('blog-theme', 'sakura'); } catch (e2) {}
    window.__PAGE_T0 = Date.now();
  } catch (e) {}
})();
</script>
</head>
<body data-page="${p.id}">
<div class="bg" aria-hidden="true"></div>
<div class="loader" id="loader" role="status" aria-label="页面加载中">
  <div class="loader-panel">
    <div class="loader-bars" aria-hidden="true"><i class="lb-red"></i><i class="lb-blue"></i></div>
    <p class="loader-text">正在加载…</p>
  </div>
</div>
<script>
/* 加载提示：等页面全部资源就绪后再淡出，不刷新页面；超时兜底 */
(function () {
  var loader = document.getElementById('loader');
  if (!loader) return;
  var done = false;
  var MIN = 350;
  var start = (typeof window.__PAGE_T0 === 'number') ? window.__PAGE_T0 : Date.now();
  function hide() {
    if (done) return;
    done = true;
    var wait = Math.max(0, MIN - (Date.now() - start));
    setTimeout(function () {
      loader.className = (loader.className ? loader.className + ' ' : '') + 'is-done';
      loader.setAttribute('aria-hidden', 'true');
      setTimeout(function () {
        if (loader.parentNode) loader.parentNode.removeChild(loader);
        document.documentElement.classList.remove('page-loading');
      }, 700);
    }, wait);
  }
  document.documentElement.classList.add('page-loading');
  if (document.readyState === 'complete') hide();
  else window.addEventListener('load', hide);
  setTimeout(hide, 8000);
})();
</script>
${navBlock(p.id)}
<div id="root">
<script>window.__PAGE_BODY__ = ${JSON.stringify(p.body)};</script>
${p.body}
</div>
${SCRIPTS}
</body>
</html>
`;
  fs.writeFileSync(path.join(ROOT, p.id + '.html'), html);
  console.log(p.id + '.html', html.length, 'bytes');
});


