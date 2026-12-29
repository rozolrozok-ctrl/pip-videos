import * as E from './engine.mjs'; import { c, W, H, INK, TAU, clamp, lerp, seg, eio, eo, ei, back, elastic, S, rnd, noise, pulse, shape, rr, circ, ell, poly, line, curve, at, alpha, clip, lg, rg, text, big, cached, cam, shake, rays, speedlines, confetti, puff, vignette, flash, sweat, bubble, fillAll } from './engine.mjs';
import * as C from './chars.mjs'; import * as P from './props.mjs';
import { createRequire } from 'module'; const req = createRequire(import.meta.url); const topo = req('topojson-client'), world = req('world-atlas/countries-10m.json');
const sk = (() => { const f = topo.feature(world, world.objects.countries).features.find(f => f.properties.name === 'Slovakia'); const g = f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.coordinates.map(p => p[0]).sort((a, b) => b.length - a.length)[0]; const pr = ([lo, la]) => [(lo - 19.7) * Math.cos(48.7 * Math.PI / 180) * 270, -(la - 48.68) * 270]; return { pts: g.map(pr), pr }; })();
const bg = (key, k, fn) => { const cv = cached(key, Math.ceil(W * k), Math.ceil(H * k), () => { c.scale(k, k); fn(); }); c.drawImage(cv, 0, 0, W, H); };
export const walk = (ph, st = 62, lf = 42, arm = 60) => ({ fL: [Math.cos(ph) * st, -Math.max(0, -Math.sin(ph)) * lf], fR: [-Math.cos(ph) * st, -Math.max(0, Math.sin(ph)) * lf], hL: [-Math.cos(ph) * arm - 6, 112], hR: [Math.cos(ph) * arm + 6, 112], hy: Math.sin(ph * 2) * 4 });
export const run = ph => ({ ...walk(ph, 105, 95, 95), hL: [-Math.cos(ph) * 90, 62], hR: [Math.cos(ph) * 90, 62], lean: .28 });
export function sit(x, y, s, o = {}) { C.stick({ x, y, s, hip: 16, fL: [48, 128], fR: [98, 128], ...o }); }
// ================= INTRO
function vista(t, z) {
  const sky = lg(0, 0, 0, 1100, [0, '#3b2a7a'], [.45, '#e0627a'], [.8, '#ffb35c'], [1, '#ffe29a']); c.fillStyle = sky; c.fillRect(-300, -300, W + 600, 2400);
  rays(540, 850, 1700, 16, t * .06, '#fff2b0', .28); circ(540, 850 - t * 8, 130, '#fff3b8', null); circ(540, 850 - t * 8, 190, 'rgba(255,240,170,.35)', null);
  P.cloud(200 + t * 12, 330, 1.1, .85); P.cloud(860 - t * 9, 470, .8, .7); P.cloud(640 + t * 7, 210, .6, .6);
  P.rokos(1010, '#7a4a8c', INK, .75); P.rokos(1085, '#3f5f58', INK, 1);
  poly([[-300, 1080], [W + 300, 1080], [W + 300, 1300], [-300, 1300]], lg(0, 1080, 0, 1290, [0, '#ffce8a'], [.35, '#6fb7d6'], [1, '#2f7fb8']), INK, 8);
  for (let i = 0; i < 26; i++) { const y = 1096 + rnd(i) * 180; line([[rnd(i + 4) * W + Math.sin(t * 2 + i) * 14, y], [rnd(i + 4) * W + 40 + rnd(i + 2) * 60 + Math.sin(t * 2 + i) * 14, y]], 'rgba(255,245,210,.7)', 5); }
  at(300 + t * 14, 1175 + Math.sin(t * 2) * 4, 1, Math.sin(t * 1.6) * .05, () => { poly([[-50, 0], [54, 0], [36, 24], [-34, 24]], '#fff', INK, 6); line([[0, 0], [0, -120]], INK, 7); poly([[7, -116], [7, -14], [64, -14]], '#ff6b5c', INK, 6); poly([[-7, -100], [-7, -14], [-44, -14]], '#fff', INK, 6); });
  curve([[-200, 1330], [100, 1255], [420, 1290], [760, 1240], [1300, 1290], [1300, 2300], [-300, 2300]], lg(0, 1240, 0, 1900, [0, '#8cc152'], [1, '#3f8a3c']), INK, 9);
  P.church(210, 1390, .95); P.house(400, 1375, .8, '#f3d7a0', '#c0482f'); P.house(520, 1410, .95, '#d9e8f0', '#8a4a3a'); P.house(60, 1420, .9, '#f0c0a8', '#a03c2a'); P.pine(620, 1400, .7); P.pine(1010, 1400, .9); P.tree(330, 1470, .7);
  at(820, 1440, .42, 0, () => P.bytovka(900, 4, 0));
  P.tree(1040, 1500, .9, 1); P.pine(560, 1500, .9);
  poly([[430, 1520], [560, 1520], [900, 2100], [100, 2100]], '#5b5f70', INK, 8); for (let i = 0; i < 4; i++) { const y = 1550 + i * 110 + i * i * 18; poly([[492 - i * 2, y], [502 + i * 2, y], [506 + i * 5, y + 50 + i * 16], [486 - i * 5, y + 50 + i * 16]], '#fff', null); }
  P.sign(318, 1690, .95, 'NITRIANSKE RUDNO', { w: 560 });
}
export function title(k) {
  const { t } = k, a = k.s('t1'), z0 = k.e('t1') + .15, b = k.s('t2') - .12;
  if (t < b) {
    c.fillStyle = rg(540, 900, 50, 1300, [0, '#3a2a9a'], [.6, '#1b1250'], [1, '#0a0528']); c.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) circ(rnd(i) * W, rnd(i + 7) * H, 1.5 + rnd(i + 3) * 3, `rgba(255,255,255,${.3 + .6 * Math.abs(Math.sin(t * 2 + i))})`, null);
    rays(540, 900, 1500, 14, t * .25, '#ffd93b', .16);
    const pin = sk.pr([18.48, 48.80]), zz = S(t, z0, b, ei), z = lerp(1, 14, zz), p = S(t, .05, .75, back), mx = 540, my = 930;
    const fx = lerp(mx, mx + pin[0], S(t, z0, b)), fy = lerp(H / 2, my + pin[1], S(t, z0, b));
    cam(fx, fy, z, 0, () => {
      at(mx, my, [p, p], (1 - p) * -.4, () => {
        const pp = q => { sk.pts.forEach((v, i) => i ? q.lineTo(...v) : q.moveTo(...v)); q.closePath(); };
        for (let i = 34; i > 0; i -= 3) at(0, i, 1, 0, () => shape(pp, '#0d0733', '#0d0733', 12));
        shape(pp, '#fff', INK, 16); clip(pp, () => { c.fillStyle = '#fff'; c.fillRect(-600, -400, 1200, 270); c.fillStyle = '#2456b8'; c.fillRect(-600, -62, 1200, 84); c.fillStyle = '#e02b3c'; c.fillRect(-600, 22, 1200, 400); c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.ellipse(-120, -190, 420, 120, -.2, 0, TAU); c.fill(); }); shape(pp, null, '#fff', 5);
      });
      const d = S(t, a + .25, a + .55, ei); if (d > 0) at(mx + pin[0], my + pin[1] - (1 - d) * 900, .8, 0, () => { shape(q => { q.moveTo(0, 0); q.bezierCurveTo(-14, -40, -46, -58, -46, -96); q.arc(0, -96, 46, Math.PI, 0); q.bezierCurveTo(46, -58, 14, -40, 0, 0); }, '#ffd93b', INK, 9); circ(0, -96, 18, '#fff', INK, 7); });
    });
    const r = t - a - .55; if (r > 0 && r < .6 && zz < .2) circ(mx + pin[0], my + pin[1], r * 260, null, `rgba(255,217,59,${1 - r / .6})`, 12);
    if (zz < .5) alpha(1 - zz * 2, () => big('SLOVENSKO', 540, 480, 160, '#fff', { s: S(t, a - .1, a + .25, back), max: 980, side: '#2456b8' }));
    return;
  }
  const q = t - b, Z = lerp(1.25, 1, S(q, 0, .8, eo)) + q * .012, out = S(t, k.e('t2') + .35, k.D, ei);
  cam(lerp(540, 795, out), lerp(960, 1290, out), Z + out * 9, 0, () => vista(q, 1));
  const w = k.words('t2'), L = [['ČO SA STANE,', w[0].t, '#fff', 118], ['KEĎ SA ZOBUDÍŠ', w[3].t, '#fff', 104], ['V NITRIANSKOM', w[6].t, '#ffd93b', 112], ['RUDNE?', w[8].t, '#ffd93b', 200]]; const ys = [250, 385, 525, 710];
  if (out < .4) alpha(1 - out * 2.5, () => L.forEach(([s, tt, col, size], i) => { if (t > tt) big(s, 540, ys[i], size, col, { s: lerp(2, 1, S(t, tt, tt + .16, eo)), rot: (i % 2 ? .015 : -.02), max: 1000 }); }));
  flash(t, b, .35);
}
// ================= LIVING ROOM
export function room(t, o = {}) {
  const warm = o.warm || 0;
  bg('room' + (warm ? 'w' : ''), 1.7, () => {
    c.fillStyle = '#6d3f22'; c.fillRect(0, 0, W, H);
    const B = [300, 420, 780, 900];
    poly([[-10, -10], [W + 10, -10], [B[2], B[1]], [B[0], B[1]]], '#e8d9b8', INK, 8);
    clip(p => { p.moveTo(-10, -10); p.lineTo(B[0], B[1]); p.lineTo(B[0], B[3]); p.lineTo(-10, 1420); p.closePath(); }, () => { P.wallpaper(320, 1500, '#cf9d5c', '#bd8846'); c.fillStyle = lg(0, 0, 300, 0, [0, 'rgba(60,20,20,0)'], [1, 'rgba(60,20,20,.35)']); c.fillRect(0, 0, 320, 1500); });
    clip(p => { p.moveTo(W + 10, -10); p.lineTo(B[2], B[1]); p.lineTo(B[2], B[3]); p.lineTo(W + 10, 1420); p.closePath(); }, () => { at(770, 0, 1, 0, () => P.wallpaper(330, 1500, '#c4914f', '#b17c3c')); c.fillStyle = lg(780, 0, W, 0, [0, 'rgba(60,20,20,.35)'], [1, 'rgba(60,20,20,0)']); c.fillRect(770, 0, 320, 1500); });
    clip(p => p.rect(B[0], B[1], 480, 480), () => { at(B[0], B[1], .8, 0, () => P.wallpaper(700, 700, '#b98448', '#a87236')); });
    line([[-10, -10], [B[0], B[1]], [B[0], B[3]], [-10, 1420]], INK, 9); line([[W + 10, -10], [B[2], B[1]], [B[2], B[3]], [W + 10, 1420]], INK, 9); rr(B[0], B[1], 480, 480, 0, null, INK, 9);
    // floor
    clip(p => { p.moveTo(B[0], B[3]); p.lineTo(B[2], B[3]); p.lineTo(W + 10, 1420); p.lineTo(W + 10, H + 10); p.lineTo(-10, H + 10); p.lineTo(-10, 1420); p.closePath(); }, () => { c.fillStyle = lg(0, 900, 0, H, [0, '#6e4326'], [1, '#a9713f']); c.fillRect(0, 880, W, 1060); for (let i = -14; i < 15; i++) line([[540 + i * 34, 900], [540 + i * 190, H]], 'rgba(60,28,12,.5)', 5); for (let i = 0; i < 12; i++) { const y = 900 + i * i * 9; line([[0, y], [W, y]], 'rgba(60,28,12,.35)', 4); } });
    line([[-10, 1420], [B[0], B[3]], [B[2], B[3]], [W + 10, 1420]], INK, 9);
    // carpet
    clip(p => p.rect(0, 900, W, 1100), () => { poly([[360, 960], [720, 960], [1010, 1780], [70, 1780]], '#8e2336', INK, 9); poly([[384, 985], [696, 985], [944, 1735], [136, 1735]], null, '#f0c46a', 8); poly([[420, 1030], [660, 1030], [860, 1660], [220, 1660]], '#27508c', '#f0c46a', 6); });
    // dark doorway at the back
    rr(440, 520, 200, 384, 4, '#5a3418', INK, 9); rr(460, 540, 160, 364, 2, '#0c0618', INK, 7);
    // pictures, clock, antlers
    at(368, 560, 1, -.06, () => { rr(-42, -54, 84, 108, 3, '#d9a93f', INK, 6); rr(-30, -42, 60, 84, 2, '#86b6d6', INK, 4); poly([[-28, 40], [-8, 0], [6, 20], [20, -8], [28, 40]], '#4d7a4a', null); });
    circ(712, 560, 44, '#fff6df', INK, 8); line([[712, 560], [712, 530]], INK, 6); line([[712, 560], [734, 572]], INK, 6);
    at(540, 474, .8, 0, () => { for (const s of [-1, 1]) { line([[s * 12, 0], [s * 50, -36], [s * 90, -38]], '#8a6a3a', 11); line([[s * 50, -36], [s * 56, -70]], '#8a6a3a', 9); } ell(0, 4, 24, 28, '#a9713f', INK, 6); });
    // left: wall unit + CRT TV
    poly([[-10, 420], [170, 560], [170, 1130], [-10, 1290]], '#7a4a26', INK, 9); poly([[0, 560], [150, 645], [150, 780], [0, 760]], '#2a1c30', INK, 6); for (let i = 0; i < 4; i++) { rr(14 + i * 34, 690 + i * 9, 18, 44, 4, ['#d7efff', '#ffd6e0', '#d7efff', '#fff3c0'][i], INK, 4); } poly([[0, 830], [150, 835], [150, 990], [0, 1040]], '#3a3a48', INK, 8); poly([[14, 850], [120, 850], [120, 965], [14, 1005]], '#6f8f9c', INK, 5); line([[0, 1090], [170, 1040]], INK, 5);
    // right: window
    poly([[850, 500], [1010, 380], [1010, 960], [850, 900]], warm ? '#ffd08a' : '#bfe3f5', INK, 9); line([[930, 440], [930, 930]], INK, 7); line([[850, 700], [1010, 670]], INK, 7); poly([[838, 470], [880, 450], [872, 920], [838, 920]], '#e8b0a0', INK, 6); poly([[1000, 370], [1050, 330], [1050, 1010], [986, 975]], '#e8b0a0', INK, 6);
  });
  // light shaft, dust
  c.save(); c.globalAlpha = .25; poly([[860, 520], [1000, 420], [620, 1700], [200, 1500]], warm ? '#ffcf6a' : '#fff6cf', null); c.restore();
  for (let i = 0; i < 16; i++) circ(250 + rnd(i) * 650 + Math.sin(t + i) * 18, 600 + ((rnd(i + 4) * 900 + t * 12) % 900), 3.5, 'rgba(255,250,210,.6)', null);
}
const lie = (x, y, s, o) => C.stick({ x, y, s, rot: -Math.PI / 2, fL: [-10, 0], fR: [14, 0], hL: [38, 108], hR: [30, 96], ...o });
export function obyvacka(k) {
  const { t } = k, w0 = k.s('o2') + .9, wk = S(t, w0, w0 + .5, back), a3 = k.s('o3'), sees = k.words('o3').find(w => w.w.startsWith('niekto')).t, a4 = k.s('o4'), a5 = k.s('o5'), a6 = k.s('o6'), go = a6 + .75;
  let cx = 540, cy = 960, z = 1.02 + t * .008, r = 0;
  const p3 = S(t, a3, sees, eio); cx = 540; cy = lerp(960, 730, p3); z = lerp(z, 2.5, p3);
  if (t > a4 - .25) { cx = 520; cy = 1010; z = 1.42 + (t - a4) * .02; r = Math.sin(t * 1.4) * .012; }
  if (t > a5) { const q = S(t, a5, a5 + .5); cx = lerp(520, 540, q); cy = lerp(1010, 960, q); z = lerp(1.44, 1.06, q); }
  if (t > a6) z = 1.06;
  const dark = clamp(S(t, a3, a3 + .5) * .75) * (t > a6 ? lerp(1, .4, S(t, a6, a6 + .3)) : 1);
  shake(t, t > sees && t < sees + .5 ? 16 : t > go && t < go + .3 ? 14 : 0, () => cam(cx, cy, z, r, () => {
    room(t);
    // darkness swallows the back of the room
    if (dark) { c.fillStyle = `rgba(8,3,26,${dark})`; c.fillRect(-400, -400, W + 800, H + 800); c.fillStyle = rg(540, 760, 20, 330, [0, `rgba(60,255,160,${.13 * dark})`], [1, 'rgba(0,0,0,0)']); c.fillRect(-200, 200, 1500, 1200); }
    // GRANDMA
    var g = t < a4 ? 0 : t < a5 ? Math.floor(seg(t, a4, a5) * 3) / 3 * .34 : t < a6 ? lerp(.34, 1, eio(Math.floor(seg(t, a5, a5 + 2.0) * 7) / 7)) : 1;
    var gs = lerp(.52, 1.28, g), gy = lerp(902, 1330, g), gx = lerp(540, 690, g);
    if (t > a3 - .1) {
      const rv = t < sees ? 0 : 1, reach = S(t, a5 + 1.2, a6, eio), grab = S(t, go + .05, go + .3), jt = noise(t * 9, 4) * .06, ta = [-(gx - 420) / gs, (1000 - gy) / gs + 400];
      if (!rv) { const q = S(t, a3 + .2, a3 + .5); alpha(q, () => { for (const s of [-1, 1]) { circ(540 + s * 10, 700, 11, '#ffffd0', null); circ(540 + s * 10, 700, 24, 'rgba(255,255,190,.25)', null); } }); }
      else { const sh = c.save(); C.granny({ x: gx, y: gy, s: gs, tilt: (t < a5 ? lerp(0, .5, S(t, a4 + .2, a4 + .9)) : lerp(.5, .1, S(t, a5, a5 + .4))) + jt, noL: reach > .02, hR: [70 + noise(t * 4, 2) * 10, 150], glow: t < a4 ? .85 : .35, f: { eyes: t > go + .2 ? 'open' : 'wide', mouth: t > a5 && t < a6 ? 'talk' : t > go + .2 ? 'sad' : 'teeth', open: k.m('o5'), brow: t > go + .2 ? -.9 : .9, look: [-.4, .2] } }); c.restore(); }
    }
    // couch + stickman
    P.couch(520, 1500, 1.13, wk > .5 && t < go ? 8 : 0);
    const seat = 1500 - 1.13 * 200;
    const RCH = S(t, a5 + 1.0, a6 + .1, eio), GRB = S(t, go + .02, go + .22);
    const longArm = () => { if (RCH <= .02) return; const f = [gx - 24 * gs, gy - 372 * gs], T0 = [540, 830 + noise(t * 6) * 8], e = GRB ? [lerp(T0[0], 430, GRB), lerp(T0[1], 1090, GRB)] : [lerp(f[0], T0[0], RCH), lerp(f[1] + 160, T0[1], RCH)], m = [lerp(f[0], e[0], .5) + 70, Math.min(f[1], e[1]) - 150 * RCH]; const pp = q => { q.moveTo(...f); q.lineTo(...m); q.lineTo(...e); }; shape(pp, null, INK, 32); shape(pp, null, '#7e58a3', 17); const wr = [lerp(m[0], e[0], .8), lerp(m[1], e[1], .8)]; line([wr, e], '#e6c9ae', 14); C.hand(e, GRB ? Math.PI / 2 : Math.atan2(e[1] - m[1], e[0] - m[0]) + noise(t * 7) * .1, '#e6c9ae', 1.45); };
    if (t < w0) { const br = Math.sin(t * 2.4) * 3; lie(905 - 40, seat - 26 + br * .4, 1.18, { hy: br, f: { eyes: 'closed', mouth: 'o', open: .3 + .3 * Math.sin(t * 2.4) } }); for (let i = 0; i < 3; i++) { const q = (t * .55 + i / 3) % 1; alpha(Math.sin(q * Math.PI), () => text('Z', 330 + q * 150 + Math.sin(q * 9) * 14, seat - 110 - q * 260, 50 + q * 60, '#fff', INK, 16, { rot: .2 })); } }
    else if (t < go) {
      const pan = S(t, a6, a6 + .12), ph = (t - a6) * 34; const jump = pan * 120 + (pan ? Math.abs(Math.sin(ph)) * 10 : 0);
      const pose = pan ? { hip: 150, ...run(ph), lean: .2, f: { eyes: 'wide', mouth: 'scream', open: 1, sweat: t * 2, brow: -1 } } : t < a3 ? { hL: [lerp(-56, -105, pulse(t, w0 + .2, w0 + 1.6, .3)), lerp(110, -100, pulse(t, w0 + .2, w0 + 1.6, .3))], hR: [lerp(56, 105, pulse(t, w0 + .2, w0 + 1.6, .3)), lerp(110, -100, pulse(t, w0 + .2, w0 + 1.6, .3))], f: { eyes: t < w0 + 1.5 ? 'closed' : 'half', mouth: t < w0 + 1.5 ? 'o' : 'smile', open: 1.2 } }
        : { hL: [-40, 112], hR: [44, 112], hx: t > a4 ? noise(t * 25) * 2.5 : 0, f: { eyes: 'wide', look: [Math.sin(S(t, a4 + .3, a4 + 1.2) * Math.PI) * .2 + (t > a5 ? .85 : lerp(0, .8, S(t, a4 + .5, a4 + 1.5))), t > a5 ? -.2 : 0], mouth: t > a5 + 1 ? 'teeth' : 'wobble', brow: -1, sweat: t * .9 } };
      const y = seat - jump; if (pan) C.stick({ x: 420, y: y + 150, s: 1.18, ...pose }); else sit(420, y, 1.18, { rot: (1 - wk) * -1.2, ...pose });
      if (pan) puff(420, seat + 40, (t - a6) % .4, 6, 120);
    } else { const q = t - go; C.stick({ x: 420 + q * q * 3000 + q * 900, y: seat + 130, s: 1.18, ...run(t * 34), f: { eyes: 'wide', mouth: 'scream', open: 1 } }); puff(430, seat + 60, q, 11, 230); for (let i = 0; i < 6; i++) line([[440 + q * 300, seat - 160 + i * 50], [440 + q * 1800, seat - 160 + i * 50]], `rgba(255,255,255,${clamp(.8 - q)})`, 9); if (q > .25) text('?', 760, 600, 130, '#fff', INK, 26, { rot: .1 }); }
    longArm();
  }));
  if (dark) vignette(.75 * clamp(dark * 1.4));
  P.stamp('VEC Č. 1', 540, 330, 150, '#e02b3c', S(t, k.s('o1'), k.s('o1') + .3) * (t < k.s('o2') + .2 ? 1 : 0));
  if (t > sees && t < sees + .5) { flash(t, sees, .14, '#e8f0ff'); flash(t, sees + .2, .16, '#e8f0ff'); }
  if (t > a4 && t < a5 - .1) text('NEHÝB SA', 540, 330, 120, '#ff4d5e', INK, 26, { max: 900 });
}
// ================= KITCHEN DIMENSION
function vortex(x, y, R, t, cols = ['#8a4dff', '#ff4dd2', '#3dd9ff', '#ffd93b']) { circ(x, y, R, '#170a3a', null); for (let j = 0; j < 12; j++) { c.beginPath(); for (let i = 0; i <= 30; i++) { const r = R * i / 30, q = j * TAU / 12 + t * 2.4 - i * .13; c.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r); } for (let i = 30; i >= 0; i--) { const r = R * i / 30, q = (j + .55) * TAU / 12 + t * 2.4 - i * .13; c.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r); } c.fillStyle = cols[j % 4]; c.globalAlpha = .85; c.fill(); c.globalAlpha = 1; } c.fillStyle = rg(x, y, 0, R * .5, [0, '#fff'], [.3, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']); c.fillRect(x - R, y - R, 2 * R, 2 * R); }
function kitchen(t, o = {}) {
  bg('kitchen', 2, () => {
    c.fillStyle = '#e9dfb9'; c.fillRect(0, 0, W, 1150); for (let i = 0; i < 13; i++) for (let j = 0; j < 14; j++) { const x = i * 88 - 20, y = j * 88 - 20; rr(x, y, 82, 82, 6, (i + j) % 2 ? '#e4d7a4' : '#d3e0b4', '#a59a6a', 3); if ((i * 3 + j) % 4 === 0) for (let q = 0; q < 5; q++) ell(x + 41 + Math.cos(q * TAU / 5) * 15, y + 41 + Math.sin(q * TAU / 5) * 15, 11, 11, '#d9772f', null); }
    c.fillStyle = '#6d4a86'; c.fillRect(0, 1150, W, 800); for (let i = -1; i < 9; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) poly([[540 + (i * 150 - 540) * (1 + j * .12), 1150 + j * 110], [540 + ((i + 1) * 150 - 540) * (1 + j * .12), 1150 + j * 110], [540 + ((i + 1) * 150 - 540) * (1 + (j + 1) * .12), 1260 + j * 110], [540 + (i * 150 - 540) * (1 + (j + 1) * .12), 1260 + j * 110]], '#8a63a6', null); line([[0, 1150], [W, 1150]], INK, 9);
    for (let i = 0; i < 2; i++) { rr(-20 + i * 190, 130, 180, 300, 6, '#c7773a', INK, 9); rr(i * 190, 152, 140, 256, 4, '#d98a4a', INK, 5); circ(130 + i * 190 - (i ? 100 : 0), 370, 9, '#ffe08a', INK, 5); }
    rr(400, 150, 300, 340, 8, '#fff', INK, 10);
    rr(-20, 560, 270, 620, 26, '#e9f3ee', INK, 10); line([[-20, 760], [250, 760]], INK, 7); rr(210, 620, 16, 90, 6, '#9aa0b2', INK, 5); rr(210, 800, 16, 130, 6, '#9aa0b2', INK, 5); circ(60, 830, 20, '#e2475f', INK, 5); rr(90, 870, 70, 56, 3, '#fff3a0', INK, 5); rr(40, 640, 100, 60, 3, '#fff', INK, 4); poly([[44, 690], [70, 660], [90, 680], [110, 652], [134, 690]], '#5fb06a', null);
    rr(280, 900, 320, 260, 4, '#c7773a', INK, 10); rr(262, 870, 356, 40, 8, '#8d93a6', INK, 9); rr(300, 940, 130, 200, 4, '#d98a4a', INK, 6); rr(448, 940, 130, 200, 4, '#d98a4a', INK, 6);
    rr(640, 890, 400, 290, 10, '#f2f2f6', INK, 10); rr(640, 860, 400, 46, 6, '#3a3a48', INK, 9); rr(690, 980, 300, 160, 10, '#2a2436', INK, 8); for (let i = 0; i < 5; i++) circ(690 + i * 74, 938, 15, '#c9ceda', INK, 5); for (const x of [740, 930]) for (let i = 0; i < 6; i++) poly([[x - 66 + i * 24, 862], [x - 56 + i * 24, 834], [x - 46 + i * 24, 862]], '#4db8ff', null);
    rr(620, 330, 430, 100, 8, '#8d93a6', INK, 9); poly([[640, 430], [1030, 430], [990, 500], [690, 500]], '#6c7186', INK, 8);
  });
  clip(p => p.rect(412, 162, 276, 316), () => { c.fillStyle = '#120a38'; c.fillRect(400, 150, 300, 340); vortex(560, 330, 210, t * .35, ['#8a4dff', '#3a2a9a', '#ff4dd2', '#241a6a']); circ(470, 250, 34, '#ffb35c', INK, 5); ell(470, 250, 58, 12, null, '#ffe08a', 7, -.3); for (let i = 0; i < 16; i++) circ(415 + rnd(i) * 270, 165 + rnd(i + 5) * 310, 3, '#fff', null); }); line([[550, 162], [550, 478]], '#fff', 12); line([[412, 320], [688, 320]], '#fff', 12);
  c.save(); c.globalAlpha = .16 + .05 * Math.sin(t * 2); c.fillStyle = lg(0, 0, W, H, [0, '#8a4dff'], [.5, '#3dffb0'], [1, '#ff4dd2']); c.fillRect(-200, -200, W + 400, H + 400); c.restore();
}
function floaters(t) { const F = [[150, 520, () => { line([[0, -60], [0, 40]], INK, 22); line([[0, -60], [0, 40]], '#d9dde7', 10); ell(0, 62, 26, 36, '#d9dde7', INK, 7); }], [330, 700, () => { curve([[-60, 0], [-40, -44], [20, -50], [64, -10], [50, 40], [-10, 52], [-56, 34]], '#fff', INK, 7); circ(2, 0, 23, '#ffc629', INK, 6); }], [900, 230, () => { ell(0, 0, 66, 32, '#7fc4d9', INK, 7); poly([[56, 0], [100, -30], [100, 30]], '#7fc4d9', INK, 7); circ(-34, -6, 8, '#fff', INK, 5); }], [250, 270, () => P.phone ? rr(-34, -34, 68, 68, 10, '#c98a3f', INK, 7) || rr(-24, -24, 48, 48, 6, '#f3d29a', null) : 0], [720, 640, () => can(0, .55)], [470, 620, () => { rr(-32, -30, 64, 66, 10, '#e2475f', INK, 7); shape(p => p.arc(42, 2, 18, -1.4, 1.4), null, INK, 9); }]]; F.forEach(([x, y, f], i) => at(x + Math.sin(t * .8 + i * 2) * 30, y + Math.cos(t * 1.1 + i) * 34, 1, Math.sin(t * .7 + i * 3) * .6 + i, f)); }
export function can(open = 1, s = 1, eyes = 0, t = 0) { at(0, 0, s, 0, () => { if (open) at(118, -84, 1, .55, () => { ell(0, -60, 26, 100, '#d9dde7', INK, 8); ell(4, -60, 14, 78, '#b4bac8', null); line([[-4, -130], [10, -150]], INK, 9); }); rr(-130, -70, 260, 130, 26, lg(-130, 0, 130, 0, [0, '#b98a2a'], [.3, '#ffe08a'], [1, '#a8791f']), INK, 10); rr(-130, -34, 260, 70, 0, '#d1283a', INK, 7); text('PAŠTÉKA', 0, 3, 46, '#fff', INK, 10); ell(0, -70, 131, 32, '#d9dde7', INK, 9); if (open) { ell(0, -70, 110, 23, '#a5705c', INK, 6); curve([[-70, -74], [-30, -88], [20, -80], [60, -86], [80, -68], [0, -58]], '#c08a74', null); } if (eyes) for (const q of [-1, 1]) { ell(q * 34, -98, 24, 28 * eyes, '#fff', INK, 7); circ(q * 34, -96, 8, INK, null); } }); }
function tentacle(x, y, L, t, col = '#7fae2a', w = 34) { const pts = []; for (let i = 0; i <= 14; i++) { const q = i / 14; pts.push([x + Math.sin(t * 5 + q * 5) * 46 * q + q * 30, y - L * q]); } shape(p => pts.forEach((v, i) => i ? p.lineTo(...v) : p.moveTo(...v)), null, INK, w + 14); shape(p => pts.forEach((v, i) => i ? p.lineTo(...v) : p.moveTo(...v)), null, col, w); pts.forEach((v, i) => { if (i % 3 === 1) circ(v[0] + 8, v[1], 6, '#d7f07a', null); }); return pts.at(-1); }
export function kuchyna(k) {
  const { t } = k, a2 = k.s('k2'), a3 = k.s('k3'), a4 = k.s('k4'), a5 = k.s('k5'), a6 = k.s('k6');
  if (t < a2 - .1) {
    const q = seg(t, 0, a2 - .1), z = lerp(1, 1.5, ei(q));
    shake(t, q * 14, () => cam(540, 800, z, Math.sin(t * 2) * .03 * q, () => {
      fillAll('#1c1030'); poly([[-200, 1250], [W + 200, 1250], [W + 200, 2300], [-200, 2300]], '#3a2246', INK, 9); c.save(); c.globalAlpha = .5; poly([[330, 1250], [750, 1250], [1200, 2200], [-120, 2200]], '#a06aff', null); c.restore();
      rays(540, 760, 1500, 12, t * .8, '#c08aff', .3); rr(280, 280, 520, 980, 10, '#7a4a26', INK, 12); clip(p => p.rect(320, 320, 440, 940), () => vortex(540, 780, 640, t)); rr(320, 320, 440, 940, 4, null, INK, 9);
      poly([[320, 320], [150, 250], [150, 1390], [320, 1260]], '#9a6236', INK, 10); circ(182, 830, 15, '#ffd93b', INK, 6);
      const en = S(t, k.s('k1') + .9, a2 - .1, ei); at(lerp(300, 540, S(t, 0, k.s('k1') + .8)), lerp(1500, 1360, S(t, 0, k.s('k1') + .8)) - en * 560, 1, en * 9, () => { const s = lerp(1.2, .02, en); C.stick({ s, y: en * 200 * s, sqx: 1 - en * .3, ...(en > 0 ? { hL: [-110, -90], hR: [110, -90], fL: [-80, -20], fR: [80, -20] } : walk(t * 9)), f: { eyes: en > 0 ? 'wide' : 'open', mouth: en > 0 ? 'scream' : 'o', open: 1, look: [.5, -.5] } }); });
      for (let i = 0; i < 18; i++) { const p = (t * .8 + rnd(i)) % 1, q2 = i * 2.4 + t; circ(540 + Math.cos(q2) * 620 * (1 - p), 780 + Math.sin(q2) * 620 * (1 - p), 9 * (1 - p) + 2, ['#ffd93b', '#ff4dd2', '#3dd9ff'][i % 3], null); }
    })); big('INÁ DIMENZIA', 540, 190, 110, '#c9a6ff', { s: S(t, k.s('k1') + 1.1, k.s('k1') + 1.4, back), max: 900 }); vignette(.5); flash(t, a2 - .3, .5); return;
  }
  let cx = 540, cy = 960, z = 1.04;
  if (t > a3) { const q = S(t, a3 + .3, a3 + 1.5); cx = lerp(540, 800, q); cy = lerp(960, 760, q); z = lerp(1.04, 1.9, q); }
  const lidUp = t > a3 && t < k.e('k4') + .5 ? (t < a4 ? 22 + 18 * noise(t * 14) + S(t, a3 + 1.4, a3 + 2.0) * 95 : lerp(120, 190, S(t, a4, a4 + .3))) : Math.max(0, noise(t * 14) * 16), slam = t > k.e('k4') + .5;
  if (t > a5) { cx = 540; cy = 960; z = 1.04; }
  const rev = S(t, a2 - .1, a2 + .3, eo);
  shake(t, (t < a2 + .5 ? 22 * (1 - rev) + 6 : 0) + (slam && t < k.e('k4') + .7 ? 14 : 0) + (t > a6 ? 5 : 0), () => cam(cx, cy, z * lerp(1.6, 1, rev), Math.sin(t * .9) * .018, () => {
    kitchen(t); floaters(t);
    at(835, 850, .92, 0, () => {
      c.save(); c.globalAlpha = .5; for (let i = 0; i < 5; i++) { const q = (t * .5 + i / 5) % 1; circ(Math.sin(i * 3 + q * 6) * 60, -170 - q * 300, 26 + q * 46, `rgba(150,220,60,${.5 * (1 - q)})`, null); } c.restore();
      if (t > a3 + 1.2 && !slam) { const u = S(t, a3 + 1.4, a3 + 2.1, back); clip(p => p.rect(-400, -700, 800, 552), () => { const e = tentacle(-50, -110, 40 + 200 * u, t); if (t > a4 + .1) at(e[0], e[1], 1, Math.sin(t * 5) * .15, () => { rr(-84, -100, 168, 84, 8, '#fff', INK, 8); text('AHOJ', 0, -57, 52, '#e02b3c', null); }); for (const s of [-1, 1]) { const ey = -150 - 44 * u; circ(50 + s * 32, ey, 34, '#fff8c0', INK, 8); circ(50 + s * 32 + Math.sin(t * 2) * 10, ey + 2, 13, '#c0101f', INK, 5); } }); }
      P.pot(t); P.potLid(slam ? 0 : 175 * clamp((lidUp - 40) / 60), -152 - (slam ? 0 : lidUp * (lidUp > 60 ? .7 : 1)), slam ? 0 : .95 * clamp((lidUp - 40) / 60) + noise(t * 12, 3) * .08);
    });
    if (t > a5) {
      poly([[-60, 1330], [W + 60, 1330], [W + 160, 2100], [-160, 2100]], '#d1283a', INK, 10); clip(p => p.rect(-160, 1334, W + 320, 900), () => { for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-100 + i * 90, 1334, 45, 900); c.fillRect(-160, 1334 + i * 90, W + 320, 45); } });
      const bad = t > k.words('k5')[4].t; C.stick({ x: 400, y: 1520, s: 1.35, hL: [-70, 60 + (t > a6 ? Math.sin(t * 22) * 22 : 0)], hR: [80, 60 + (t > a6 ? Math.cos(t * 22) * 22 : 0)], noLegs: 1, holdL: () => fork(), hold: () => spoon(), f: { eyes: bad ? 'wide' : 'happy', mouth: bad ? 'o' : 'tongue', cheek: bad ? 0 : '#ff8fa3', brow: bad ? -.8 : undefined, look: [.6, .4], sweat: bad ? t : 0 } });
      if (t < a6) at(740, 520, S(t, a5 + .1, a5 + .4, back), 0, () => { for (const q of [[-190, 330, 20], [-160, 270, 30], [-120, 200, 42]]) circ(q[0], q[1], q[2], '#fff', INK, 9); curve([[-240, 40], [-250, -100], [-120, -190], [60, -200], [220, -130], [260, 30], [150, 150], [-60, 170], [-200, 130]], '#fff', INK, 10); at(-90, 20, 1.1, 0, () => { curve([[-70, 0], [-50, -44], [20, -50], [64, -10], [50, 40], [-10, 52], [-56, 34]], '#fdfdfd', INK, 7); circ(0, 0, 24, '#ffc629', INK, 6); }); at(80, 50, 1.2, .1, () => curve([[-80, 30], [-60, -30], [0, -56], [62, -26], [84, 34], [40, 14], [0, 2], [-40, 14]], '#e09a45', INK, 8)); at(80, -90, 1, 0, () => { rr(-36, -30, 72, 64, 12, '#6db6e8', INK, 7); shape(p => p.arc(46, 2, 17, -1.4, 1.4), null, INK, 9); for (const i of [-1, 1]) curve([[i * 14, -44], [i * 14 + 10, -62], [i * 14 - 6, -80], [i * 14 + 6, -100]], null, '#9aa0b2', 6, false); }); if (bad) { line([[-210, -160], [220, 130]], INK, 48); line([[-210, -160], [220, 130]], '#e02b3c', 30); line([[220, -160], [-210, 130]], INK, 48); line([[220, -160], [-210, 130]], '#e02b3c', 30); } });
      if (t > a6) { const q = S(t, k.words('k6')[3].t - .2, k.words('k6')[3].t + .25, back); at(lerp(1400, 700, q), 1450, 1.0, (1 - q) * .5, () => bowl(t, 1)); at(800, 430, 1.25, 0, () => { circ(0, 0, 120, '#fff', INK, 14); for (let i = 0; i < 12; i++) line([[Math.cos(i * TAU / 12) * 92, Math.sin(i * TAU / 12) * 92], [Math.cos(i * TAU / 12) * 104, Math.sin(i * TAU / 12) * 104]], INK, 8); at(0, 0, 1, t * 14, () => line([[0, 0], [0, -82]], INK, 11)); at(0, 0, 1, t * 2, () => line([[0, 0], [0, -56]], '#e02b3c', 13)); circ(0, 0, 12, INK, null); }); }
    }
  }));
  if (t < a3) big('KUCHYŇA', 540, 660, 220, '#ffd93b', { s: elastic(seg(t, a2, a2 + .9)), rot: -.05, max: 1010 });
  if (t > a4 && t < k.e('k4') + .5) at(200, 1640, 1, 0, () => C.stick({ s: 2.1, y: 160, noLegs: 1, hx: noise(t * 20) * 4, hL: [-50, 90], hR: [60, -120], f: { eyes: 'wide', mouth: 'wobble', brow: -1, sweat: t, look: [.8, -.7] } }));
  if (t > k.e('k4') + .1 && t < k.e('k4') + .7) big('GRRRG', 700, 330, 130, '#a6e22e', { s: S(t, k.e('k4') + .1, k.e('k4') + .25, back), rot: .1, side: '#3f5a1c' });
  if (t > k.words('k5')[4].t && t < a6) { const b = Math.floor(t * 6) % 2; at(300, 400, S(t, k.words('k5')[4].t, k.words('k5')[4].t + .2, back), -.06, () => { poly([[0, -170], [170, 130], [-170, 130]], b ? '#ffd93b' : '#fff', INK, 16); text('!', 0, 40, 210, '#e02b3c', INK, 14, { font: 'PopB' }); }); }
  if (t > a6) { const b = Math.floor(t * 5) % 2; rr(40, 110, 1000, 110, 20, b ? '#e02b3c' : '#8c0c20', INK, 11); text('ODCHOD DO PRIEVIDZE: 20 MIN', 540, 168, 54, '#fff', null, 0, { max: 940 }); }
  vignette(.3); flash(t, a2 - .1, .3);
}
const spoon = (s = 1) => at(0, 0, s, .2, () => { line([[0, 30], [0, -70]], INK, 20); line([[0, 30], [0, -70]], '#d9dde7', 8); ell(0, -96, 22, 32, '#d9dde7', INK, 7); });
const fork = (s = 1) => at(0, 0, s, -.2, () => { line([[0, 30], [0, -70]], INK, 20); line([[0, 30], [0, -70]], '#d9dde7', 8); for (const i of [-1, 0, 1]) { line([[i * 14, -70], [i * 14, -122]], INK, 15); } line([[-14, -72], [14, -72]], INK, 16); for (const i of [-1, 0, 1]) line([[i * 14, -72], [i * 14, -120]], '#d9dde7', 6); });
// ================= THE SOUP
function soupStuff(t, look = [0, 0], blink = 0) {
  c.fillStyle = rg(0, -20, 20, 420, [0, '#93a62c'], [.6, '#66781c'], [1, '#3d4a12']); c.fillRect(-700, -600, 1400, 1300);
  for (let i = 0; i < 9; i++) curve([[-340 + rnd(i) * 640, -90 + rnd(i + 3) * 180], [-300 + rnd(i) * 640, -110 + rnd(i + 3) * 180], [-250 + rnd(i) * 640, -84 + rnd(i + 3) * 180], [-300 + rnd(i) * 640, -66 + rnd(i + 3) * 180]], i % 2 ? '#4c5a14' : '#a9bb4a', null);
  for (let i = 0; i < 12; i++) { const q = (t * (.5 + rnd(i) * .6) + rnd(i + 2)) % 1, x = -340 + rnd(i + 5) * 680, y = -90 + rnd(i + 8) * 190, r = 26 * q * (1 + rnd(i)); q < .92 ? (ell(x, y, r, r * .72, 'rgba(190,210,80,.9)', INK, 5), ell(x - r * .3, y - r * .3, r * .22, r * .15, '#fff', null)) : circ(x, y, r * 1.4, null, '#d7f07a', 5); }
  at(-250, 26 + Math.sin(t * 2) * 5, 1, -.35, () => { shape(p => { p.moveTo(-54, -44); p.lineTo(-10, -44); p.lineTo(-8, 4); p.quadraticCurveTo(54, 6, 56, 34); p.quadraticCurveTo(10, 50, -40, 38); p.quadraticCurveTo(-58, 26, -54, -44); }, '#e9e4d2', INK, 8); line([[-52, -28], [-10, -28]], '#e02b3c', 9); circ(24, 24, 8, '#66781c', INK, 5); });
  at(240, 40 + Math.sin(t * 2.3) * 5, 1, .3, () => { line([[-70, 0], [50, 0]], INK, 18); line([[-70, 0], [50, 0]], '#fff4dc', 8); for (let i = 0; i < 5; i++) { line([[-44 + i * 20, -24], [-36 + i * 20, 0], [-44 + i * 20, 24]], INK, 13); line([[-44 + i * 20, -24], [-36 + i * 20, 0], [-44 + i * 20, 24]], '#fff4dc', 5); } poly([[50, -24], [96, 0], [50, 24]], '#fff4dc', INK, 7); circ(66, -4, 5, INK, null); });
  for (let i = 0; i < 4; i++) shape(p => { p.moveTo(90 + i * 24, -70); p.bezierCurveTo(130 + i * 20, -120, 180 + i * 10, -30, 210 + i * 12, -90 + Math.sin(t * 3 + i) * 10); }, null, '#241a10', 4);
  at(-110, 74, 1, .5, () => { rr(-36, -16, 72, 32, 12, '#e8b48c', INK, 6); rr(-12, -14, 24, 28, 2, '#f6d3b4', null); });
  for (const s of [-1, 1]) { const y = -22 + Math.sin(t * 2 + s) * 5; circ(s * 74, y, 58, '#fffbe6', INK, 9); circ(s * 74 + look[0] * 22, y + look[1] * 18, 25, '#c05a1a', INK, 6); circ(s * 74 + look[0] * 22, y + look[1] * 18, 12, INK, null); line([[s * 74 - 46, y - 24], [s * 74 - 30, y - 10]], '#e02b3c', 4); line([[s * 74 + 46, y + 18], [s * 74 + 28, y + 10]], '#e02b3c', 4); if (blink) clip(p => p.rect(s * 74 - 70, y - 70, 140, 140 * blink), () => circ(s * 74, y, 60, '#7d8f22', INK, 9)); }
}
function bowl(t, full = 1, look = [0, 0], s = 1, blink = 0) {
  at(0, 0, s, 0, () => { ell(0, 176, 250, 26, 'rgba(20,8,50,.35)', null); shape(p => { p.moveTo(-330, -20); p.bezierCurveTo(-320, 120, -180, 180, -110, 180); p.lineTo(110, 180); p.bezierCurveTo(180, 180, 320, 120, 330, -20); p.closePath(); }, lg(-330, 0, 330, 0, [0, '#cfd9ea'], [.35, '#fff'], [1, '#a9b6cf']), INK, 12); for (let i = -3; i <= 3; i++) at(i * 82, 70 - Math.abs(i) * 8, 1, 0, () => { circ(0, 0, 17, '#2456b8', null); for (let q = 0; q < 5; q++) circ(Math.cos(q * TAU / 5) * 20, Math.sin(q * TAU / 5) * 20, 9, '#2456b8', null); circ(0, 0, 8, '#ffd93b', null); });
    ell(0, -20, 332, 104, '#eef3fb', INK, 12); clip(p => p.ellipse(0, -14, 296, 84, 0, 0, TAU), () => { if (full > .05) at(0, (1 - full) * 80, [.86, .66], 0, () => soupStuff(t, look, blink)); else { c.fillStyle = '#d8e0ee'; c.fillRect(-400, -200, 800, 400); curve([[-120, 10], [-60, -10], [20, 6], [80, 30], [-20, 40]], '#8a9a2c', null); } }); ell(0, -14, 296, 84, null, INK, 7);
    if (full > .05) for (let i = 0; i < 3; i++) curve([[-120 + i * 120, -130], [-90 + i * 120 + Math.sin(t * 3 + i) * 26, -180], [-140 + i * 120 + Math.sin(t * 3 + i) * 26, -240], [-110 + i * 120, -300]], null, 'rgba(166,226,46,.65)', 15, false); });
}
function table2(y, t) { kitchen(t); c.fillStyle = 'rgba(20,8,50,.35)'; c.fillRect(-300, -300, 1700, 2600); poly([[-300, y], [W + 300, y], [W + 300, 2400], [-300, 2400]], '#e8c04a', INK, 11); clip(p => p.rect(-300, y + 5, 1700, 1500), () => { for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { const x = -60 + i * 150 + (j % 2) * 75, yy = y + 70 + j * 110; circ(x, yy, 22, '#e2574a', null); for (let q = 0; q < 5; q++) circ(x + Math.cos(q * TAU / 5) * 26, yy + Math.sin(q * TAU / 5) * 26, 13, '#fff', null); } }); }
export function polievka(k) {
  const { t } = k, a1 = k.s('p1'), e1 = k.e('p1'), mid = k.words('p1')[4].t, a2 = k.s('p2'), a3 = k.s('p3'), e3 = k.e('p3'), a4 = k.s('p4'), eat = e1 + 1.0;
  if (t < eat) { // western stand-off, split screen
    const sp = S(t, mid - .05, mid + .25), tight = S(t, e1 + .1, eat - .1, eio);
    clip(p => p.rect(0, 0, W, lerp(H, 800, sp)), () => cam(540, lerp(960, 1290, sp), 1, 0, () => { fillAll(lg(0, 0, 0, H, [0, '#ff9a4d'], [1, '#e2475f'])); rays(540, 960, 1500, 16, t * .1, '#fff', .12); C.stick({ x: 540, y: 1730 + tight * 60, s: 2.6 + tight * .5, noLegs: 1, hL: [-60, 100], hR: [60, 100], f: { eyes: 'half', lid: .28 + tight * .15, mouth: 'flat', brow: .7, look: [0, .7], sweat: t * .6 } }); }));
    if (sp > 0) { clip(p => p.rect(0, 800, W, H), () => at(540, lerp(2300, 1160, sp), 2.0 + tight * .25, 0, () => { c.fillStyle = '#3d4a12'; c.fillRect(-600, -400, 1200, 900); soupStuff(t, [0, -.8], t % 2.1 > 1.95 ? .6 : 0); })); c.fillStyle = INK; c.fillRect(0, lerp(H, 790, sp), W, 20); }
    c.fillStyle = INK; c.fillRect(0, 0, W, 90); if (t > e1 + .2) big('VS', 540, 800, 210, '#ffd93b', { s: S(t, e1 + .2, e1 + .4, back), rot: -.08 }); return;
  }
  if (t < a2) {
    const q = t - eat, D = a2 - eat, up = S(q, .15, .5, back) * (1 - S(q, D - .75, D - .5)), full = 1 - S(q, .55, D - .8, x => x), dn = q > D - .6;
    shake(t, up ? 7 : 0, () => cam(540, 960, 1.05, 0, () => { table2(1240, t); const g = S(q, .5, D - .6, x => x); C.stick({ x: 540, y: 1390, s: 1.75, noLegs: 1, col: dn ? '#b9dc7a' : `rgb(${lerp(255, 200, g)},${lerp(255, 226, g)},${lerp(255, 140, g)})`, belly: 10 + g * 72, tilt: -.1 * up, hL: [-100, lerp(60, -30, up)], hR: [100, lerp(60, -30, up)], f: dn ? { eyes: 'spiral', spin: t * 8, mouth: 'wobble', brow: -1 } : { eyes: 'closed', mouth: 'o', open: 1.5 } });
      at(540, lerp(1330, 960, up), lerp(1, .86, up), up * .02 * Math.sin(t * 30), () => bowl(t, full, [0, -.5])); if (up > .8) for (let i = 0; i < 8; i++) { const p = (t * 1.6 + rnd(i)) % 1; circ(540 + (rnd(i + 3) - .5) * 420, 960 + p * 330, 13 * (1 - p) + 5, '#8a9a2c', INK, 5); } }));
    if (up > .5) big(['SRRRK', 'GLG', 'SRRRK', 'GLG GLG'][Math.floor(q * 3) % 4], 540 + (Math.floor(q * 3) % 2 ? 200 : -200), 330, 130, '#a6e22e', { rot: noise(Math.floor(q * 3)) * .2, side: '#3f5a1c' });
    if (dn) big('BLEEE', 540, 320, 160, '#a6e22e', { s: S(q, D - .6, D - .45, back), side: '#3f5a1c' }); vignette(.3); return;
  }
  if (t < e3 + .12) { // triumph
    const up = S(t, a3 + .3, e3 + .1, x => x), brk = k.words('p3')[2].t, br = S(t, brk, brk + .7, eo);
    fillAll(lg(0, 0, 0, H, [0, '#fff6c9'], [.5, '#ffd36a'], [1, '#ff9f45'])); rays(540, 800, 1700, 18, t * .35, '#fff', .55); P.cloud(180, 1500, 1.6); P.cloud(880, 1580, 1.8); P.cloud(540, 1720, 2.4);
    const y = 1330 - up * 170 + Math.sin(t * 3) * 10; if (t > a3) at(540, y - 330, 1, 0, () => { const f = Math.sin(t * 9) * .25; for (const s of [-1, 1]) at(0, 0, [s * S(t, a3 + .3, a3 + .7, back), 1], f, () => curve([[20, 30], [90, -90], [230, -190], [390, -210], [350, -130], [370, -90], [300, -50], [300, 0], [220, 20], [200, 70], [110, 70]], '#fff', INK, 10)); });
    C.stick({ x: 540, y, s: 1.55, belly: 46, hL: [-104, -92 + Math.sin(t * 12) * 8], hR: [104, -92 - Math.sin(t * 12) * 8], f: { eyes: 'happy', mouth: 'grin', cheek: '#ff8fa3' } }); if (t > a3 + .3) ell(540, y - 685, 82, 20, null, INK, 24), ell(540, y - 685, 82, 20, null, '#ffd93b', 12);
    if (t > a3 && br < 1) for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const q = i / 8; at(540 + s * lerp(560, 40, q) + s * br * (200 + rnd(i) * 400), lerp(700, 1050, q) + br * br * 500 * rnd(i + 4) - br * 200 * rnd(i), 1, s * .5 + br * 6 * (rnd(i) - .5), () => { ell(0, 0, 42, 25, null, INK, 28); ell(0, 0, 42, 25, null, '#8d93a6', 14); }); }
    confetti(t - a2, 110); if (t < a3) { big('GRATULUJEM!', 540, 300, 170, '#fff', { s: S(t, a2 + .3, a2 + .6, back), max: 1000, side: '#e2475f' }); } else if (t > brk) big('KLIATBY ZLOMENÉ', 540, 270, 130, '#fff', { s: S(t, brk, brk + .25, back), max: 980 });
    flash(t, a2, .35); return;
  }
  // record scratch -> second course
  const q = t - e3 - .12, b = .5 + .5 * Math.sin(t * 11); fillAll(`rgb(${40 + b * 70},8,30)`); if (t > a4) rays(540, 760, 1700, 2, t * 3, '#ff4d5e', .5);
  const sh = S(t, a4 + .5, k.D - .2, eio); ell(540, 1500, 380 + sh * 100, 60, 'rgba(0,0,0,.5)', null);
  shake(t, t > a4 ? 7 : 0, () => { C.stick({ x: 540, y: 1480, s: 1.75, belly: 46, sqy: q < .12 ? .8 : 1, hL: [-60, 118], hR: [60, 118], f: { eyes: 'wide', mouth: t > a4 ? 'scream' : 'flat', open: b, brow: -1, look: [0, t > a4 ? -1 : 0], sweat: t * 1.5 } }); });
  if (t > a4) { at(540, lerp(-420, 270, sh), 1, 0, () => { ell(0, 0, 470, 120, '#e8edf6', INK, 13); ell(0, -10, 380, 84, '#c9d3e4', INK, 7); }); const w = k.words('p4'); if (t > w[5].t) big('DRUHÉ!', 540, 800, 240, '#ffd93b', { s: lerp(3, 1, S(t, w[5].t, w[5].t + .2, eo)), rot: -.06, side: '#e02b3c' }); }
  if (q < .3) { c.save(); c.globalAlpha = .5; c.fillStyle = '#fff'; for (let i = 0; i < 12; i++) c.fillRect(0, rnd(i + Math.floor(t * 30)) * H, W, 8); c.restore(); } vignette(.5);
}
// ================= SECOND COURSE: RICE
const grain = (x, y, r, s = 1) => ell(x, y, 13 * s, 6 * s, '#fff', '#b9b29a', 2.5, r);
function riceMountain(w, h, t, seed = 0) { // origin = plate centre
  const pk = [[-w, 0], [-w * .8, -h * .22], [-w * .62, -h * .3], [-w * .44, -h * .55], [-w * .3, -h * .6], [-w * .1, -h * .96], [w * .04, -h], [w * .16, -h * .88], [w * .3, -h * .62], [w * .5, -h * .5], [w * .66, -h * .26], [w * .88, -h * .16], [w, 0]];
  shape(p => { p.moveTo(-w, 0); for (let i = 1; i < pk.length; i++) { const m = [(pk[i - 1][0] + pk[i][0]) / 2, (pk[i - 1][1] + pk[i][1]) / 2]; p.quadraticCurveTo(pk[i - 1][0], pk[i - 1][1], ...m); } p.lineTo(w, 0); p.quadraticCurveTo(0, 60, -w, 0); }, lg(-w, 0, w, 0, [0, '#fffdf4'], [.5, '#f4efdd'], [1, '#d5ccb0']), INK, 11);
  clip(p => { p.moveTo(-w, 0); for (let i = 1; i < pk.length; i++) { const m = [(pk[i - 1][0] + pk[i][0]) / 2, (pk[i - 1][1] + pk[i][1]) / 2]; p.quadraticCurveTo(pk[i - 1][0], pk[i - 1][1], ...m); } p.lineTo(w, 0); p.quadraticCurveTo(0, 60, -w, 0); }, () => { for (let i = 0; i < 330; i++) { const y = -h * Math.pow(rnd(i + seed), 1.5), ww = w * (1 - Math.pow(-y / h, .8)) + 30; grain((rnd(i + 400) * 2 - 1) * ww, y + 14, rnd(i + 900) * 3); } });
}
const plate = (w = 460) => { ell(0, 26, w * 1.02, 60, 'rgba(20,8,50,.35)', null); ell(0, 0, w, 82, '#f4f7fc', INK, 12); ell(0, -6, w * .84, 60, '#dfe6f1', '#2456b8', 7); };
const steak = s => at(0, 0, s, 0, () => { curve([[-60, 8], [-54, -28], [-10, -40], [44, -30], [62, 4], [30, 24], [-30, 26]], '#8a4526', INK, 9); curve([[-36, -10], [-10, -24], [20, -18], [-6, -8]], '#b4683f', null); line([[-20, 10], [10, 4]], '#5a2a14', 5); });
const label = (s, x, y, tx, ty, col, k) => { if (k <= 0) return; line([[x, y], [lerp(x, tx, k), lerp(y, ty, k)]], INK, 20); line([[x, y], [lerp(x, tx, k), lerp(y, ty, k)]], col, 9); circ(lerp(x, tx, k), lerp(y, ty, k), 12, col, INK, 6); at(x, y, k, 0, () => { c.font = '62px PopX'; const w = c.measureText(s).width; rr(-w / 2 - 26, -50, w + 52, 100, 22, INK, null); rr(-w / 2 - 18, -42, w + 36, 84, 16, col, null); text(s, 0, 3, 62, INK, null); }); };
function boss(t, s = 1, ang = 0) { at(0, 0, s, ang, () => { curve([[-170, 60], [-200, -40], [-150, -150], [-40, -200], [70, -190], [170, -130], [200, 0], [160, 110], [40, 150], [-90, 140]], '#d9d08f', INK, 13); clip(p => p.ellipse(0, -20, 178, 158, 0, 0, TAU), () => { for (let i = 0; i < 150; i++) ell((rnd(i) * 2 - 1) * 190, -20 + (rnd(i + 60) * 2 - 1) * 165, 17, 8, ['#efe8b0', '#c9c070', '#b4b85a', '#efe8b0'][i % 4], '#8a8238', 2.5, rnd(i + 20) * 3); for (let i = 0; i < 6; i++) curve([[-130 + i * 50, 60], [-110 + i * 50, 50], [-104 + i * 50, 110 + rnd(i) * 40], [-118 + i * 50, 130 + rnd(i) * 40]], '#8fae2a', '#4c5a14', 4); }); for (let i = 0; i < 5; i++) shape(p => { p.moveTo(-60 + i * 34, -186); p.quadraticCurveTo(-80 + i * 40, -240, -50 + i * 34 + Math.sin(t * 5 + i) * 14, -262); }, null, '#3a2a18', 6); circ(120, -110, 24, '#7fae2a', INK, 6); circ(-140, 40, 18, '#7fae2a', INK, 6); at(0, -20, 1, 0, () => C.face(150, { eyes: 'angry', brow: 1, browW: 1.8, mouth: 'teeth', mw: 1.2, look: [0, .3], eyeCol: '#ffe08a', lidCol: '#c9c070' }, '#d9d08f')); C.flies(0, -80, t, 4, 230); }); }
export function ryza(k) {
  const { t } = k, a1 = k.s('r1'), a2 = k.s('r2'), a3 = k.s('r3'), e3 = k.e('r3'), a4 = k.s('r4');
  if (t < a2) {
    const w = k.words('r1'), rice = w[3].t; const z = lerp(2.6, 1, S(t, rice - .15, rice + .45, eio));
    cam(lerp(810, 540, S(t, rice - .15, rice + .45, eio)), lerp(1210, 960, S(t, rice - .15, rice + .45, eio)), z, 0, () => { kitchen(t); c.fillStyle = 'rgba(20,8,50,.3)'; c.fillRect(-300, -300, 1700, 2600); poly([[-300, 1230], [1400, 1230], [1400, 2400], [-300, 2400]], '#e8c04a', INK, 11); at(560, 1290, 1.06, 0, () => { plate(470); at(-60, -14, 1, 0, () => riceMountain(330, 960, t)); at(236, -18, .62, 0, () => steak(1)); });
      line([[506, 285], [506, 180]], INK, 13); poly([[512, 180], [592, 204], [512, 230]], '#e02b3c', INK, 7); P.cloud(300, 560, .8, .9); P.cloud(760, 470, .7, .9); C.stick({ x: 130, y: 1420, s: .62, hL: [-60, 90], hR: [70, -60], hold: () => fork(), f: { eyes: 'wide', mouth: 'o', open: 1, look: [.7, -1], brow: -1 } }); });
    label('MÄSO: 3 g', 810, 1010, 812, 1240, '#ff8a6b', S(t, w[0].t, w[0].t + .3, back) * (t < rice - .15 ? 0 : 1)); if (t < rice - .15) label('MÄSO: 3 g', 540, 620, 560, 860, '#ff8a6b', S(t, w[0].t, w[0].t + .3, back)); label('RYŽA: 3 000 kg', 640, 700, 520, 800, '#ffd93b', S(t, rice + .3, rice + .6, back)); return;
  }
  if (t < a3 - .1) {
    const q = t - a2, n = Math.floor(q * 9), h = 620 + Math.sin(q * 5) * 60 + q * 60; const ph = q * 26;
    shake(t, 6, () => cam(540, 960, 1.04, 0, () => { kitchen(t); c.fillStyle = 'rgba(20,8,50,.3)'; c.fillRect(-300, -300, 1700, 2600); const g = clamp(q / 5);
      C.stick({ x: 300, y: 1420, s: 1.6, noLegs: 1, belly: 26 + q * 9, hwx: 1.12 + .1 * Math.sin(ph), col: `rgb(${lerp(255, 215, g)},${lerp(255, 235, g)},${lerp(255, 180, g)})`, hL: [30 + Math.cos(ph) * 120, -20 + Math.sin(ph) * 70], hR: [120 + Math.cos(ph + 2.5) * 90, -20 + Math.sin(ph + 2.5) * 80], holdL: () => fork(.8), hold: () => spoon(.8), f: { eyes: q > 2 ? 'x' : 'wide', mouth: 'chew', open: q * 4, brow: -1, sweat: t * 2, cheek: '#ff8fa3' } });
      poly([[-300, 1290], [1400, 1290], [1400, 2400], [-300, 2400]], '#e8c04a', INK, 11); at(690, 1330, 1, 0, () => { plate(420); at(0, -12, 1, 0, () => riceMountain(340, h, t, n % 3)); });
      for (let i = 0; i < 26; i++) { const p = (t * 1.8 + rnd(i)) % 1, x0 = 640, x1 = 330; grain(lerp(x0, x1, p) + (rnd(i + 4) - .5) * 160, 1080 - Math.sin(p * Math.PI) * (220 + rnd(i) * 220) - 40 * p, t * 9 + i, 1.4); } }));
    at(850, 250, 1, 0, () => { circ(0, 0, 130, '#fff', INK, 13); for (let i = 0; i < 12; i++) line([[Math.cos(i * TAU / 12) * 100, Math.sin(i * TAU / 12) * 100], [Math.cos(i * TAU / 12) * 114, Math.sin(i * TAU / 12) * 114]], INK, 8); at(0, 0, 1, t * 16, () => line([[0, 0], [0, -92]], INK, 11)); at(0, 0, 1, t * 1.6, () => line([[0, 0], [0, -62]], '#e02b3c', 13)); });
    const pc = ['100 %', '99 %', '98 %', '104 %', '117 %', '140 %', '∞ %'][Math.min(6, Math.floor(seg(t, a2, a3 - .4) * 7))]; rr(60, 160, 560, 180, 26, INK, null); text('ZOSTÁVA RYŽE', 340, 205, 46, '#fff', null); text(pc, 340, 283, 92, '#ffd93b', null, 0, { font: 'PopB' }); vignette(.25); return;
  }
  if (t < a4 - .1) { // boss fight
    const q = t - e3, lift = S(q, .2, .8), cram = S(q, .85, 1.5, eio), chew = q > 1.5 && q < 3.0, fall = S(q, 3.15, 3.5, ei), thumb = S(q, 4.15, 4.35, back); const g = S(q, 1.5, 3, x => x);
    fillAll(rg(540, 850, 50, 1300, [0, '#a03060'], [.6, '#4a1040'], [1, '#160620'])); rays(540, 850, 1700, 20, t * .15, '#ff4d5e', .16); poly([[-50, 1380], [W + 50, 1380], [W + 50, 2000], [-50, 2000]], '#3a1a40', INK, 11);
    const col = q < 1.5 ? '#fff' : `rgb(${lerp(255, 150, g)},${lerp(255, 205, g)},${lerp(255, 90, g)})`, fat = q > 1.4 && q < 3.05 ? 1.55 + .1 * Math.sin(t * 30) : 1;
    shake(t, chew ? 16 : t < e3 ? 4 : fall > .9 && q < 3.7 ? 18 : 0, () => {
      const bx = lerp(700, 330, cram), by = lerp(lerp(1210, 800, lift), 870, cram);
      if (t < e3 + .85) { at(700, 1310, 1, 0, () => plate(260)); }
      at(330 + fall * 520, 1450 + fall * 40, 1, -fall * 1.5, () => C.stick({ s: 1.6, belly: 60 + g * 34, col, hwx: fat, hwy: q > .8 && q < 1.5 ? 1.35 : 1, hx: chew ? noise(t * 30) * 6 : 0, hL: q > 0 && q < 1.6 ? [lerp(20, 190, lift) - cram * 130, lerp(80, -10, lift)] : chew ? [-60, -60] : [-60, 100], hR: q > 0 && q < 1.6 ? [lerp(90, 270, lift) - cram * 150, lerp(80, -10, lift)] : chew ? [70, -60] : fall ? [150 * thumb + 40, 40] : [70, 100],
        f: q < .75 ? { eyes: 'wide', mouth: 'wobble', brow: -1, sweat: t * 1.6, look: [.8, lift * -.2] } : q < 1.5 ? { eyes: 'closed', mouth: 'scream', open: 2.4, mw: 1.5, es: .9 } : chew ? { eyes: 'x', mouth: 'chew', open: t * 3, sweat: t * 3 } : { eyes: q > 3.5 ? 'x' : 'spiral', spin: t * 10, mouth: 'tongue' } }));
      if (cram < 1) at(bx, by, 1, 0, () => boss(t, lerp(1.05, .45, cram), noise(t * 6) * .05)); else if (chew) for (let i = 0; i < 12; i++) { const p = (t * 2.4 + rnd(i)) % 1, a = rnd(i + 3) * TAU; ell(330 + Math.cos(a) * p * 330, 880 + Math.sin(a) * p * 280, 17, 8, '#d9d08f', INK, 4, a + t * 6); }
      if (fall > .95) puff(330, 1440, q - 3.5, 10, 300, '#cbb0d8');
      if (thumb > 0) line([[372, 1470], [372, 1470 - 210 * thumb]], INK, 38), line([[372, 1470], [372, 1470 - 210 * thumb]], '#96cd5a', 24); if (thumb > 0) at(372, 1230, thumb * 1.5, 0, () => { rr(-46, -30, 92, 78, 22, '#96cd5a', INK, 10); rr(-44, -98, 38, 84, 18, '#96cd5a', INK, 10); for (let i = 0; i < 3; i++) line([[2, -4 + i * 20], [40, -4 + i * 20]], INK, 5); });
    });
    const hp = clamp(1 - cram * .3 - g * .7); if (q < 3.2) { text('POSLEDNÁ RYŽA', 540, 160, 74, '#fff', INK, 18); rr(110, 215, 860, 66, 16, INK, null); rr(122, 227, 836, 42, 9, '#4a1018', null); if (hp > .01) rr(122, 227, 836 * hp, 42, 9, hp > .5 ? '#ff4d5e' : '#ffd93b', null); }
    if (chew) big(['CHRUM', 'MĽASK', 'KRCH', 'BLUÉ'][Math.floor(q * 4) % 4], 700, 520 + (Math.floor(q * 4) % 2) * 90, 130, '#ffd93b', { rot: noise(Math.floor(q * 4) * 3) * .25 }); if (q > 2.95 && q < 3.3) big('GLG!', 640, 560, 180, '#fff', { s: S(q, 2.95, 3.05, back) }); vignette(.45); flash(t, a3 - .1, .25); return;
  }
  fillAll(lg(0, 0, 0, H, [0, '#5ec8f0'], [1, '#2456b8'])); rays(540, 820, 1700, 18, t * .3, '#fff', .3); poly([[250, 1330], [830, 1330], [870, 2000], [210, 2000]], '#ffd93b', INK, 12); text('1', 540, 1500, 220, '#fff', INK, 26); const w = Math.sin(t * 4) * .05;
  C.stick({ x: 540, y: 1330, s: 1.6, rot: w, belly: 92, col: '#cfe79a', hL: [-90, 90], hR: [104, -90], hold: () => at(0, -60, 1, 0, () => { shape(p => { p.moveTo(-54, -80); p.lineTo(54, -80); p.quadraticCurveTo(50, 0, 12, 14); p.lineTo(12, 36); p.lineTo(34, 50); p.lineTo(-34, 50); p.lineTo(-12, 36); p.lineTo(-12, 14); p.quadraticCurveTo(-50, 0, -54, -80); }, '#ffd93b', INK, 9); circ(0, -40, 18, '#fff', INK, 5); }), f: { eyes: 'half', mouth: 'wobble', brow: -.6 } });
  confetti(t - a4 + .1, 110); big('PREŽIL SI OBED!', 540, 320, 150, '#fff', { s: S(t, k.words('r4')[1].t, k.words('r4')[1].t + .25, back), max: 900, side: '#e2475f' }); flash(t, a4 - .1, .3);
}
