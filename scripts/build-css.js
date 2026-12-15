/* 生成每套主题的单文件样式包：把 theme.css 里的 @import 递归合并成 bundle.css。
   页面引用 bundle.css（一个请求，避免 @import 瀑布导致的慢网纯文本）。
   源文件仍在 tokens.css / controls/*.css，改样式后运行：
     node scripts/build-css.js
   然后给页面里的 bundle.css 版本号 +1，避免旧缓存。 */
var fs = require('fs');
var path = require('path');

var ROOT = path.join(__dirname, '..');
var THEMES = ['sakura', 'liquid-glass'];
var q = JSON.stringify;

function inline(file, base, seen) {
  if (seen[file]) return '';
  seen[file] = true;
  var src = fs.readFileSync(file, 'utf8');
  var dir = path.dirname(file);
  var out = src.replace(/@import\s+url\((["']?)([^"')]+)\1\)\s*;/g, function (_m, _q, ref) {
    var target = path.resolve(dir, ref);
    if (!fs.existsSync(target)) {
      console.warn('missing import:', ref, 'in', path.relative(ROOT, file));
      return '';
    }
    return inline(target, ROOT, seen);
  });
  return '/* ' + path.relative(ROOT, file).replace(/\\/g, '/') + ' */\n' + out.trim() + '\n\n';
}

THEMES.forEach(function (id) {
  var entry = path.join(ROOT, 'themes', id, 'theme.css');
  var css = inline(entry, ROOT, {});
  var outFile = path.join(ROOT, 'themes', id, 'bundle.css');
  fs.writeFileSync(outFile, css);
  console.log(id, 'bundle bytes', css.length);
});
