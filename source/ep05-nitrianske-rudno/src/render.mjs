import fs from 'fs'; import { spawn } from 'child_process';
import { createCanvas, setCtx, c, W, H, INK, text, clamp, S, measure, at } from './engine.mjs';
import * as A from './scenesA.mjs'; let B = {}; try { B = await import('./scenesB.mjs'); } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; }
const SC = { ...A, ...B }, TL = JSON.parse(fs.readFileSync('timeline.json')), byId = Object.fromEntries(TL.lines.map(l => [l.id, l]));
const NOCAP = new Set(['t2', 'g3', 'k2', 'h5']), COL = { N: '#ffd93b', B: '#ff9ad5', F: '#ff9a4d', T: '#7ee8ff', O: '#b9c2ff', OF: '#ff9a4d' };
export function frame(T) {
  const sc = TL.scenes.find(s => T < s.end) || TL.scenes.at(-1); const k = { t: T - sc.start, D: sc.end - sc.start, s: id => byId[id].start - sc.start, e: id => byId[id].end - sc.start, words: id => byId[id].words.map(w => ({ w: w.w, t: w.t - sc.start })), m: id => { const l = byId[id], i = Math.floor((T - l.start) * 30); return clamp((l.env[i] || 0) * 1.15); }, on: id => T >= byId[id].start && T < byId[id].end };
  c.save(); if (SC[sc.name]) SC[sc.name](k); else { c.fillStyle = '#333'; c.fillRect(0, 0, W, H); text(sc.name, 540, 900, 100); } c.restore();
  const l = TL.lines.find(l => T >= l.start - .03 && T < l.end + .18); if (l && !NOCAP.has(l.id)) caption(l, T);
}
function caption(l, T) { // 2-3 word groups, current word highlighted (same look as the earlier episodes)
  const G = []; let cur = []; for (const w of l.words) { cur.push(w); const len = cur.map(x => x.w).join(' ').length; if (cur.length === 3 || len > 13 || /[.,!?:]$/.test(w.w)) { G.push(cur); cur = []; } } if (cur.length) G.push(cur);
  let g = G[0]; for (const x of G) if (T >= x[0].t - .02) g = x; let wi = 0; g.forEach((w, i) => { if (T >= w.t - .02) wi = i; });
  const size = 88, sp = 24, U = g.map(w => w.w.toLocaleUpperCase('sk')), ws = U.map(s => measure(s, size)), tot = ws.reduce((a, b) => a + b, 0) + sp * (g.length - 1), k = Math.min(1, 980 / tot), pop = .86 + .14 * S(T, g[0].t - .02, g[0].t + .1);
  at(W / 2, 1450, k * pop, 0, () => { let x = -tot / 2; const pos = ws.map(w => { const r = x + w / 2; x += w + sp; return r; }); U.forEach((s, i) => text(s, pos[i], 0, size, '#fff', INK, 30)); U.forEach((s, i) => at(pos[i], 0, i === wi ? 1.06 : 1, 0, () => text(s, 0, 0, size, i === wi ? COL[l.who] : '#fff', INK, i === wi ? 30 : 0))); });
}
const [, , mode, ...a] = process.argv; const cv = createCanvas(W, H); setCtx(cv.getContext('2d'));
if (mode === 'sheet') { // sheet out.png cols scale t1 t2 ...
  const [out, cols, sc, ...ts] = a, n = +cols, s = +sc, sh = createCanvas(W * s * n, H * s * Math.ceil(ts.length / n)), x = sh.getContext('2d'); let i = 0;
  for (const q of ts) { let T = +q; if (isNaN(T)) { const m = q.match(/^([a-z]\d|[a-z]+)(e)?([+-][\d.]+)?$/); const l = byId[m[1]] || TL.scenes.find(z => z.name === m[1]); T = (m[2] ? l.end : l.start) + (+m[3] || 0); } frame(T); x.drawImage(cv, (i % n) * W * s, Math.floor(i / n) * H * s, W * s, H * s); i++; } fs.writeFileSync(out, sh.toBuffer('image/png'));
} else if (mode === 'part') { // part i n out.mp4
  const [i, n, out] = [+a[0], +a[1], a[2]], N = Math.round(TL.dur * 30), f0 = Math.floor(N * i / n), f1 = Math.floor(N * (i + 1) / n);
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf','22', '-pix_fmt', 'yuv420p', '-threads', '1', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = f0; f < f1; f++) { frame(f / 30); const d = Buffer.from(c.getImageData(0, 0, W, H).data.buffer); if (!ff.stdin.write(d)) await new Promise(r => ff.stdin.once('drain', r)); } ff.stdin.end(); await new Promise(r => ff.on('close', r));
}
