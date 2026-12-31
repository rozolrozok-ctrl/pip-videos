#!/usr/bin/env node
// Step 2: draw frames in headless Chromium and pipe them straight into ffmpeg.
//   node tools/render.mjs --stills [scene ...]      one test picture per scene (with captions) -> build/stills
//   node tools/render.mjs --still lab@@Vodník       one picture at an exact time
//   node tools/render.mjs --scenes [scene ...] --workers 3    full scenes -> build/scenes/*.mp4
import http from 'http'; import crypto from 'crypto'; import fs from 'fs'; import path from 'path'; import { spawn, spawnSync } from 'child_process'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; }, has = n => args.includes('--' + n);
const req = createRequire(import.meta.url); let pw; for (const p of ['playwright', '/opt/node-tools/node_modules/playwright']) { try { pw = req(p); break; } catch { } } if (!pw) throw new Error('Run: npm install');
const three = path.dirname(req.resolve('three')).replace(/build$/, ''), EP = path.resolve(opt('episode', path.join(ROOT, 'episode.json'))), BUILD = path.join(path.dirname(EP), 'build'), ep = JSON.parse(fs.readFileSync(EP, 'utf8')), timing = JSON.parse(fs.readFileSync(path.join(BUILD, 'timing.json'), 'utf8'));
const W = ep.video.width, H = ep.video.height, FPS = ep.video.fps, scale = +opt('scale', 1), w = Math.round(W * scale / 2) * 2, h = Math.round(H * scale / 2) * 2, samples = +opt('samples', ep.video.samples || 4);
for (const d of ['stills', 'scenes']) fs.mkdirSync(path.join(BUILD, d), { recursive: true });
const DIR = ep.style === 'drawn' ? 'src/drawn' : 'src', MAIN = `/${DIR}/main.js`; // flat drawings or three.js
const sinks = new Map(); let nsink = 0;
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  if (q.method === 'POST') { const parts = []; q.on('data', d => parts.push(d)); q.on('end', () => { const s = sinks.get(u), b = Buffer.concat(parts); if (!s.write(b)) s.once('drain', () => r.end('ok')); else r.end('ok'); }); return; }
  if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html><meta charset=utf-8><script type=importmap>{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><body><script type=module src=' + MAIN + '></script>'); }
  const f = u === '/episode.json' ? EP : u === '/timing.json' ? path.join(BUILD, 'timing.json') : u.startsWith('/three/') ? path.join(three, u.slice(7)) : path.join(ROOT, u);
  fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', { '.js': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf', '.woff2': 'font/woff2' }[path.extname(f)] || 'application/octet-stream'); r.end(d); });
}); await new Promise(r => srv.listen(0, '127.0.0.1', r)); const URL0 = `http://127.0.0.1:${srv.address().port}`;
async function open() {
  const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--js-flags=--max-old-space-size=4096'] }), p = await b.newPage({ viewport: { width: 400, height: 400 } }); p.setDefaultTimeout(0);
  p.on('pageerror', e => console.error('PAGE ERROR', e.message, e.stack?.split('\n').slice(0, 4).join('\n'))); p.on('console', m => { const t = m.text(); if (m.type() === 'error' || /THREE|ERROR/.test(t)) if (!/GPU stall|GL Driver/.test(t)) console.error('[page]', t.slice(0, 1800)); });
  await p.goto(URL0); await p.waitForFunction('window.boot'); await p.evaluate(o => window.boot(o), { w, h, samples }); return { b, p };
}
const sink = (out, extra) => { const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', String(FPS), '-i', '-', ...extra, out], { stdio: ['pipe', 'inherit', 'inherit'] }), k = '/f' + (++nsink); sinks.set(k, ff.stdin); return { url: k, done: () => new Promise((ok, no) => { ff.on('close', c => c ? no(new Error('ffmpeg ' + c)) : ok()); ff.stdin.end(); }) }; };
const pick = flag => { const i = args.indexOf('--' + flag), l = []; for (let k = i + 1; k < args.length && !args[k].startsWith('--'); k++) l.push(args[k]); return l; };

if (has('stills') || has('still')) {
  const list = has('stills') ? (pick('stills').length ? pick('stills') : ep.scenes.map(s => s.id)).map(id => [id, ep.scenes.find(s => s.id === id).still ?? '50%']) : pick('still').map(s => { const i = s.indexOf('@'); return [s.slice(0, i), s.slice(i + 1)]; });
  const { b, p } = await open(), ass = path.join(BUILD, 'captions.ass');
  for (const [id, spec] of list) {
    const t0 = Date.now(), n = String(ep.scenes.findIndex(s => s.id === id) + 1).padStart(2, '0'); await p.evaluate(i => window.setup(i), id); const t = await p.evaluate(([i, s]) => window.whenIs(i, s), [id, isNaN(+spec) ? spec : +spec]), f = Math.round(t * FPS), tm = timing.scenes.find(s => s.id === id), tag = has('stills') ? '' : '_' + String(spec).replace(/[^\p{L}\p{N}.+-]/gu, '');
    const out = path.join(BUILD, 'stills', `${n}_${id}${tag}.png`), vf = !has('nocap') && fs.existsSync(ass) ? ['-vf', `setpts=PTS+${(tm.start_frame + f) / FPS}/TB,ass=${ass}:fontsdir=${path.join(ROOT, 'fonts')}`] : []; const s = sink(out, [...vf, '-frames:v', '1', '-pix_fmt', 'rgb24']); await p.evaluate(([f, u]) => window.shoot(f, u), [f, s.url]); await s.done(); console.log(path.relative(ROOT, out), `t=${t.toFixed(2)}s`, `${Date.now() - t0}ms`);
  } await b.close();
} else if (has('scenes')) {
  const ids = pick('scenes').length ? pick('scenes') : ep.scenes.map(s => s.id), workers = +opt('workers', 3), CH = +opt('chunk', 45), jobs = [];
  // long scenes are cut into chunks so several browsers can share the work and an interrupted run can resume
  for (const id of ids) { const tm = timing.scenes.find(s => s.id === id); for (let a = 0; a < tm.frames; a += CH) jobs.push({ id, a, b: Math.min(tm.frames, a + CH) }); }
  // a finished chunk is only reused while everything that shaped it is unchanged: scene settings, characters, timing, size, code
  const code = fs.readdirSync(path.join(ROOT, DIR)).filter(f => f.endsWith('.js')).sort().map(f => fs.readFileSync(path.join(ROOT, DIR, f), 'utf8')).join('\n'), { voice, captions, mix, output, scenes, video, ...look } = ep;
  for (const id of ids) {
    const { sound, caption_end, still, ...sc } = scenes.find(s => s.id === id), key = crypto.createHash('sha1').update(JSON.stringify([w, h, FPS, samples, CH, look, sc, timing.scenes.find(s => s.id === id), code])).digest('hex'), kf = path.join(BUILD, 'scenes', id + '.key');
    if (!fs.existsSync(kf) || fs.readFileSync(kf, 'utf8') !== key) { for (const f of fs.readdirSync(path.join(BUILD, 'scenes'))) if (f.startsWith(id + '_') && /^\d{5}\.mkv/.test(f.slice(id.length + 1))) fs.unlinkSync(path.join(BUILD, 'scenes', f)); fs.writeFileSync(kf, key); }
  }
  const part = j => path.join(BUILD, 'scenes', `${j.id}_${String(j.a).padStart(5, '0')}.mkv`), todo = jobs.filter(j => !fs.existsSync(part(j))); let left = todo.reduce((n, j) => n + j.b - j.a, 0), done = 0; const T0 = Date.now(); console.log(`${left} frames to draw, ${workers} workers, ${samples} samples`);
  const run = async () => { const { b, p } = await open(); let cur = null; for (let j; (j = todo.shift());) { if (cur !== j.id) { await p.evaluate(i => window.setup(i), j.id); cur = j.id; } const tmp = part(j) + '.part.mkv', s = sink(tmp, ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '10', '-pix_fmt', 'yuv444p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv']); for (let f = j.a; f < j.b; f++) { await p.evaluate(([f, u]) => window.shoot(f, u), [f, s.url]); done++; } await s.done(); fs.renameSync(tmp, part(j)); const el = (Date.now() - T0) / 1000; console.log(`${j.id} ${j.a}-${j.b - 1}  ${done}/${left}  ${(el / done).toFixed(2)}s/frame  ETA ${((left - done) * el / done / 60).toFixed(1)}min`); } await b.close(); };
  const rs = await Promise.allSettled(Array.from({ length: workers }, run)); const bad = rs.find(r => r.status === 'rejected'); if (bad) { console.error(bad.reason); process.exit(1); }
  else for (const id of ids) { const n = String(ep.scenes.findIndex(s => s.id === id) + 1).padStart(2, '0'), l = path.join(BUILD, 'scenes', id + '.txt'); fs.writeFileSync(l, jobs.filter(j => j.id === id).map(j => `file '${part(j)}'`).join('\n')); const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', l, '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', '-r', String(FPS), path.join(BUILD, 'scenes', `${n}_${id}.mp4`)], { stdio: 'inherit' }); if (r.status) process.exitCode = 1; }
}
srv.close(); srv.closeAllConnections?.();
