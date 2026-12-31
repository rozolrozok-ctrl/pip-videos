import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE };
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const outBack = x => { x = clamp(x); const c = 2.2; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
export const outCubic = x => 1 - (1 - clamp(x)) ** 3;
export const mat = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
export const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, fog: false });
const add = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
export { add as additive };

export function box(w, h, d, m, r = 0.12) {
  const g = r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d);
  const o = new THREE.Mesh(g, typeof m === 'object' && m.isMaterial ? m : mat(m)); o.castShadow = o.receiveShadow = true; return o;
}
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
export { at };

export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// ---------- spear: points along +z, tip at +z ----------
export const TIERS = [
  { shaft: 0x9a6233, tip: 0xb98a5a, wrap: 0x6b3f1d, glow: 0xffffff },
  { shaft: 0x7a5230, tip: 0x9aa4ad, wrap: 0x5b6670, glow: 0xdfe8ff },
  { shaft: 0x8f2f2f, tip: 0xffc928, wrap: 0xffe27a, glow: 0xffd23c, em: 0x6a4300 },
  { shaft: 0x2b4f9e, tip: 0x62e8ff, wrap: 0xbdf6ff, glow: 0x54dcff, em: 0x0f6d8a },
  { shaft: 0x2a1a1a, tip: 0xff5a1f, wrap: 0xffb01f, glow: 0xff6a1a, em: 0x9a2200 },
  { shaft: 0x2c1358, tip: 0xd86bff, wrap: 0xffffff, glow: 0xc44dff, em: 0x6a16b0 },
];
export function spear(tier = 0, big = 1) {
  const T = TIERS[tier], g = new THREE.Group(), em = T.em ? { emissive: T.em } : {};
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, 5.4, 10), mat(T.shaft)); sh.rotation.x = Math.PI / 2; sh.castShadow = true; g.add(sh);
  for (const z of [-2.4, -.35, .35, 2.35]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.19, .19, .28, 10), mat(T.wrap, em)); w.rotation.x = Math.PI / 2; w.position.z = z; g.add(w); }
  const tip = new THREE.Mesh(new THREE.ConeGeometry(.55, 1.9, 4), mat(T.tip, { ...em, flatShading: true })); tip.rotation.x = Math.PI / 2; tip.scale.set(1, 1, .5); tip.position.z = 3.5; tip.castShadow = true; g.add(tip);
  const base = new THREE.Mesh(new THREE.ConeGeometry(.55, .55, 4), mat(T.tip, { ...em, flatShading: true })); base.rotation.x = -Math.PI / 2; base.scale.set(1, 1, .5); base.position.z = 2.3; g.add(base);
  if (tier >= 2) for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.ConeGeometry(.2, 1.1, 4), mat(T.tip, { ...em, flatShading: true })); b.position.set(s * .55, 0, 2.5); b.rotation.set(Math.PI / 2, 0, -s * .7); g.add(b); }
  if (tier >= 4) for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.ConeGeometry(.16, .9, 4), mat(T.tip, { ...em, flatShading: true })); b.position.set(s * .4, 0, -2.7); b.rotation.set(-Math.PI / 2, 0, s * .6); g.add(b); }
  g.scale.setScalar(big); return g;
}
export function trail(color, len = 9, r = .55) {
  const g = new THREE.Group();
  for (const [k, o] of [[1, .28], [.5, .5]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r * k, 0, len, 12, 1, true), add(color, o)); c.rotation.x = Math.PI / 2; c.position.z = -len / 2 + 1.5; g.add(c); }
  return g;
}

// ---------- blocky hero, faces +z, feet at y=0, ~5.4 tall ----------
function faceTex(kind) {
  return canvasTex(256, 256, (c, w) => {
    c.fillStyle = '#ffce9a'; c.fillRect(0, 0, w, w); c.fillStyle = '#20180f'; c.lineCap = 'round'; c.strokeStyle = '#20180f';
    for (const x of [80, 176]) { c.beginPath(); c.ellipse(x, 116, 15, 25, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 5, 106, 6, 0, 7); c.fill(); c.fillStyle = '#20180f'; }
    c.lineWidth = 11; c.beginPath(); c.moveTo(56, 74); c.lineTo(100, 86); c.moveTo(200, 74); c.lineTo(156, 86); c.stroke();
    c.beginPath(); c.moveTo(84, 172); c.quadraticCurveTo(128, 218, 172, 172); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.fillRect(100, 174, 56, 10);
  });
}
export function hero() {
  const g = new THREE.Group(), skin = 0xffce9a, shirt = 0x2a2a36, pants = 0x34424a, hair = 0xa35f28;
  const body = new THREE.Group(); body.position.y = 2; g.add(body);
  body.add(at(box(2, 2, 1.05, shirt), 0, 1, 0)); body.add(at(box(2.04, .24, 1.1, 0x15151c, .05), 0, .12, 0));
  body.add(at(box(.95, 1.72, .1, 0x1f9bff, .04), 0, 1.1, .52)); for (const q of [-1, 1]) { const c = box(.2, 1.9, .14, 0x3d3d4d, .05); c.position.set(q * .55, 1.05, .54); body.add(c); }
  const head = new THREE.Group(); head.position.y = 2; body.add(head);
  const f = mat(0xffffff, { map: faceTex() }), s = mat(skin);
  const hm = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.3, 1.25), [s, s, s, s, f, s]); hm.position.y = .68; hm.castShadow = true; head.add(hm);
  head.add(at(box(1.5, .5, 1.42, hair), 0, 1.35, -.04)); head.add(at(box(1.5, .95, .4, hair), 0, .95, -.58));
  for (let i = 0; i < 4; i++) { const k = box(.42, .5, .5, hair); k.position.set(-.5 + i * .34, 1.62, .35 - (i % 2) * .5); k.rotation.z = (i - 1.5) * -.25; head.add(k); }
  for (const q of [-1, 1]) { const k = box(.3, .8, .7, hair, .1); k.position.set(q * .68, 1, .3); k.rotation.z = q * .12; head.add(k); } { const k = box(.8, .34, .3, hair, .1); k.position.set(.2, 1.2, .66); k.rotation.z = -.22; head.add(k); }
  const limb = (x, y, c1, c2) => { const p = new THREE.Group(); p.position.set(x, y, 0); p.add(at(box(.92, 1.2, .95, c1), 0, -.5, 0)); p.add(at(box(.9, .95, .93, c2), 0, -1.5, 0)); return p; };
  const rA = limb(-1.48, 1.85, shirt, skin), lA = limb(1.48, 1.85, shirt, skin); body.add(rA, lA);
  const rL = limb(-.5, 2, pants, 0xffffff), lL = limb(.5, 2, pants, 0xffffff); g.add(rL, lL);
  const hand = new THREE.Group(); hand.position.set(0, -1.75, 0); rA.add(hand);
  Object.assign(g.userData, { body, head, rA, lA, rL, lL, hand }); return g;
}
export function run(h, ph, amp = 1) { const u = h.userData, s = Math.sin(ph) * amp; u.rL.rotation.x = s * .95; u.lL.rotation.x = -s * .95; u.lA.rotation.x = s * .9; u.rA.rotation.x = -s * .9; u.body.rotation.x = .14 * amp; h.position.y = Math.abs(Math.cos(ph)) * .35 * amp; }
// k: 0 wind-up .. 1 released
export function throwPose(h, k) {
  const u = h.userData, w = smooth(0, .45, k), r = smooth(.5, .68, k);
  u.rA.rotation.x = lerp(lerp(-.4, -3.9, w), -.9, r); u.lA.rotation.x = lerp(lerp(0, -1.5, w), .5, r);
  u.body.rotation.y = lerp(lerp(0, -.55, w), .5, r); u.body.rotation.x = lerp(lerp(0, -.18, w), .28, r);
  u.rL.rotation.x = lerp(lerp(0, .35, w), .6, r); u.lL.rotation.x = lerp(lerp(0, -.5, w), -.55, r); u.head.rotation.y = -u.body.rotation.y * .8;
}

// ---------- monsters, face +z, feet at y=0 ----------
export function monster(kind, color, dark) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const eye = (x, y, z, r, brow = .45) => { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), glow(0xffffff)); e.position.set(x, y, z); e.scale.z = .5; body.add(e); const p = new THREE.Mesh(new THREE.SphereGeometry(r * .48, 12, 10), glow(0x1a0a12)); p.position.set(x - Math.sign(x) * r * .2, y - r * .1, z + r * .4); p.scale.z = .4; body.add(p); const b = box(r * 2.5, r * .6, r * .7, dark, .05); b.position.set(x, y + r * .85, z + r * .35); b.rotation.z = Math.sign(x) * brow; body.add(b); };
  const teeth = (y, z, w, n, s) => { const m = box(w, s * 2.6, .2, 0x3a0714, .08); m.position.set(0, y, z); m.castShadow = false; body.add(m); for (let i = 0; i < n; i++) for (const u of [1, -1]) { const t = new THREE.Mesh(new THREE.ConeGeometry(s * .5, s * 1.1, 4), glow(0xfff8e6)); t.position.set(-w / 2 + (i + .5) * w / n, y + u * s * .85, z + .12); if (u > 0) t.rotation.z = Math.PI; body.add(t); } };
  const horn = (x, y, z, s, r) => { const h = new THREE.Mesh(new THREE.ConeGeometry(s * .32, s * 1.4, 6), mat(hc)); h.position.set(x, y, z); h.rotation.z = r; h.castShadow = true; body.add(h); };
  const u = g.userData; u.body = body;
  const hc = kind === 'giant' ? 0x4a1c14 : 0xfff0cf;
  if (kind === 'slime') {
    body.add(at(box(3, 2.6, 2.8, mat(color, { transparent: true, opacity: .92 }), .5), 0, 1.3, 0)); body.add(at(box(3.4, .6, 3.2, dark, .25), 0, .3, 0));
    eye(-.65, 1.75, 1.4, .42); eye(.65, 1.75, 1.4, .42); teeth(.85, 1.36, 1.5, 4, .26); horn(-.9, 2.9, 0, .8, .35); horn(.9, 2.9, 0, .8, -.35);
  } else {
    const W = kind === 'giant' ? 6 : 4, H = kind === 'giant' ? 6 : 4.2, D = W * .7, y = H * .28;
    const bm = kind === 'giant' ? mat(color, { emissive: 0x5e1a02 }) : color; body.add(at(box(W, H, D, bm, .45), 0, y + H / 2, 0)); body.add(at(box(W * .62, H * .3, .3, dark, .12), 0, y + H * .16, D / 2));
    eye(-W * .22, y + H * .72, D / 2, W * .13); eye(W * .22, y + H * .72, D / 2, W * .13); teeth(y + H * .42, D / 2, W * .66, 6, W * .075);
    horn(-W * .38, y + H * 1.12, 0, W * .33, .4); horn(W * .38, y + H * 1.12, 0, W * .33, -.4);
    for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.ConeGeometry(W * .09, W * .26, 4), mat(dark)); s.position.set((i - 1) * W * .2, y + H + W * .08, -D * .15); body.add(s); }
    if (kind === 'giant') { const cr = glow(0xffd23c); [[-2.3, 7.05, .9, .5], [-1.75, 6.75, .7, -.5], [2.35, 3.1, 1.2, 1.1], [2.0, 2.45, .8, .1], [-2.4, 2.7, 1.1, -1], [-2.0, 2.0, .8, .2]].forEach(([a, b, w, r]) => { const c = box(w, .13, .1, cr, 0); c.position.set(a, b, D / 2 + .03); c.rotation.z = r; c.castShadow = false; body.add(c); }); }
    const limb = (x, yy, w, h, end) => { const p = new THREE.Group(); p.position.set(x, yy, 0); p.add(at(box(w, h, w, bm, .25), 0, -h / 2, 0)); p.add(at(box(w * 1.25, w * .8, w * 1.3, dark, .2), 0, -h, end ? .15 : 0)); if (!end) for (let i = -1; i < 2; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(w * .16, w * .55, 5), mat(0xfff0cf)); c.position.set(i * w * .38, -h - w * .55, w * .2); c.rotation.x = Math.PI; p.add(c); } return p; };
    u.lA = limb(W * .64, y + H * .72, W * .24, H * .55); u.rA = limb(-W * .64, y + H * .72, W * .24, H * .55); u.lL = limb(W * .25, y + .2, W * .26, y - .3, 1); u.rL = limb(-W * .25, y + .2, W * .26, y - .3, 1);
    body.add(u.lA, u.rA); g.add(u.lL, u.rL);
  }
  return g;
}
export function stomp(m, ph, arms = 0) { const u = m.userData; if (u.lA) { const s = Math.sin(ph); u.lL.rotation.x = s * .55; u.rL.rotation.x = -s * .55; u.lA.rotation.set(-s * .5 - arms * 1.2, 0, .25 + arms * 1.5); u.rA.rotation.set(s * .5 - arms * 1.2, 0, -.25 - arms * 1.5); u.body.rotation.z = s * .06; } else { const j = Math.abs(Math.sin(ph)); m.position.y = j * 1.3; u.body.scale.set(1.1 - j * .15, .85 + j * .25, 1.1 - j * .15); } }

// ---------- block explosion ----------
export function burst(n, colors, seed, power = 14, size = .7) {
  const r = rng(seed), im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat(0xffffff), n), P = [], c = new THREE.Color(), d = new THREE.Object3D(); im.castShadow = true; im.frustumCulled = false;
  for (let i = 0; i < n; i++) { const a = r() * 6.283, e = r() * 1.5 - .25, v = power * (.35 + r() * .85); P.push([Math.cos(a) * Math.cos(e) * v, Math.sin(e) * v + power * .35, Math.sin(a) * Math.cos(e) * v, size * (.35 + r()), r() * 9 - 4.5, r() * 9 - 4.5]); im.setColorAt(i, c.set(colors[i % colors.length])); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(.72, 1, 40), add(0xffffff, .8)), core = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), add(0xfff2b0, .9)), g = new THREE.Group(); g.add(im, ring, core); g.visible = false;
  g.userData.update = (t, floor = -99, cam) => { g.visible = t >= 0 && t < 2.2; if (!g.visible) return;
    P.forEach((p, i) => { const drag = (1 - Math.exp(-1.6 * t)) / 1.6; let y = p[1] * drag - 14 * t * t; const s = p[3] * clamp(1.6 - t * .95); d.position.set(p[0] * drag, Math.max(y, floor + s / 2), p[2] * drag); d.rotation.set(p[4] * t, p[5] * t, 0); d.scale.setScalar(Math.max(s, .001)); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.instanceMatrix.needsUpdate = true;
    ring.scale.setScalar(1 + outCubic(t / .5) * power * .5); ring.material.opacity = .85 * clamp(1 - t / .5); if (cam) ring.quaternion.copy(cam.quaternion); core.scale.setScalar(.5 + outCubic(t / .16) * power * .2); core.material.opacity = .6 * clamp(1 - t / .16) ** 1.5; };
  return g;
}

// ---------- areas ----------
export const THEMES = {
  grass: { sky: ['#1f8bff', '#7cc8ff', '#e2f6ff'], fog: 0xbfe6ff, g: ['#5fd14a', '#54c440'], hill: [0x4fbf3c, 0x7a5a38, 0x67d653], hemi: [0xd8f0ff, 0x6fae55, 1.7], sun: [0xfff2d2, 2.6] },
  ice: { sky: ['#2a49c9', '#7fa6ff', '#eaf4ff'], fog: 0xcfe2ff, g: ['#eef7ff', '#dcecfb'], hill: [0xffffff, 0x9fd4ff, 0xc9e8ff], hemi: [0xe4f0ff, 0x8fb4e6, 1.7], sun: [0xffffff, 2.1] },
  lava: { sky: ['#1a0510', '#7a1414', '#ff7a1f'], fog: 0x8a2412, g: ['#33262b', '#2a1f24'], hill: [0x2b1f24, 0x47282a, 0xff5a14], hemi: [0xffa070, 0x5a1408, 1.5], sun: [0xffc08a, 2.2] },
  void: { sky: ['#08031f', '#2c0f6b', '#8a35d6'], fog: 0x3a1580, g: ['#2b1b5e', '#241651'], hill: [0x3a2480, 0x5a34b8, 0x8a5cff], hemi: [0xc0a0ff, 0x2a1060, 1.5], sun: [0xe8d8ff, 1.7] },
};
export function world(name, seed = 1) {
  const T = THEMES[name], g = new THREE.Group(), r = rng(seed), d = new THREE.Object3D(), c = new THREE.Color();
  const tx = canvasTex(256, 256, (x, w) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = T.g[(i + j) % 2]; x.fillRect(i * 128, j * 128, 128, 128); } if (name === 'lava') { x.strokeStyle = '#ff6a1a'; x.lineWidth = 7; x.shadowColor = '#ff3a00'; x.shadowBlur = 16; x.beginPath(); x.moveTo(0, 60); x.lineTo(70, 96); x.lineTo(120, 60); x.lineTo(180, 130); x.lineTo(256, 60); x.moveTo(120, 60); x.lineTo(96, 0); x.moveTo(180, 130); x.lineTo(150, 200); x.lineTo(96, 256); x.stroke(); } });
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(40, 40); tx.anisotropy = 4;
  const gr = new THREE.Mesh(new THREE.PlaneGeometry(480, 480), name === 'lava' ? new THREE.MeshLambertMaterial({ map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: .5 }) : mat(0xffffff, { map: tx })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; g.add(gr);
  const inst = (geo, m, n, f) => { const im = new THREE.InstancedMesh(geo, m, n); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; for (let i = 0; i < n; i++) { d.rotation.set(0, 0, 0); const col = f(i, d); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.set(col)); } g.add(im); return im; };
  const B = new THREE.BoxGeometry(1, 1, 1);
  inst(B, mat(0xffffff), 70, (i, d) => { const a = i / 70 * 6.283 + r() * .1, R = 78 + r() * 45, h = 8 + r() * 26; d.position.set(Math.cos(a) * R, h / 2 - 1, Math.sin(a) * R); d.scale.set(12 + r() * 10, h, 12 + r() * 10); return T.hill[name === 'lava' ? (r() < .5 ? 0 : 1) : r() < .7 ? 0 : 2]; });
  const N = 46, pos = []; while (pos.length < N) { const x = (r() - .5) * 120, z = (r() - .5) * 150; if (Math.abs(x) > 13) pos.push([x, z, .8 + r() * .7]); }
  if (name === 'grass') { inst(B, mat(0xffffff), N, (i, d) => { const [x, z, s] = pos[i]; d.position.set(x, 2.5 * s, z); d.scale.set(1.4 * s, 5 * s, 1.4 * s); return 0x8a5a30; }); inst(new RoundedBoxGeometry(1, 1, 1, 1, .08), mat(0xffffff), N * 2, (i, d) => { const [x, z, s] = pos[i >> 1], u = i & 1; d.position.set(x, (u ? 9.3 : 6.4) * s, z); d.scale.set((u ? 4 : 6.4) * s, (u ? 3 : 3.8) * s, (u ? 4 : 6.4) * s); return u ? 0x5fd84a : 0x3fb531; }); }
  if (name === 'ice' || name === 'void') { const col = name === 'ice' ? [0x8fe0ff, 0x5cc4ff, 0xd4f4ff] : [0xb478ff, 0x7a4dff, 0xff7ae8]; inst(new THREE.ConeGeometry(1, 1, 5), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, emissive: name === 'ice' ? 0x123a5a : 0x401a80 }), N * 3, (i, d) => { const [x, z, s] = pos[i / 3 | 0], k = i % 3, h = [9, 5.5, 4][k] * s; d.position.set(x + [0, 1.6, -1.5][k], h / 2 - .2, z + [0, .8, .9][k]); d.scale.set([1.7, 1.1, .9][k] * s, h, [1.7, 1.1, .9][k] * s); d.rotation.set(0, r() * 3, [0, -.3, .32][k]); return col[k]; }); }
  if (name === 'lava') { inst(new THREE.ConeGeometry(1, 1, 6), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), N, (i, d) => { const [x, z, s] = pos[i], h = 9 * s; d.position.set(x, h / 2 - .2, z); d.scale.set(3 * s, h, 3 * s); return 0x3a262b; }); inst(new THREE.ConeGeometry(1, 1, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), N, (i, d) => { const [x, z, s] = pos[i], h = 9 * s; d.position.set(x, h * .86 - .2, z); d.scale.set(3 * s * .3, h * .3, 3 * s * .3); return 0xff7a1f; }); }
  if (name === 'grass' || name === 'ice') inst(new RoundedBoxGeometry(1, 1, 1, 1, .2), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), 27, (i, d) => { const k = i / 3 | 0, a = k / 9 * 6.283 + .35, j = i % 3; d.position.set(Math.cos(a) * 105 + (j - 1) * 9, 52 + (k * 37 % 22) + (j === 1 ? 3 : 0), Math.sin(a) * 105); d.scale.set(16, j === 1 ? 10 : 6, 9); return 0xffffff; }).castShadow = false;
  const sky = canvasTex(8, 512, (x, w, h) => { const q = x.createLinearGradient(0, 0, 0, h); T.sky.forEach((s, i) => q.addColorStop(i * .31, s)); x.fillStyle = q; x.fillRect(0, 0, w, h); });
  // floating motes for depth
  const mg = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: { grass: 0xfff7b0, ice: 0xffffff, lava: 0xffa03a, void: 0xe0b0ff }[name], fog: false }), 90), M = Array.from({ length: 90 }, () => [(r() - .5) * 50, r() * 22, (r() - .5) * 70, .07 + r() * .16, r() * 6]); mg.frustumCulled = false; g.add(mg);
  g.userData = { T, sky, motes: t => { M.forEach((m, i) => { const dir = name === 'ice' ? -3 : name === 'grass' ? .4 : 3; d.position.set(m[0] + Math.sin(t + m[4]), (((m[1] + dir * t) % 22) + 22) % 22, m[2]); d.rotation.set(t + m[4], t, 0); d.scale.setScalar(m[3]); d.updateMatrix(); mg.setMatrixAt(i, d.matrix); }); mg.instanceMatrix.needsUpdate = true; } };
  return g;
}
