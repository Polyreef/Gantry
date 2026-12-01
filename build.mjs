#!/usr/bin/env node
/* Joins src/ and vendor/ into one offline file. No dependencies: `node build.mjs` */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url)), rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const srcs = fs.readdirSync(path.join(root, 'src')).filter(f => f.endsWith('.js')).sort();
const safe = s => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
const vendor = ['vendor/clipper.min.js', 'vendor/opentype.min.js'].map(rd).join('\n;\n');
const app = `(() => {\n'use strict';\n${srcs.map(f => `/* ==== ${f} ==== */\n${rd('src/' + f)}`).join('\n')}\n})();`;
const body = rd('src/index.html').replace('/*STYLE*/', () => '\n' + rd('src/style.css')).replace('<script>/*SCRIPT*/</script>', () => `<script>${safe(vendor)}</script>\n<script>${safe(app)}</script>`);
const full = `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<link rel="icon" href="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M6 62V6M58 62V6M6 8H58M6 18H58" stroke="#5b6365" stroke-width="5" fill="none"/><rect x="12" y="24" width="18" height="24" rx="3" fill="#0b4f9e"/><rect x="34" y="24" width="18" height="24" rx="3" fill="#00793d"/></svg>')}">\n${body.slice(0, body.indexOf('<div id="app"'))}</head>\n<body>\n${body.slice(body.indexOf('<div id="app"'))}</body>\n</html>\n`;
fs.writeFileSync(path.join(root, 'Gantry.html'), full);
/* `node build.mjs --web <folder>` also writes the app as separate files, for hosting inside another page */
const w = process.argv.indexOf('--web');
if (w > 0) {
  const web = path.resolve(process.argv[w + 1]), ascii = t => t.replace(/[^\x00-\x7f]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')); fs.mkdirSync(web, { recursive: true });
  fs.writeFileSync(path.join(web, 'style.css'), rd('src/style.css')); fs.writeFileSync(path.join(web, 'vendor.js'), ascii(vendor)); fs.writeFileSync(path.join(web, 'app.js'), ascii(app));
  fs.writeFileSync(path.join(web, 'index.html'), rd('src/index.html').replace('<style>/*STYLE*/</style>', '<link rel="stylesheet" href="style.css">').replace('<script>/*SCRIPT*/</script>', '<script src="vendor.js"></script>\n<script src="app.js"></script>'));
}
console.log('Gantry.html', (full.length / 1024 | 0) + ' KB');
