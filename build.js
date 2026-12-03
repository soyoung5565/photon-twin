const fs = require('fs');
const path = require('path');

const root = __dirname;
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css/hud.css'), 'utf8');
const three = fs.readFileSync(path.join(root, 'vendor/three.min.js'), 'utf8');
const scene = fs.readFileSync(path.join(root, 'js/scene.js'), 'utf8');
const machines = fs.readFileSync(path.join(root, 'js/machines.js'), 'utf8');
const app = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');

// 注意：用函数替换，避免 $$ / $& / $` 等替换模式吃掉字符
const put = (haystack, needle, body, tag) =>
  haystack.replace(needle, () => '<' + tag + '>\n' + body + '\n</' + tag + '>');

let out = html;
out = put(out, '<link rel="stylesheet" href="./css/hud.css" />', css, 'style');
out = put(out, '<script src="./vendor/three.min.js"></script>', three, 'script');
out = put(out, '<script src="./js/scene.js"></script>', scene, 'script');
out = put(out, '<script src="./js/machines.js"></script>', machines, 'script');
out = put(out, '<script src="./js/app.js"></script>', app, 'script');

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/photon-twin.html'), out, 'utf8');
console.log('dist/photon-twin.html', (out.length / 1024).toFixed(0) + ' KB');
