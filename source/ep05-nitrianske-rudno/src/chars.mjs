import { c, INK, TAU, clamp, lerp, rnd, shape, rr, circ, ell, poly, line, curve, at, clip, lg, rg, sweat, text } from './engine.mjs';
// ---------- two-bone limb
export function joint(a, b, L, bend) { let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1e-3; const m = L * .999; if (d > m) { b = [a[0] + dx / d * m, a[1] + dy / d * m]; dx = b[0] - a[0]; dy = b[1] - a[1]; d = m; } const h = Math.sqrt(Math.max(0, L * L / 4 - d * d / 4)) * bend; return { k: [(a[0] + b[0]) / 2 - dy / d * h, (a[1] + b[1]) / 2 + dx / d * h], e: b }; }
const path = (a, j) => p => { p.moveTo(...a); p.quadraticCurveTo(j.k[0] * 1.0, j.k[1], j.e[0], j.e[1]); };
const path2 = (a, j) => p => { p.moveTo(...a); p.lineTo(...j.k); p.lineTo(...j.e); };
export function limb(a, b, L, bend, col, w, o = 7) { const j = joint(a, b, L, bend); shape(path2(a, j), null, INK, w + o * 2); shape(path2(a, j), null, col, w); return j; }
const D = { hL: [-56, 126], hR: [56, 126], fL: [-34, 0], fR: [34, 0], hip: 170, lean: 0, tilt: 0, hx: 0, hy: 0, f: {} };
// ---------- face, unit radius r
export function face(r, f = {}, skin = '#fff') {
  const L = f.look || [0, 0], ex = r * .36, ey = -r * .08 + (f.ey || 0) * r, er = r * .27 * (f.es || 1), lw = r * .085, op = clamp(f.open ?? 0);
  if (f.cheek) { c.save(); c.globalAlpha *= .55; ell(-r * .6, r * .28, r * .2, r * .13, f.cheek, null); ell(r * .6, r * .28, r * .2, r * .13, f.cheek, null); c.restore(); }
  const type = f.eyes || 'open';
  for (const s of [-1, 1]) {
    const x = s * ex;
    if (type === 'x') { const q = er * .7; line([[x - q, ey - q], [x + q, ey + q]], INK, lw * 1.3); line([[x + q, ey - q], [x - q, ey + q]], INK, lw * 1.3); continue; }
    if (type === 'closed') { shape(p => p.arc(x, ey - er * .1, er * .8, .15 * Math.PI, .85 * Math.PI), null, INK, lw); continue; }
    if (type === 'happy') { shape(p => p.arc(x, ey + er * .4, er * .8, 1.15 * Math.PI, 1.85 * Math.PI), null, INK, lw * 1.15); continue; }
    if (type === 'spiral') { shape(p => { for (let i = 0; i < 30; i++) { const q = i * .5 + (f.spin || 0), R = er * i / 30; i ? p.lineTo(x + Math.cos(q) * R, ey + Math.sin(q) * R) : p.moveTo(x, ey); } }, null, INK, lw * .8); continue; }
    const k = type === 'wide' ? 1.32 : 1, pr = (type === 'wide' ? .3 : .5) * er;
    ell(x, ey, er * k, er * k * (type === 'half' ? 1 : 1.1), f.eyeCol || '#fff', INK, lw * .85);
    circ(x + L[0] * er * .5 * k, ey + L[1] * er * .5 * k, f.pr ? er * f.pr : pr, INK, null);
    if (type !== 'wide') circ(x + L[0] * er * .5 - pr * .3, ey + L[1] * er * .5 - pr * .35, pr * .33, '#fff', null);
    if (type === 'half' || f.lid) { const l = f.lid ?? .5; clip(p => p.rect(x - er * 1.3, ey - er * 1.5, er * 2.6, er * 1.5 - er * 1.1 + er * 2.2 * l), () => ell(x, ey, er * k, er * k * 1.05, f.lidCol || skin, INK, lw * .85)); line([[x - er * .95, ey - er * 1.1 + er * 2.2 * l], [x + er * .95, ey - er * 1.1 + er * 2.2 * l]], INK, lw * .85); }
    if (type === 'angry') { clip(p => { p.moveTo(x - s * er * 1.6, ey - er * 1.7); p.lineTo(x + s * er * 1.6, ey - er * 1.7); p.lineTo(x + s * er * 1.4, ey - er * .75); p.lineTo(x - s * er * 1.4, ey + er * .05); p.closePath(); }, () => ell(x, ey, er * 1.02, er * 1.12, f.lidCol || skin, INK, lw * .85)); }
  }
  if (f.brow !== undefined) for (const s of [-1, 1]) { const b = f.brow, by = ey - er * (1.55 + (f.browY || 0)); line([[s * (ex - er * .85), by + b * er * .55], [s * (ex + er * .85), by - b * er * .55]], f.browCol || INK, lw * (f.browW || 1.35)); }
  const my = r * (.46 + (f.my || 0)), mw = r * .34 * (f.mw || 1), m = f.mouth || 'smile';
  const inner = '#7a1230';
  if (m === 'smile') shape(p => { p.moveTo(-mw, my - r * .04); p.quadraticCurveTo(0, my + r * .26, mw, my - r * .04); }, null, INK, lw);
  if (m === 'grin') { shape(p => { p.moveTo(-mw * 1.2, my - r * .08); p.quadraticCurveTo(0, my + r * .62, mw * 1.2, my - r * .08); p.closePath(); }, inner, INK, lw * .85); clip(p => { p.moveTo(-mw * 1.2, my - r * .08); p.quadraticCurveTo(0, my + r * .62, mw * 1.2, my - r * .08); p.closePath(); }, () => { c.fillStyle = '#fff'; c.fillRect(-r, my - r * .1, 2 * r, r * .11); ell(0, my + r * .3, mw * .6, r * .1, '#ff6b81', null); }); }
  if (m === 'flat') line([[-mw * .8, my], [mw * .8, my]], INK, lw);
  if (m === 'sad') shape(p => { p.moveTo(-mw, my + r * .1); p.quadraticCurveTo(0, my - r * .2, mw, my + r * .1); }, null, INK, lw);
  if (m === 'wobble') shape(p => { p.moveTo(-mw, my); for (let i = 1; i <= 6; i++) p.lineTo(-mw + mw * i / 3, my + (i % 2 ? -1 : 1) * r * .06); }, null, INK, lw);
  if (m === 'o') ell(0, my + r * .05, r * .13 * (1 + op), r * .15 * (1 + op * 1.3), inner, INK, lw * .85);
  if (m === 'talk') { const h = r * (.05 + .24 * op); ell(0, my + r * .02, mw * (.95 - op * .2), h, inner, INK, lw * .85); if (op > .35) clip(p => p.ellipse(0, my + r * .02, mw * (.95 - op * .2), h, 0, 0, TAU), () => { c.fillStyle = '#fff'; c.fillRect(-r, my - h, 2 * r, h * .5); ell(0, my + h * .95, mw * .6, h * .5, '#ff6b81', null); }); }
  if (m === 'scream') { const h = r * (.3 + .16 * op); rr(-mw * 1.05, my - r * .16, mw * 2.1, h + r * .12, r * .17, inner, INK, lw * .85); c.save(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(-mw * .85, my - r * .12, mw * 1.7, r * .09, r * .03); c.fill(); c.restore(); ell(0, my + h - r * .1, mw * .6, r * .08, '#ff6b81', null); }
  if (m === 'teeth') { rr(-mw * 1.1, my - r * .1, mw * 2.2, r * .24, r * .08, '#fff', INK, lw * .85); line([[-mw * 1.1, my + r * .02], [mw * 1.1, my + r * .02]], INK, lw * .5); for (let i = -2; i <= 2; i++) line([[i * mw * .4, my - r * .1], [i * mw * .4, my + r * .14]], INK, lw * .45); }
  if (m === 'chew') { shape(p => { p.moveTo(-mw * .8, my); p.quadraticCurveTo(-mw * .3, my - r * .12 * Math.sin(op * TAU), 0, my); p.quadraticCurveTo(mw * .4, my + r * .12 * Math.sin(op * TAU), mw * .8, my); }, null, INK, lw); }
  if (m === 'tongue') { shape(p => { p.moveTo(-mw, my); p.quadraticCurveTo(0, my + r * .2, mw, my); }, null, INK, lw); shape(p => { p.moveTo(mw * .05, my + r * .08); p.lineTo(mw * .05, my + r * .36); p.arc(mw * .4, my + r * .36, mw * .35, Math.PI, 0, true); p.lineTo(mw * .75, my + r * .05); }, '#ff6b81', INK, lw * .8); }
  if (f.sweat) { sweat(-r * .95, -r * .5 + (f.sweat % 1) * r * .9, r / 75); sweat(r * .98, -r * .7 + ((f.sweat + .5) % 1) * r * .9, r / 85); }
}
const up = (f, d) => [f[0], f[1] - d];
function setup(o) { const p = { ...D, ...o }; const hip = [0, -p.hip]; const sh = [hip[0] + Math.sin(p.lean) * p.th, hip[1] - Math.cos(p.lean) * p.th]; return { p, hip, sh, H: (s, h) => [sh[0] + h[0], sh[1] + h[1]] }; }
const wrap = (o, fn) => at(o.x || 0, o.y || 0, [(o.s || 1) * (o.dir || 1) * (o.sqx || 1), (o.s || 1) * (o.sqy || 1)], o.rot || 0, fn);
// ---------- STICKMAN (main character)
export function stick(o) {
  wrap(o, () => {
    const { p, hip, sh, H } = setup({ th: 128, ...o }); const col = o.col || '#fff', w = 15, k = 7;
    const n = [sh[0] + Math.sin(p.lean) * 12, sh[1] - 14], head = [sh[0] + Math.sin(p.lean) * 78 + p.hx, sh[1] - 76 + p.hy];
    const J = [[hip, joint(hip, up(p.fL,8), 167, p.bL ?? -1)], [hip, joint(hip, up(p.fR,8), 167, p.bR ?? -1)], [sh, joint(sh, H(0, p.hL), 150, p.aL ?? 1)], [sh, joint(sh, H(1, p.hR), 150, p.aR ?? -1)]];
    const all = () => { p.noLegs || J.slice(0, 2).forEach(([a, j]) => path2(a, j)(c)); c.moveTo(...hip); c.lineTo(...sh); c.lineTo(...n); J.slice(2).forEach(([a, j]) => path2(a, j)(c)); };
    shape(all, null, INK, w + k * 2);
    if (p.belly) circ(hip[0] + 4, hip[1] - 46, p.belly, null, INK, k * 2 + 2);
    shape(all, null, col, w);
    if (p.belly) circ(hip[0] + 4, hip[1] - 46, p.belly, col, null);
    if (!p.noLegs) for (const i of [0, 1]) { const e = J[i][1].e; ell(e[0] + 9, e[1] + 4, 21, 12, col, INK, k); }
    at(head[0], head[1], 1, p.tilt, () => { const r = 64; ell(0, 0, r * (p.hwx || 1), r * (p.hwy || 1), col, INK, 9); clip(q => q.ellipse(0, 0, r * (p.hwx || 1) - 4, r * (p.hwy || 1) - 4, 0, 0, TAU), () => { c.globalAlpha *= .13; ell(-18, -14, r * 1.02, r * 1.02, null, '#2a1a6a', 26); }); at(4, 0, 1, 0, () => face(r, p.f, col)); });
    for (const i of [2, 3]) { const e = J[i][1].e; circ(e[0], e[1], 12, col, INK, k); }
    if (p.hold) at(J[3][1].e[0], J[3][1].e[1], 1, 0, p.hold);
    if (p.holdL) at(J[2][1].e[0], J[2][1].e[1], 1, 0, p.holdL);
  });
}
const shoe = (e, col, d = 1) => { shape(p => { p.moveTo(e[0] - 20, e[1] + 2); p.lineTo(e[0] - 20, e[1] - 20); p.quadraticCurveTo(e[0] + 6, e[1] - 28, e[0] + 14, e[1] - 16); p.quadraticCurveTo(e[0] + 44, e[1] - 14, e[0] + 42, e[1] + 2); p.closePath(); }, col, INK, 7); };
const shoe2 = (e, col) => at(e[0], e[1], [1.45, 1.35], 0, () => shoe([0, 0], col));
// ---------- FATHER 1: skinny, black zip hoodie
export function dad1(o) {
  wrap(o, () => {
    const { p, hip, sh, H } = setup({ th: 150, hL: [-62, 142], hR: [62, 142], hip: 185, ...o }), sk = '#f2c39b', ho = '#2b2b36';
    if (!p.noLegs) { const a = limb([hip[0] - 17, hip[1]], up(p.fL, 20), 169, p.bL ?? -1, '#3f5a86', 30), b = limb([hip[0] + 17, hip[1]], up(p.fR, 20), 169, p.bR ?? -1, '#4a689a', 30); shoe(up(a.e, -20), '#e8e8ee'); shoe(up(b.e, -20), '#e8e8ee'); }
    limb([sh[0] - 34, sh[1] + 16], H(0, p.hL), 148, p.aL ?? 1, '#22222b', 30); { const j = joint([sh[0] - 34, sh[1] + 16], H(0, p.hL), 148, p.aL ?? 1); circ(j.e[0], j.e[1], 17, sk, INK, 6); }
    ell(sh[0], sh[1] - 2, 50, 30, '#1f1f28', INK, 8);
    shape(q => { q.moveTo(sh[0] - 46, sh[1] + 4); q.quadraticCurveTo(sh[0], sh[1] - 16, sh[0] + 46, sh[1] + 4); q.quadraticCurveTo(hip[0] + 44, hip[1] - 60, hip[0] + 38, hip[1] + 12); q.lineTo(hip[0] - 38, hip[1] + 12); q.quadraticCurveTo(hip[0] - 44, hip[1] - 60, sh[0] - 46, sh[1] + 4); q.closePath(); }, ho, INK, 8);
    rr(hip[0] - 38, hip[1] + 2, 76, 14, 5, '#1d1d25', INK, 5);
    line([[sh[0], sh[1] + 6], [hip[0], hip[1] + 8]], '#c9ccd8', 6); line([[sh[0], sh[1] + 8], [hip[0], hip[1] + 8]], '#5c5f70', 2); rr(sh[0] - 5, sh[1] + 34, 10, 20, 4, '#e6e8f0', INK, 3);
    line([[hip[0] - 32, hip[1] - 22], [hip[0] - 14, hip[1] - 52]], '#4d4d5e', 5); line([[hip[0] + 32, hip[1] - 22], [hip[0] + 14, hip[1] - 52]], '#4d4d5e', 5);
    line([[sh[0] - 14, sh[1] + 4], [sh[0] - 17, sh[1] + 44]], '#f4f4f8', 5); line([[sh[0] + 14, sh[1] + 4], [sh[0] + 17, sh[1] + 40]], '#f4f4f8', 5);
    rr(sh[0] - 13, sh[1] - 30, 26, 34, 8, sk, INK, 7);
    at(sh[0] + Math.sin(p.lean) * 60 + p.hx, sh[1] - 78 + p.hy, 1, p.tilt, () => {
      ell(-50, 6, 11, 16, sk, INK, 6); ell(50, 6, 11, 16, sk, INK, 6);
      shape(q => { q.moveTo(-50, -20); q.bezierCurveTo(-50, -80, 50, -80, 50, -20); q.bezierCurveTo(52, 30, 30, 70, 0, 70); q.bezierCurveTo(-30, 70, -52, 30, -50, -20); }, sk, INK, 8);
      c.save(); c.globalAlpha *= .2; clip(q => { q.moveTo(-46, 12); q.lineTo(46, 12); q.bezierCurveTo(46, 40, 28, 66, 0, 66); q.bezierCurveTo(-28, 66, -46, 40, -46, 12); }, () => { c.fillStyle = '#4a3524'; c.fillRect(-60, 18, 120, 60); }); c.restore();
      shape(q => { q.moveTo(-53, -8); q.quadraticCurveTo(-60, -72, -18, -82); q.quadraticCurveTo(38, -94, 54, -44); q.quadraticCurveTo(56, -20, 52, -8); q.quadraticCurveTo(44, -30, 40, -44); q.quadraticCurveTo(0, -30, -34, -50); q.quadraticCurveTo(-46, -34, -53, -8); }, '#5b3d27', INK, 7);
      at(2, 4, 1, 0, () => face(54, { browCol: '#4a3020', ...p.f }, sk)); shape(q => { q.moveTo(0, 6); q.quadraticCurveTo(16, 22, 0, 24); }, null, INK, 5);
    });
    const r = limb([sh[0] + 34, sh[1] + 16], H(1, p.hR), 148, p.aR ?? -1, ho, 30); circ(r.e[0], r.e[1], 17, sk, INK, 6); if (p.hold) at(r.e[0], r.e[1], 1, 0, p.hold);
  });
}
// ---------- FATHER 2: super fat, bald, angry
export function headFat(f = {}, red = .5) {
  const sk = `rgb(${lerp(243, 240, red)},${lerp(190, 110, red)},${lerp(155, 90, red)})`;
  ell(0, 58, 92, 44, sk, INK, 8); ell(-78, 4, 15, 22, sk, INK, 7); ell(78, 4, 15, 22, sk, INK, 7);
  shape(q => { q.moveTo(-74, -10); q.bezierCurveTo(-74, -104, 74, -104, 74, -10); q.bezierCurveTo(98, 50, 60, 84, 0, 84); q.bezierCurveTo(-60, 84, -98, 50, -74, -10); }, sk, INK, 9);
  c.save(); c.globalAlpha *= .75; ell(-30, -62, 22, 10, '#fff', null, 0, -.5); c.restore();
  for (const s of [-1, 1]) { shape(q => { q.moveTo(s * 78, -26); q.quadraticCurveTo(s * 90, -6, s * 80, 14); q.quadraticCurveTo(s * 66, 2, s * 70, -24); q.closePath(); }, '#6b5444', INK, 5); }
  if (red > .6) { at(48, -58, 1, .3, () => { line([[-14, 0], [0, -4], [10, 6]], '#a01030', 6); line([[0, -4], [6, -16]], '#a01030', 6); }); }
  at(0, 6, 1, 0, () => face(72, { eyes: 'angry', brow: 1, browW: 2.3, browCol: '#5a4032', mouth: 'sad', my: .2, ...f }, sk));
  ell(0, 24, 20, 15, sk, INK, 6);
  shape(q => { q.moveTo(0, 36); q.bezierCurveTo(-16, 28, -46, 36, -52, 54); q.bezierCurveTo(-30, 50, -14, 54, 0, 47); q.bezierCurveTo(14, 54, 30, 50, 52, 54); q.bezierCurveTo(46, 36, 16, 28, 0, 36); }, '#5a4032', INK, 5);
}
export function dad2(o) {
  wrap(o, () => {
    const { p, hip, sh, H } = setup({ th: 170, hL: [-168, 150], hR: [168, 150], hip: 130, fL: [-62, 0], fR: [62, 0], ...o }), red = o.red ?? .5, sk = `rgb(${lerp(243, 240, red)},${lerp(190, 130, red)},${lerp(155, 105, red)})`, j = (o.jig || 0);
    if (!p.noLegs) { const a = limb([hip[0] - 58, hip[1]], up(p.fL, 44), 100, -1, '#38404f', 70), b = limb([hip[0] + 58, hip[1]], up(p.fR, 44), 100, -1, '#434c5e', 70); shoe2(up(a.e, -44), '#8a5a3a'); shoe2(up(b.e, -44), '#8a5a3a'); }
    { const l = limb([sh[0] - 100, sh[1] + 40], H(0, p.hL), 170, p.aL ?? 1, sk, 50); circ(l.e[0], l.e[1], 28, sk, INK, 7); limb([sh[0] - 96, sh[1] + 34], [sh[0] - 96 + (l.k[0] - sh[0] + 96) * .5, sh[1] + 34 + (l.k[1] - sh[1] - 34) * .5], 80, 0, '#d9c9a0', 62); }
    // bare belly below the shirt
    ell(hip[0], hip[1] - 52 + j, 172, 116, sk, INK, 9); ell(hip[0] + 8, hip[1] + 14 + j, 9, 12, '#b0604a', INK, 4);
    clip(q => { q.rect(-400, -900, 800, 900 + hip[1] - 14 + j - 10); }, () => {
      shape(q => { q.moveTo(sh[0] - 92, sh[1] + 10); q.quadraticCurveTo(sh[0], sh[1] - 24, sh[0] + 92, sh[1] + 10); q.bezierCurveTo(hip[0] + 170, sh[1] + 50, hip[0] + 186, hip[1] - 70 + j, hip[0] + 166, hip[1] - 14 + j); q.quadraticCurveTo(hip[0], hip[1] + 6 + j, hip[0] - 166, hip[1] - 14 + j); q.bezierCurveTo(hip[0] - 186, hip[1] - 70 + j, hip[0] - 170, sh[1] + 50, sh[0] - 92, sh[1] + 10); }, '#e9dcb4', INK, 9);
      clip(q => { q.moveTo(sh[0] - 90, sh[1] + 12); q.quadraticCurveTo(sh[0], sh[1] - 20, sh[0] + 90, sh[1] + 12); q.bezierCurveTo(hip[0] + 166, sh[1] + 50, hip[0] + 181, hip[1] - 70 + j, hip[0] + 161, hip[1] - 14 + j); q.lineTo(hip[0] - 161, hip[1] - 14 + j); q.bezierCurveTo(hip[0] - 181, hip[1] - 70 + j, hip[0] - 166, sh[1] + 50, sh[0] - 90, sh[1] + 12); }, () => { for (let i = 0; i < 5; i++) { c.fillStyle = '#c96f3b'; c.beginPath(); c.moveTo(-260, sh[1] + 52 + i * 34 + j); c.quadraticCurveTo(0, sh[1] + 78 + i * 34 + j, 260, sh[1] + 52 + i * 34 + j); c.lineTo(260, sh[1] + 64 + i * 34 + j); c.quadraticCurveTo(0, sh[1] + 90 + i * 34 + j, -260, sh[1] + 64 + i * 34 + j); c.fill(); } ell(50, sh[1] + 116, 20, 13, 'rgba(110,60,20,.55)', null); ell(-64, sh[1] + 90, 11, 16, 'rgba(150,30,20,.5)', null); c.fillStyle = 'rgba(30,10,60,.14)'; c.beginPath(); c.ellipse(-30, hip[1] - 130 + j, 190, 150, 0, 0, TAU); c.rect(300, -900, -700, 1100); c.fill('evenodd'); });
    });
    line([[hip[0] - 160, hip[1] - 16 + j], [hip[0] - 80, hip[1] - 8 + j], [hip[0], hip[1] - 5 + j], [hip[0] + 80, hip[1] - 8 + j], [hip[0] + 160, hip[1] - 16 + j]], INK, 7);
    at(sh[0] + p.hx, sh[1] - 62 + p.hy, 1, p.tilt, () => headFat(p.f, red));
    const r = limb([sh[0] + 100, sh[1] + 40], H(1, p.hR), 170, p.aR ?? -1, sk, 50); circ(r.e[0], r.e[1], 28, sk, INK, 7); limb([sh[0] + 96, sh[1] + 34], [sh[0] + 96 + (r.k[0] - sh[0] - 96) * .5, sh[1] + 34 + (r.k[1] - sh[1] - 34) * .5], 80, 0, '#e9dcb4', 62); if (p.point) line([[r.e[0], r.e[1]], [r.e[0] + p.point[0], r.e[1] + p.point[1]]], INK, 32), line([[r.e[0], r.e[1]], [r.e[0] + p.point[0], r.e[1] + p.point[1]]], sk, 18); if (p.hold) at(r.e[0], r.e[1], 1, 0, p.hold);
  });
}
// ---------- TEEN, 15: normal clothes, catastrophic trousers
export function trousers(hip, a, b, t = 0) { // a,b joints
  const col = '#8b7a55', dk = '#6d5f40', sk = '#f6cda6';
  for (const [j, s] of [[a, -1], [b, 1]]) {
    const h = [hip[0] + s * 17, hip[1]], cut = s < 0 ? .86 : .62, k = j.k, e = [lerp(k[0], j.e[0], cut), lerp(k[1], j.e[1], cut)];
    shape(p => { p.moveTo(...h); p.lineTo(...k); p.lineTo(...j.e); }, null, INK, 34); shape(p => { p.moveTo(...h); p.lineTo(...k); p.lineTo(...j.e); }, null, sk, 20);
    c.lineCap = 'butt'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(...h); c.lineTo(...k); c.lineTo(...e); c.strokeStyle = INK; c.lineWidth = 56; c.stroke(); c.strokeStyle = s < 0 ? dk : col; c.lineWidth = 42; c.stroke(); c.lineCap = 'round';
    // frayed hem
    const w = 26; poly([[e[0] - w, e[1] - 6], [e[0] - w + 2, e[1] + 16], [e[0] - 14, e[1] + 4], [e[0] - 8, e[1] + 24], [e[0] + 2, e[1] + 6], [e[0] + 10, e[1] + 20], [e[0] + 15, e[1] + 3], [e[0] + w - 1, e[1] + 14], [e[0] + w, e[1] - 6]], s < 0 ? dk : col, INK, 6);
    c.fillStyle = s < 0 ? dk : col; c.fillRect(e[0] - w + 5, e[1] - 14, w * 2 - 10, 12);
    // knee hole
    curve([[k[0] - 17, k[1] - 14], [k[0] - 2, k[1] - 19], [k[0] + 15, k[1] - 12], [k[0] + 18, k[1] + 8], [k[0] + 2, k[1] + 18], [k[0] - 16, k[1] + 10]], sk, INK, 5); line([[k[0] - 13, k[1] - 4], [k[0] + 13, k[1] - 1]], '#efe6cc', 3); line([[k[0] - 12, k[1] + 5], [k[0] + 12, k[1] + 7]], '#efe6cc', 3);
  }
  const m = [(hip[0] - 17 + a.k[0]) / 2, (hip[1] + a.k[1]) / 2]; at(m[0], m[1], 1, .25, () => { rr(-14, -14, 28, 28, 3, '#c0392b', INK, 5); for (let i = -1; i < 2; i++) { line([[i * 9, -18], [i * 9, -10]], '#fff', 3); line([[i * 9, 10], [i * 9, 18]], '#fff', 3); } });
  const n = [(hip[0] + 17 + b.k[0]) / 2, (hip[1] + b.k[1]) / 2]; at(n[0], n[1] + 4, 1, -.35, () => { rr(-25, -9, 50, 17, 2, '#b9bcc6', INK, 4); });
  rr(hip[0] - 40, hip[1] - 14, 80, 30, 6, col, INK, 7); line([[hip[0] - 38, hip[1] - 2], [hip[0] + 38, hip[1] + 1]], '#cbb98a', 7); line([[hip[0] + 6, hip[1]], [hip[0] + 18, hip[1] + 26]], '#cbb98a', 6);
}
export function flies(x, y, t, n = 3, R = 90) { for (let i = 0; i < n; i++) { const q = t * (3 + i) + i * 2, fx = x + Math.cos(q) * R * (1 + .3 * Math.sin(t * 5 + i)), fy = y + Math.sin(q * 1.3) * R * .6; ell(fx - 5, fy - 7, 7, 4, 'rgba(220,235,255,.9)', INK, 2, .6 + Math.sin(t * 90) * .4); ell(fx + 5, fy - 7, 7, 4, 'rgba(220,235,255,.9)', INK, 2, -.6 - Math.sin(t * 90) * .4); ell(fx, fy, 7, 6, INK, null); } }
export function teen(o) {
  wrap(o, () => {
    const { p, hip, sh, H } = setup({ th: 130, hL: [-58, 132], hR: [58, 132], hip: 178, ...o }), sk = '#f6cda6', sh1 = '#3d8bd6';
    if (!p.noLegs) { const a = joint([hip[0] - 17, hip[1]], up(p.fL, 16), 166, p.bL ?? -1), b = joint([hip[0] + 17, hip[1]], up(p.fR, 16), 166, p.bR ?? -1); if (p.newPants) { limb([hip[0] - 17, hip[1]], up(p.fL, 16), 166, p.bL ?? -1, '#2b4c8c', 34); limb([hip[0] + 17, hip[1]], up(p.fR, 16), 166, p.bR ?? -1, '#3460ad', 34); } else trousers(hip, a, b, o.t); shoe(up(a.e, -16), '#fff'); shoe(up(b.e, -16), '#fff'); if (!p.newPants && o.t !== undefined) flies(hip[0] + 20, hip[1] + 70, o.t, 3, 80); }
    limb([sh[0] - 32, sh[1] + 14], H(0, p.hL), 136, p.aL ?? 1, '#3377b8', 28); { const j = joint([sh[0] - 32, sh[1] + 14], H(0, p.hL), 136, p.aL ?? 1); circ(j.e[0], j.e[1], 16, sk, INK, 6); }
    shape(q => { q.moveTo(sh[0] - 44, sh[1] + 4); q.quadraticCurveTo(sh[0], sh[1] - 14, sh[0] + 44, sh[1] + 4); q.lineTo(hip[0] + 44, hip[1] + 4); q.quadraticCurveTo(hip[0], hip[1] + 12, hip[0] - 44, hip[1] + 4); q.closePath(); }, sh1, INK, 8);
    clip(q => { q.rect(-39 + hip[0], sh[1] + 40, 78, 30); }, () => { c.fillStyle = '#fff'; c.fillRect(-60, sh[1] + 42, 120, 24); }); text('15', (sh[0] + hip[0]) / 2, sh[1] + 90, 40, '#fff', null);
    rr(sh[0] - 12, sh[1] - 28, 24, 32, 8, sk, INK, 7);
    at(sh[0] + Math.sin(p.lean) * 60 + p.hx, sh[1] - 74 + p.hy, 1, p.tilt, () => {
      circ(0, 0, 56, sk, INK, 8);
      at(3, 8, 1, 0, () => face(54, { browCol: '#7a4a22', ...p.f }, sk));
      circ(-36, 30, 3.5, '#e0574f', null); circ(-28, 38, 3, '#e0574f', null); circ(38, 32, 3.5, '#e0574f', null); circ(12, -26, 3, '#e0574f', null);
      shape(q => { q.moveTo(-58, 4); q.quadraticCurveTo(-76, -40, -52, -58); q.lineTo(-58, -78); q.lineTo(-30, -70); q.lineTo(-18, -92); q.lineTo(4, -74); q.lineTo(30, -92); q.lineTo(34, -68); q.lineTo(62, -66); q.lineTo(54, -42); q.quadraticCurveTo(66, -20, 57, 4); q.lineTo(44, -22); q.lineTo(26, -14); q.lineTo(14, -30); q.lineTo(-8, -12); q.lineTo(-20, -30); q.lineTo(-38, -14); q.closePath(); }, '#c98a3f', INK, 7);
    });
    const r = limb([sh[0] + 32, sh[1] + 14], H(1, p.hR), 136, p.aR ?? -1, sh1, 28); circ(r.e[0], r.e[1], 16, sk, INK, 6); if (p.hold) at(r.e[0], r.e[1], 1, 0, p.hold);
  });
}
// ---------- GRANDMA: skeletal, short hair
export function granny(o) {
  wrap(o, () => {
    const { p, hip, sh, H } = setup({ th: 190, hL: [-52, 176], hR: [52, 176], hip: 200, ...o }), sk = o.skin || '#e6c9ae', L = o.arm || 188;
    for (const s of [-1, 1]) { const f = s < 0 ? p.fL : p.fR; line([[hip[0] + s * 13, hip[1] + 70], [f[0] * .6, f[1] - 14]], INK, 21); line([[hip[0] + s * 13, hip[1] + 70], [f[0] * .6, f[1] - 14]], '#caa58a', 9); ell(f[0] * .6 + 9, f[1] - 6, 26, 13, '#7a2f4f', INK, 6); }
    if (!o.noL) { const l = limb([sh[0] - 22, sh[1] + 12], H(0, p.hL), L, p.aL ?? 1, '#6d4a8c', 13, 6); hand(l.e, o.handA ?? Math.PI / 2, sk); }
    shape(q => { q.moveTo(sh[0] - 27, sh[1] + 2); q.quadraticCurveTo(sh[0], sh[1] - 10, sh[0] + 27, sh[1] + 2); q.quadraticCurveTo(hip[0] + 15, hip[1] - 80, hip[0] + 24, hip[1] - 10); q.lineTo(hip[0] + 44, hip[1] + 116); q.quadraticCurveTo(hip[0], hip[1] + 130, hip[0] - 44, hip[1] + 116); q.lineTo(hip[0] - 24, hip[1] - 10); q.quadraticCurveTo(hip[0] - 15, hip[1] - 80, sh[0] - 27, sh[1] + 2); }, '#7e58a3', INK, 7);
    shape(q => { q.moveTo(hip[0] - 20, hip[1] - 24); q.lineTo(hip[0] + 20, hip[1] - 24); q.lineTo(hip[0] + 32, hip[1] + 96); q.quadraticCurveTo(hip[0], hip[1] + 110, hip[0] - 32, hip[1] + 96); q.closePath(); }, '#e8e2f3', INK, 6);
    for (let i = 0; i < 9; i++) circ(hip[0] - 16 + (i % 3) * 16, hip[1] + 6 + Math.floor(i / 3) * 30, 5, i % 2 ? '#e0506e' : '#4aa36b', null);
    for (let i = 0; i < 4; i++) circ(lerp(sh[0], hip[0], i / 4.4), sh[1] + 26 + i * 32, 4, '#ffd98a', INK, 2);
    line([[sh[0] - 5, sh[1]], [sh[0] - 4 + p.hx, sh[1] - 40 + p.hy]], INK, 22); line([[sh[0], sh[1]], [sh[0] + p.hx, sh[1] - 44 + p.hy]], sk, 13);
    at(sh[0] + p.hx, sh[1] - 88 + p.hy, 1, p.tilt, () => headGran(p.f, sk, o.glow));
    const r = limb([sh[0] + 22, sh[1] + 12], H(1, p.hR), L, p.aR ?? -1, '#7e58a3', 13, 6); hand(r.e, o.handB ?? Math.PI / 2, sk); if (p.hold) at(r.e[0], r.e[1], 1, 0, p.hold);
  });
}
export function hand(e, a, sk = '#e6c9ae', s = 1) { at(e[0], e[1], s, a - Math.PI / 2, () => { const f = [[-20, 40], [-9, 54], [3, 57], [15, 50], [27, 26]]; for (const q of f) line([[q[0] * .4, 4], [q[0] * .9, q[1] * .5], q], INK, 16); circ(0, 6, 15, sk, INK, 6); for (const q of f) { line([[q[0] * .4, 4], [q[0] * .9, q[1] * .5], q], sk, 7); circ(q[0], q[1], 4, '#d8b0a0', null); } }); }
export function headGran(f = {}, sk = '#e6c9ae', glow = 0) {
  for (let i = 0; i < 13; i++) { const q = Math.PI * (.93 + i / 12 * 1.14); circ(Math.cos(q) * 47, -10 + Math.sin(q) * 53, 19, '#cfd2de', INK, 6); }
  shape(q => { q.moveTo(-44, -18); q.bezierCurveTo(-44, -72, 44, -72, 44, -18); q.bezierCurveTo(44, 10, 30, 22, 27, 38); q.bezierCurveTo(20, 74, -20, 74, -27, 38); q.bezierCurveTo(-30, 22, -44, 10, -44, -18); }, sk, INK, 7);
  for (let i = 0; i < 8; i++) { const q = Math.PI * (1.08 + i / 7 * .84); circ(Math.cos(q) * 38, -16 + Math.sin(q) * 43, 14, '#e4e6ef', null); }
  for (let i = 0; i < 6; i++) { const q = Math.PI * (1.12 + i / 5 * .76); shape(p => p.arc(Math.cos(q) * 40, -18 + Math.sin(q) * 46, 11, q - 1.4, q + 1.2), null, '#a9adbf', 4); }
  for (const s of [-1, 1]) { line([[s * 20, 24], [s * 27, 34]], '#a97f66', 4); line([[s * 30, 6], [s * 38, 2]], '#a97f66', 3); } line([[-14, -46], [14, -46]], '#b98f76', 3);
  face(48, { mouth: 'teeth', my: .28, mw: .85, brow: .5, browCol: '#b8bac6', ...f }, sk);
  shape(q => { q.moveTo(0, 0); q.quadraticCurveTo(12, 18, 0, 20); }, null, '#8c6450', 5);
  for (const s of [-1, 1]) { circ(s * 18, -4, 22, glow ? `rgba(255,255,210,${glow})` : 'rgba(190,225,255,.25)', INK, 6); } line([[-3, -6], [3, -6]], INK, 6);
}
