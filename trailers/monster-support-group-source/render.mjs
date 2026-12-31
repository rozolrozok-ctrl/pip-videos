// node render.mjs outDir f1,f2,... | outDir start:end:step
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url); const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const [,, dir, spec] = process.argv; fs.mkdirSync(dir, { recursive: true });
const fr = spec.includes(':') ? (([a, b, s = 1]) => { const o = []; for (let i = a; i < b; i += s) o.push(i); return o; })(spec.split(':').map(Number)) : spec.split(',').map(Number);
const root = path.dirname(new URL(import.meta.url).pathname), ty = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': ty[path.extname(p)] ?? 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
await new Promise(r => srv.once('listening', r));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('CON', m.text().slice(0, 300)));
await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.waitForFunction(() => window.TRAILER, null, { timeout: 30000 });
await p.evaluate(async () => { await document.fonts.load('80px Guy'); await document.fonts.ready; const i = new Image(); i.src = 'icon.png'; try { await i.decode(); TRAILER.setIcon(i); } catch {} });
const t0 = Date.now(); for (const f of fr) { const u = await p.evaluate(f => { TRAILER.frame(f); return document.getElementById('c').toDataURL('image/jpeg', .94); }, f); fs.writeFileSync(`${dir}/${String(f).padStart(5, '0')}.jpg`, Buffer.from(u.split(',')[1], 'base64')); }
console.log(spec, 'frames', fr.length, 's/frame', ((Date.now() - t0) / 1000 / fr.length).toFixed(2), 'total', await p.evaluate(() => TRAILER.total)); await b.close(); srv.close();
