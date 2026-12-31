// Drawing kit: flat cut-out shapes with dark outlines, drawn textures and soft shading. Canvas 2D only.
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = clamp((x - a) / ((b - a) || 1e-6)); return k * k * (3 - 2 * k); };
export const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const rng = s => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const wob = (t, s) => Math.sin(t * .9 + s * 7.3) * .5 + Math.sin(t * 1.7 + s * 3.1) * .3 + Math.sin(t * .43 + s * 11.9) * .2;
export const INK = '#15100e', PI = Math.PI, D = PI / 180;
export const cv = (w, h, f) => { const c = new OffscreenCanvas(w, h), g = c.getContext('2d'); if (f) f(g, w, h); return c; };
const T = {}; export function tex(name) {
  return T[name] ||= cv(512, 512, (g, w, h) => {
    const R = rng(name.length * 13 + 5); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); const sp = (n, r0, r1, a, c = '0,0,0') => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${c},${a * R()})`; g.beginPath(); g.ellipse(R() * w, R() * h, r0 + R() * r1, r0 + R() * r1 * .7, R() * 3, 0, 7); g.fill(); } };
    if (name === 'cloth') { for (let y = 0; y < h; y += 5) { g.fillStyle = `rgba(0,0,0,${.05 + R() * .1})`; g.fillRect(0, y, w, 1.6); } for (let x = 0; x < w; x += 7) { g.fillStyle = `rgba(0,0,0,${R() * .07})`; g.fillRect(x, 0, 1.5, h); } sp(150, 6, 40, .07); }
    if (name === 'skin') { sp(260, 1, 2.4, .3, '120,50,20'); sp(60, 14, 60, .06, '150,60,20'); }
    if (name === 'wall') { sp(700, 3, 34, .13, '60,40,20'); sp(500, 1, 4, .4, '40,25,10'); g.lineWidth = 1.6; for (let i = 0; i < 16; i++) { let x = R() * w, y = R() * h; g.strokeStyle = 'rgba(30,18,8,.4)'; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) g.lineTo(x += (R() - .5) * 46, y += R() * 34); g.stroke(); } }
    if (name === 'wood') { for (let i = 0; i < 120; i++) { const x = R() * w, a = R() * 9, p = R() * 6; g.strokeStyle = `rgba(20,8,0,${.08 + R() * .3})`; g.lineWidth = .8 + R() * 2.6; g.beginPath(); for (let y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y / h * 6.283 + p) * a, y); g.stroke(); } for (let i = 0; i < 5; i++) { const x = R() * w, y = R() * h; for (let r = 1; r < 5; r++) { g.strokeStyle = 'rgba(20,8,0,.35)'; g.beginPath(); g.ellipse(x, y, r * 4, r * 9, 0, 0, 7); g.stroke(); } } }
    if (name === 'ground') { sp(500, 6, 46, .16, '40,20,5'); sp(900, 1, 6, .45, '30,14,4'); }
    if (name === 'ink') { sp(120, 8, 40, .22); for (let i = 0; i < 150; i++) { const x = R() * w, y = R() * h, l = 14 + R() * 50; g.strokeStyle = `rgba(0,0,0,${.25 + R() * .5})`; g.lineWidth = 1 + R() * 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6, y + l / 2, x + (R() - .5) * 12, y + l); g.stroke(); } }
  });
}
/** fill a path like a painted cut-out: colour, texture, side shading, outline */
export function part(g, p, c, { t = 'cloth', ta = .8, sh = .38, box = [-150, -300, 300, 600], lw = 6, line = INK, ts = 1 } = {}) {
  g.fillStyle = c; g.fill(p); g.save(); g.globalCompositeOperation = 'multiply'; if (t) { const q = g.createPattern(tex(t), 'repeat'); q.setTransform(new DOMMatrix([ts, 0, 0, ts, box[0], box[1]])); g.globalAlpha = ta; g.fillStyle = q; g.fill(p); g.globalAlpha = 1; }
  if (sh) { const [x, y, w, h] = box; let q = g.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, `rgba(30,14,30,${sh * .55})`); q.addColorStop(.28, 'rgba(30,14,30,0)'); q.addColorStop(.6, 'rgba(30,14,30,0)'); q.addColorStop(1, `rgba(30,14,30,${sh})`); g.fillStyle = q; g.fill(p); q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(.5, 'rgba(30,14,30,0)'); q.addColorStop(1, `rgba(30,14,30,${sh})`); g.fillStyle = q; g.fill(p); } g.restore();
  if (lw) { g.strokeStyle = line; g.lineWidth = lw; g.lineJoin = g.lineCap = 'round'; g.stroke(p); }
}
export const path = f => { const p = new Path2D(); f(p); return p; };
export const poly = (pts, close = true) => path(p => { pts.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); if (close) p.closePath(); });
/** smooth closed blob through points */
export const blob = pts => path(p => { const n = pts.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; p.moveTo(...m(pts[n - 1], pts[0])); pts.forEach((q, i) => p.quadraticCurveTo(...q, ...m(q, pts[(i + 1) % n]))); p.closePath(); });
export const rr = (x, y, w, h, r) => path(p => p.roundRect(x, y, w, h, r)), ell = (x, y, a, b, r = 0) => path(p => p.ellipse(x, y, a, b, r, 0, 7));
export const line = (g, pts, w = 4, c = INK) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); };
export const curve = (g, a, b, c, w = 4, col = INK) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...b, ...c); g.stroke(); };
export const glow = (g, x, y, r, c, a = 1) => { g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(.35, `rgba(${c},${a * .3})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); };
/** two-joint limb; angles in degrees, 0 = straight down, positive = to the right */
export function limb(g, x, y, a1, a2, l1, l2, w, c, { t = 'cloth', sleeve = 1, skin, taper = .85 } = {}) {
  const ex = x + Math.sin(a1 * D) * l1, ey = y + Math.cos(a1 * D) * l1, hx = ex + Math.sin(a2 * D) * l2, hy = ey + Math.cos(a2 * D) * l2, st = (pts, w, c) => line(g, pts, w, c), mx = lerp(ex, hx, sleeve), my = lerp(ey, hy, sleeve);
  if (sleeve < 1) { st([[ex, ey], [hx, hy]], w * taper + 11, INK); st([[ex, ey], [hx, hy]], w * taper, skin); }
  st([[x, y], [ex, ey], [mx, my]], w + 11, INK); st([[x, y], [ex, ey], [mx, my]], w, c); g.save(); g.globalCompositeOperation = 'multiply'; const q = g.createPattern(tex(t), 'repeat'); st([[x, y], [ex, ey], [mx, my]], w, q); st([[x + w * .22, y], [ex + w * .22, ey], [mx + w * .2, my]], w * .4, 'rgba(40,20,40,.22)'); g.restore(); return [hx, hy, a2];
}
export function hand(g, x, y, a, s, c, { claw = false, grip = 0, spread = 1 } = {}) {
  g.save(); g.translate(x, y); g.rotate(-a * D); g.scale(s, s); const F = claw ? [[-26, 104, 17], [-10, 126, 6], [8, 128, -5], [25, 108, -16]] : [[-20, 40, 14], [-7, 48, 4], [7, 48, -5], [20, 38, -15]], L = (p, w, c) => line(g, p, w, c), w = claw ? 11 : 13;
  for (const pass of [0, 1]) { for (const [fx, l, r] of F) { const k = 1 - grip * .6, e = [fx + Math.sin(-r * D * spread) * l * k, 24 + Math.cos(r * D) * l * k], m = [(fx + e[0]) / 2 + (claw ? -r * .25 : 0), (24 + e[1]) / 2 - 4]; L([[fx * .8, 22], m, e], pass ? w : w + 9, pass ? c : INK); if (pass && claw) L([e, [e[0] - r * .3, e[1] + 24]], 6, '#0c0908'); } L([[-20, 10], [-44, 30], [-46, 52]], pass ? w + 1 : w + 10, pass ? c : INK); part(g, rr(-27, -8, 54, 46, 18), c, { t: claw ? 'ink' : 'skin', lw: pass ? 0 : 9, box: [-27, -8, 54, 46], sh: .2 }); }
  if (claw) for (const [fx] of F) L([[fx * .7, 4], [fx * .85, 28]], 2.5, 'rgba(0,0,0,.6)'); g.restore();
}
