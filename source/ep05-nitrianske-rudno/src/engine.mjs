import { createCanvas, GlobalFonts, Path2D } from '@napi-rs/canvas';
import { fileURLToPath } from 'url'; import path from 'path';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'node_modules/@expo-google-fonts');
GlobalFonts.registerFromPath(root + '/poppins/800ExtraBold/Poppins_800ExtraBold.ttf', 'PopX');
GlobalFonts.registerFromPath(root + '/poppins/900Black/Poppins_900Black.ttf', 'PopB');
GlobalFonts.registerFromPath(root + '/poppins/600SemiBold/Poppins_600SemiBold.ttf', 'PopS');
export { Path2D, createCanvas };
export const W = 1080, H = 1920, INK = '#1a1033', TAU = Math.PI * 2;
export let c = null; export const setCtx = x => { c = x; };
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a || 1e-6));
export const eio = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
export const eo = t => 1 - Math.pow(1 - t, 3);
export const ei = t => t * t * t;
export const back = t => { const k = 1.70158; return 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2); };
export const elastic = t => t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * TAU / 3) + 1;
export const S = (t, a, b, e = eio) => e(seg(t, a, b));
export const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const noise = (t, k = 0) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return lerp(rnd(i + k * 57), rnd(i + 1 + k * 57), u) * 2 - 1; };
export const pulse = (t, a, b, f = .2) => clamp((t - a) / f) * clamp((b - t) / f);
export function shape(fn, fill, stroke = INK, lw = 8) { c.beginPath(); fn(c); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke && lw) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); } }
export const rr = (x, y, w, h, r, fill, stroke = INK, lw = 8) => shape(p => p.roundRect(x, y, w, h, r), fill, stroke, lw);
export const circ = (x, y, r, fill, stroke = INK, lw = 8) => shape(p => p.arc(x, y, Math.max(0, r), 0, TAU), fill, stroke, lw);
export const ell = (x, y, a, b, fill, stroke = INK, lw = 8, rot = 0) => shape(p => p.ellipse(x, y, Math.max(0, a), Math.max(0, b), rot, 0, TAU), fill, stroke, lw);
export const poly = (pts, fill, stroke = INK, lw = 8, close = true) => shape(p => { pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); if (close) p.closePath(); }, fill, stroke, lw);
export const line = (pts, col = INK, lw = 8) => poly(pts, null, col, lw, false);
export function curve(pts, fill, stroke = INK, lw = 8, close = true) { // smooth closed/open curve through mid points
  shape(p => {
    const n = pts.length;
    if (close) { const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; const s = m(pts[n - 1], pts[0]); p.moveTo(...s); for (let i = 0; i < n; i++) { const e = m(pts[i], pts[(i + 1) % n]); p.quadraticCurveTo(pts[i][0], pts[i][1], e[0], e[1]); } p.closePath(); }
    else { p.moveTo(...pts[0]); for (let i = 1; i < n - 1; i++) { const e = i === n - 2 ? pts[n - 1] : [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; p.quadraticCurveTo(pts[i][0], pts[i][1], e[0], e[1]); } }
  }, fill, stroke, lw);
}
export function at(x, y, s, r, fn) { c.save(); c.translate(x, y); if (r) c.rotate(r); if (Array.isArray(s)) c.scale(s[0], s[1]); else if (s !== 1) c.scale(s, s); fn(); c.restore(); }
export function alpha(a, fn) { if (a <= 0) return; c.save(); c.globalAlpha *= clamp(a); fn(); c.restore(); }
export function clip(pathFn, fn) { c.save(); c.beginPath(); pathFn(c); c.clip(); fn(); c.restore(); }
export const lg = (x0, y0, x1, y1, ...st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, k]) => g.addColorStop(o, k)); return g; };
export const rg = (x, y, r0, r1, ...st) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); st.forEach(([o, k]) => g.addColorStop(o, k)); return g; };
export const fillAll = f => { c.fillStyle = f; c.fillRect(-W, -H, W * 3, H * 3); };
export function text(s, x, y, size, fill = '#fff', stroke = INK, lw = 0, o = {}) {
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.sx) c.scale(o.sx, 1);
  c.font = `${size}px ${o.font || 'PopX'}`; c.textAlign = o.align || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (o.max) { const w = c.measureText(s).width; if (w > o.max) c.scale(o.max / w, o.max / w); }
  if (lw && stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.strokeText(s, 0, 0); }
  c.fillStyle = fill; c.fillText(s, 0, 0); c.restore();
}
export const measure = (s, size, font = 'PopX') => { c.font = `${size}px ${font}`; return c.measureText(s).width; };
// big comic lettering with extruded depth
export function big(s, x, y, size, fill = '#ffd93b', o = {}) {
  const d = o.depth ?? size * .09;
  at(x, y, o.s ?? 1, o.rot || 0, () => {
    for (let i = Math.ceil(d); i > 0; i -= 2) text(s, 0, i, size, o.side || '#7a2df0', o.side || INK, size * .2, { font: 'PopB', max: o.max });
    text(s, 0, 0, size, fill, INK, size * .2, { font: 'PopB', max: o.max });
  });
}
const cache = new Map();
export function cached(key, w, h, fn) { if (!cache.has(key)) { const cv = createCanvas(w, h), old = c; c = cv.getContext('2d'); fn(); c = old; cache.set(key, cv); } return cache.get(key); }
export function cam(cx, cy, z, r, fn) { c.save(); c.translate(W / 2, H / 2); c.rotate(r || 0); c.scale(z, z); c.translate(-cx, -cy); fn(); c.restore(); }
export function shake(t, amp, fn) { c.save(); c.translate(noise(t * 28, 1) * amp, noise(t * 28, 2) * amp); c.rotate(noise(t * 22, 3) * amp * .0006); fn(); c.restore(); }
export function rays(x, y, R, n, rot, col, a = .25) { c.save(); c.globalAlpha *= a; c.fillStyle = col; for (let i = 0; i < n; i++) { const q = rot + i * TAU / n; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(q) * R, y + Math.sin(q) * R); c.lineTo(x + Math.cos(q + Math.PI / n) * R, y + Math.sin(q + Math.PI / n) * R); c.fill(); } c.restore(); }
export function speedlines(t, a = .6, col = '#fff', x = W / 2, y = 800, r0 = 420) { c.save(); c.globalAlpha *= a; c.fillStyle = col; const k = Math.floor(t * 15); for (let i = 0; i < 70; i++) { const q = rnd(i + k * 91) * TAU, r = r0 + rnd(i * 3 + k) * 300, w = .006 + rnd(i * 7 + k) * .016; c.beginPath(); c.moveTo(x + Math.cos(q) * r, y + Math.sin(q) * r); c.lineTo(x + Math.cos(q - w) * 1800, y + Math.sin(q - w) * 1800); c.lineTo(x + Math.cos(q + w) * 1800, y + Math.sin(q + w) * 1800); c.fill(); } c.restore(); }
export function confetti(t, n = 90, cols = ['#ffd93b', '#ff4d6d', '#5ef0c0', '#8a4dff', '#3da9ff']) { if (t < 0) return; for (let i = 0; i < n; i++) { const x = rnd(i) * W + Math.sin(t * 2 + i) * 40, v = 500 + rnd(i + 9) * 500, y = -80 - rnd(i + 5) * 900 + v * t; if (y > H + 40 || y < -60) continue; at(x, y, [1, Math.cos(t * 7 + i)], t * 3 + i, () => { c.fillStyle = cols[i % cols.length]; c.fillRect(-14, -9, 28, 18); }); } }
export function puff(x, y, t, n = 9, R = 160, col = '#f3ead9') { if (t < 0 || t > .9) return; const k = eo(t / .9); for (let i = 0; i < n; i++) { const q = i / n * TAU + rnd(i) * .7, r = R * k * (.6 + rnd(i + 3) * .5), s = (46 + rnd(i + 8) * 30) * (1 - t / .9); circ(x + Math.cos(q) * r, y + Math.sin(q) * r * .6, s, col, INK, 6); } }
export function vignette(a = .35, col = '10,4,30') { c.fillStyle = rg(W / 2, H * .45, 500, 1250, [0, `rgba(${col},0)`], [1, `rgba(${col},${a})`]); c.fillRect(0, 0, W, H); }
export const flash = (t, t0, d = .25, col = '#fff') => { if (t >= t0 && t < t0 + d) { c.save(); c.globalAlpha = 1 - (t - t0) / d; c.fillStyle = col; c.fillRect(0, 0, W, H); c.restore(); } };
export function sweat(x, y, s = 1, col = '#7fd8ff') { at(x, y, s, 0, () => shape(p => { p.moveTo(0, -20); p.bezierCurveTo(4, -6, 13, 0, 13, 9); p.arc(0, 9, 13, 0, Math.PI); p.bezierCurveTo(-13, 0, -4, -6, 0, -20); }, col, INK, 5)); }
export function bubble(x, y, w, h, tx, ty, fill = '#fff') { shape(p => { p.roundRect(x - w / 2, y - h / 2, w, h, 44); }, fill, INK, 9); const b = y + (ty > y ? h / 2 : -h / 2), s = ty > y ? -1 : 1; poly([[x - 28, b + s * 5], [tx, ty], [x + 28, b + s * 5]], fill, INK, 9, false); c.fillStyle = fill; c.fillRect(x - 24, b + s * 5 - 6, 48, 10); }
