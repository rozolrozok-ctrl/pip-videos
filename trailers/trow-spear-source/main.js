import { THREE, rng, clamp, lerp, smooth, outBack, outCubic, box, at, mat, glow, additive, canvasTex, spear, trail, TIERS, hero, run, throwPose, monster, stomp, burst, world } from './lib.js';
const W = 1080, H = 1920, BEAT = 60 / 140, BAR = BEAT * 4, FPS = 30;
export const CUTS = [0, 2, 4, 6, 8, 10, 12, 15].map(b => b * BAR);
const gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); gl.setSize(W, H, false); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
const out = document.getElementById('c'); out.width = W; out.height = H; const x = out.getContext('2d');
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(55, W / H, .1, 500);
const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; scene.add(hemi, sun, sun.target);
const flashL = new THREE.PointLight(0xffd080, 0, 60, 1.2); scene.add(flashL);
const worlds = {}; const use = (n, t, fx = 0, fz = 0, ext = 26) => { for (const k in worlds) worlds[k].visible = false; const w = worlds[n] ??= (() => { const q = world(n, n.length * 7); scene.add(q); return q; })(); w.visible = true; const T = w.userData.T; scene.background = w.userData.sky; scene.fog = new THREE.Fog(T.fog, 45, 150); hemi.color.set(T.hemi[0]); hemi.groundColor.set(T.hemi[1]); hemi.intensity = T.hemi[2]; sun.color.set(T.sun[0]); sun.intensity = T.sun[1]; sun.position.set(fx + 22, 42, fz + 20); sun.target.position.set(fx, 0, fz); const s = sun.shadow.camera; s.left = s.bottom = -ext; s.right = s.top = ext; s.far = 130; s.updateProjectionMatrix(); w.userData.motes(t); };
const shake = (t, a) => { cam.position.x += Math.sin(t * 71) * a; cam.position.y += Math.sin(t * 93 + 1) * a; cam.rotation.z += Math.sin(t * 57) * a * .03; };
const look = (px, py, pz, tx, ty, tz, fov = 55) => { cam.position.set(px, py, pz); cam.up.set(0, 1, 0); cam.lookAt(tx, ty, tz); if (cam.fov !== fov) { cam.fov = fov; } cam.updateProjectionMatrix(); };
const G = () => { const g = new THREE.Group(); scene.add(g); return g; };
const spearAim = (s, from, to, k, arc = 0) => { const p = from.clone().lerp(to, k); p.y += Math.sin(k * Math.PI) * arc; const q = from.clone().lerp(to, k + .01); q.y += Math.sin((k + .01) * Math.PI) * arc; s.position.copy(p); s.lookAt(q); };
const V = (a, b, c) => new THREE.Vector3(a, b, c);
let flash = 0, flashCol = '#fff', speed = 0;

// ===== 1 hook =====
const S1 = (() => { const g = G(), m = monster('giant', 0xf0641e, 0x7a2412); m.scale.setScalar(2.7); g.add(m); const h = hero(); h.position.set(0, 0, 34); h.rotation.y = Math.PI; g.add(h); const held = spear(4); held.rotation.x = Math.PI / 2; h.userData.hand.add(held);
  const s = spear(4, 1.25), tr = trail(0xff7a1a, 13, .7); s.add(tr); g.add(s); const b = burst(170, [0xf0641e, 0x7a2412, 0xffc928, 0xffa04a], 5, 34, 2.1); b.position.set(0, 13, 4); g.add(b);
  const REL = 1.02, HIT = 2.45;
  return { g, r(t) { use('grass', t, 0, 14, 40); stomp(m, t * 5.5, smooth(.9, 1.5, t)); m.visible = t < HIT; m.position.z = 0; m.rotation.x = .04 * Math.sin(t * 9);
    throwPose(h, clamp(t / 1.7 + .06)); held.visible = t < REL; s.visible = t >= REL && t < HIT; 
    const from = V(-1.6, 6, 32), to = V(0, 14.5, 7), k = clamp((t - REL) / (HIT - REL)); const kk = lerp(k, k * k, .35); spearAim(s, from, to, kk, 2.2); s.rotateZ(t * 9);
    if (t < REL) { const q = smooth(0, REL, t); look(lerp(4.6, 3.2, q), lerp(2.2, 2.8, q), lerp(48, 45, q), lerp(-1.3, -.7, q), 9.8, 12, 62); shake(t, .05); }
    else if (t < HIT) { const p = s.position; const sd = lerp(2.6, 1.7, k); look(p.x + sd, p.y + 1.1, p.z + lerp(8.2, 6.8, k), 0, lerp(11.5, 13.6, k), 2, lerp(66, 74, k)); speed = .9; shake(t, .05); }
    else { const q = t - HIT; look(3 + q * 2, 9, 34 + q * 6, 0, 12.5, 0, 66); shake(t, .9 * Math.exp(-q * 5)); flash = Math.max(flash, 1 - q / .16); }
    b.userData.update(t - HIT, -13, cam); flashL.position.set(0, 13, 10); flashL.intensity = t > HIT ? 900 * Math.exp(-(t - HIT) * 7) : 0; } }; })();

// ===== 2 throw =====
const S2 = (() => { const g = G(), h = hero(); g.add(h); const held = spear(1); held.rotation.x = Math.PI / 2; h.userData.hand.add(held); const C = [[0x37d67a, 0x1a8f4c], [0xff5d8f, 0xb3245a], [0xffa726, 0xb8600a], [0x3fc3ff, 0x1577b8]];
  const E = [[-3.5, 17], [3.8, 19], [-1, 21], [2.4, 15]].map(([a, z], i) => { const m = monster('slime', ...C[i]); m.scale.setScalar(1.25); m.position.set(a, 0, z); g.add(m); const s = spear(1, 1.05); s.add(trail(0xffffff, 8, .4)); g.add(s); const b = burst(60, C[i], 11 + i, 15, .95); b.position.set(a, 1.8, z); g.add(b); return { m, s, b, a, z }; });
  const P = BEAT * 2;
  return { g, r(t) { use('grass', t + 9, 0, 9, 26); const n = Math.min(3, Math.floor(t / P)), k = (t - n * P) / P; throwPose(h, clamp(k * 1.05)); held.visible = k < .54; let tgt = E[n]; h.rotation.y = lerp(h.rotation.y, 0, 0) ; h.rotation.y = Math.atan2(tgt.a, tgt.z) * smooth(0, .3, k);
    E.forEach((e, i) => { const rel = i * P + .56 * P, hit = rel + .27, z = e.z - clamp(t, 0, hit) * 1.5; stomp(e.m, t * 7 + i * 1.7); e.m.position.z = z; e.m.rotation.y = Math.PI + Math.atan2(e.a, z); e.m.visible = t < hit; e.s.visible = t >= rel && t < hit; if (e.s.visible) spearAim(e.s, V(-1.3, 5, 2), V(e.a, 2, z), (t - rel) / .27, .7); e.b.position.z = z; e.b.userData.update(t - hit, -1.8, cam); if (t > hit && t < hit + .1) flash = Math.max(flash, .35); });
    const q = t / (2 * BAR); look(lerp(4.2, 3.0, q), lerp(7.4, 6.4, q), lerp(-11.5, -9.8, q), .7, 3.9, 9, 60); let a = 0; E.forEach((e, i) => { const d = t - (i * P + .56 * P + .27); if (d > 0) a = Math.max(a, .3 * Math.exp(-d * 8)); }); shake(t, a); } }; })();

// ===== 3 better spears =====
const S3 = (() => { const g = G(), ped = new THREE.Group(); g.add(ped); ped.add(at(box(6, 1, 6, 0x5a34b8, .15), 0, .5, 0), at(box(4.6, .8, 4.6, 0x8a5cff, .15), 0, 1.4, 0), at(box(4.7, .16, 4.7, glow(0xffe27a), 0), 0, 1.79, 0));
  const S = TIERS.map((_, i) => { const p = new THREE.Group(), s = spear(i, 1.45); s.rotation.x = -Math.PI / 2; p.add(s); p.position.y = 7; g.add(p); return p; });
  const rays = new THREE.Group(); for (let i = 0; i < 14; i++) { const q = new THREE.Mesh(new THREE.CircleGeometry(40, 1, i / 14 * 6.283, 3.1416 / 14), additive(0xffffff, .2)); rays.add(q); } rays.position.set(0, 8, -9); g.add(rays);
  const B = S.map((_, i) => { const b = burst(34, [TIERS[i].glow, 0xffffff, TIERS[i].tip], 40 + i, 13, .42); b.position.y = 7.6; g.add(b); return b; });
  const halo = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), additive(0xffffff, .16)); halo.position.y = 7.6; g.add(halo);
  const T0 = [0, 1, 2, 3, 4, 5.5].map(b => b * BEAT);
  return { g, r(t) { use('void', t, 0, 0, 18); let n = 0; T0.forEach((q, i) => { if (t >= q - 1e-6) n = i; }); const d = t - T0[n]; S.forEach((p, i) => { p.visible = i === n; p.scale.setScalar(lerp(.35, 1, outBack(d / .22)) * (1 + n * .035)); p.rotation.set(0, t * 3.4 + (1 - outCubic(d / .35)) * -5, .38, 'ZYX'); p.position.y = 7 + Math.sin(t * 4) * .2; }); B.forEach((b, i) => b.userData.update(i ? t - T0[i] : -1, -7, cam));
    rays.rotation.z = t * .5; rays.children.forEach(q => { q.material.color.set(TIERS[n].glow); q.material.opacity = .1 + n * .035; }); halo.material.color.set(TIERS[n].glow); halo.scale.set(3.4, 6.2, 3.4); halo.material.opacity = .06 + n * .03;
    const q = t / (2 * BAR); look(Math.sin(t * .5) * 2, lerp(6, 6.8, q), lerp(19.5, 16.8, q), 0, 8.9, 0, 58); shake(t, .22 * Math.exp(-d * 9)); flash = Math.max(flash, n ? .5 * (1 - d / .12) : 0); flashL.color.set(TIERS[n].glow); flashL.position.set(3, 9, 7); flashL.intensity = 160 + 500 * Math.exp(-d * 8); } }; })();

// ===== 4 defeat monsters =====
const N4 = 14, ORD4 = [6, 2, 9, 4, 0, 11, 7, 13, 1, 8, 3, 12, 5, 10];
const S4 = (() => { const g = G(), h = hero(); g.add(h); const C = [[0xff4d4d, 0x9a1622], [0x37d67a, 0x1a8f4c], [0xffa726, 0xb8600a], [0xb44dff, 0x5f1a9e], [0xff5d8f, 0xb3245a]]; const r = rng(3);
  const E = Array.from({ length: N4 }, (_, i) => { const row = i % 3, a = lerp(-.62, .62, (i + .5) / N4) + (r() - .5) * .06, big = row === 1, m = monster(big ? 'ogre' : 'slime', ...C[i % 5]); m.scale.setScalar(big ? 1.2 : 1.2); g.add(m); const s = spear(3, 1.1); s.add(trail(0x54dcff, 9, .5)); g.add(s); const b = burst(46, [...C[i % 5], 0xffffff], 70 + i, 15, 1); g.add(b); return { a, m, s, b, R: 23 + row * 5.5, big }; });
  ORD4.forEach((e, i) => { E[e].hit = BEAT * (1 + i * .5); });
  return { g, r(t) { use('ice', t, 0, 14, 32); let cur = ORD4[0], near = 9; E.forEach((e, i) => { const d = Math.abs(t - e.hit + .1); if (d < near) { near = d; cur = i; } });
    h.rotation.y = E[cur].a; throwPose(h, clamp(.62 + (t - E[cur].hit + .1) * 2.4, .3, 1)); let a = 0;
    E.forEach((e, i) => { const tt = Math.min(t, e.hit), R = e.R - tt * 3.4, px = Math.sin(e.a) * R, pz = Math.cos(e.a) * R; stomp(e.m, t * 8 + i, .5); e.m.position.x = px; e.m.position.z = pz; e.m.rotation.y = Math.PI + e.a; e.m.visible = t < e.hit; const k = (t - e.hit + .18) / .18; e.s.visible = k > 0 && k < 1; if (e.s.visible) spearAim(e.s, V(-.8, 4.4, 1), V(px, 2.6, pz), k); e.b.position.set(px, 2.4, pz); e.b.userData.update(t - e.hit, -2.4, cam); const d = t - e.hit; if (d > 0) a = Math.max(a, .3 * Math.exp(-d * 9)); if (d > 0 && d < .07) flash = Math.max(flash, .16); });
    const q = t / (2 * BAR); look(lerp(-3, 2.6, smooth(0, 1, q)), lerp(8.2, 6.8, q), lerp(-12.5, -10.5, q), 0, 4.8, 9, 62); shake(t, a); } }; })();

// ===== 5 better areas =====
const S5 = (() => { const g = G(), h = hero(); g.add(h); const sp = [1, 3, 4].map(i => { const s = spear(i); s.rotation.x = 1.2; h.userData.hand.add(s); return s; }); const gate = new THREE.Group(); g.add(gate); const pm = glow(0x6ff0ff), PM = additive(0x6ff0ff, .5); gate.add(at(box(1.4, 13, 1.4, pm), -6, 6.5, 0), at(box(1.4, 13, 1.4, pm), 6, 6.5, 0), at(box(13.4, 1.4, 1.4, pm), 0, 13, 0)); const pl = new THREE.Mesh(new THREE.PlaneGeometry(11, 12.4), PM); pl.position.y = 6.3; gate.add(pl);
  const N = ['grass', 'ice', 'lava'], col = [0x6ff0ff, 0xff7a1f, 0xffe27a], L = 2 * BAR / 3;
  return { g, r(t) { const n = Math.min(2, Math.floor(t / L + 1e-6)), d = t - n * L, k = d / L, z = lerp(-14, 14, k); use(N[n], t + 3, 0, z, 26); sp.forEach((s, i) => s.visible = i === n); run(h, t * 15); h.userData.rA.rotation.x = -1.1 + Math.sin(t * 15) * .15; h.position.x = 0; h.position.z = z; h.rotation.y = 0; gate.position.z = 15; gate.visible = n < 2; pm.color.set(col[n]); PM.color.set(col[n]); PM.opacity = .4 + .15 * Math.sin(t * 20);
    const side = [1, -1, 1][n]; look(side * lerp(2.6, 1.6, k), lerp(3.4, 5.6, k), z - lerp(9.5, 11, k), side * .5, 4.9, z + 12, lerp(60, 72, k)); if (n === 2) { hemi.intensity *= 1.5; flashL.color.set(0xffc890); flashL.position.set(side * 5, 7, z - 6); flashL.intensity = 260; } shake(t, .05); speed = .55; if (n) flash = Math.max(flash, 1 - d / .16); if (n < 2) flash = Math.max(flash, smooth(L - .07, L, d) * .8); flashCol = '#fff'; } }; })();

// ===== 6 rebirth =====
const S6 = (() => { const g = G(), h = hero(); g.add(h); const s = spear(5); s.rotation.x = Math.PI / 2; h.userData.hand.add(s); const n = 140, r = rng(8), im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), n), P = [], c = new THREE.Color(), o = new THREE.Object3D(); im.frustumCulled = false; for (let i = 0; i < n; i++) { P.push([r() * 6.283, r(), r() * 9, .12 + r() * .24]); im.setColorAt(i, c.set([0xffe27a, 0xd86bff, 0xffffff][i % 3])); } g.add(im);
  const beam = [[3.4, .2, 0xffb020], [2.2, .22, 0xffd860], [5.2, .14, 0xd86bff]].map(([R, op, cl]) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 90, 28, 1, true), additive(cl, op)); b.position.set(0, 45, -7); g.add(b); return b; }); const rings = [0, 1, 2].map(() => { const q = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 48), additive(0xffe27a, .8)); q.rotation.x = -Math.PI / 2; g.add(q); return q; }); const b = burst(90, [0xffe27a, 0xd86bff, 0xffffff], 90, 24, .6); b.position.y = 5; g.add(b);
  return { g, r(t) { use('void', t + 4, 0, 0, 18); const X = BAR * .75, d = t - X, p = clamp(t / X); const u = h.userData, up = smooth(0, .9, d); u.rA.rotation.set(lerp(-.2 - p * .3, -2.95, smooth(0, .22, d)), 0, lerp(0, -.25, up)); u.lA.rotation.set(lerp(-.2, -.3, up), 0, lerp(.1, .9, up)); u.head.rotation.x = lerp(.35 * p, -.3, up); u.body.rotation.x = lerp(.12 * p, -.08, up); u.rL.rotation.x = up * .25; u.lL.rotation.x = -up * .3; h.position.y = up * 4.2 + (d > 0 ? Math.sin(t * 5) * .18 : 0); h.rotation.y = d > 0 ? (1 - outCubic(d / 1.1)) * -6.283 : 0;
    P.forEach((q, i) => { let R, y; if (d < 0) { const f = (q[1] + p * 1.7) % 1; R = 12 * (1 - f) + 2.2; y = 1 + q[2] * (1 - f) + f * 3; } else { const f = (q[1] + d * .9) % 1; R = 2.5 + 3.5 * f; y = f * 17; } const a = q[0] + t * 3.2; o.position.set(Math.cos(a) * R, y, Math.sin(a) * R); o.rotation.set(t * 3, t * 4, 0); o.scale.setScalar(o.position.z > 5.5 ? .0001 : q[3] * (d < 0 ? clamp((1 - ((q[1] + p * 1.7) % 1)) * 4) : 1)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.instanceMatrix.needsUpdate = true;
    beam.forEach((m, i) => { m.visible = d > 0; const w = outBack(d / .3) * (1 + Math.sin(t * 22 + i) * .05); m.scale.set(w, 1, w); }); rings.forEach((q, i) => { const f = ((d * 1.1 + i / 3) % 1); q.visible = d > 0; q.position.y = .1 + f * 9; q.scale.setScalar(3 + f * 4); q.material.opacity = .8 * (1 - f); }); b.userData.update(d, -5, cam);
    hemi.intensity *= d < 0 ? lerp(.75, .4, p) : 1; sun.intensity *= d < 0 ? .45 : 1.1; flashL.color.set(0xffe0a0); flashL.position.set(0, 7, 6); flashL.intensity = d < 0 ? 60 * p : 90 + 500 * Math.exp(-d * 6);
    if (d < 0) { look(0, lerp(4.4, 4.1, p), lerp(15, 9.5, p), 0, lerp(5.2, 4.6, p), 0, 55); shake(t, .05 * p * p); } else { const q = d / (2 * BAR - X); look(Math.sin(q * .6) * 5, lerp(3.4, 4.6, q), lerp(14.5, 17.5, q), 0, lerp(7.4, 8.6, q), 0, 58); shake(t, .6 * Math.exp(-d * 6)); flash = Math.max(flash, 1 - d / .22); } } }; })();

// ===== 7 end card =====
const S7 = (() => { const g = G(), h = hero(); h.position.set(-1.6, 0, 3); g.add(h); const s = spear(4); s.rotation.x = Math.PI / 2; h.userData.hand.add(s); const M = [['giant', 0xf0641e, 0x7a2412, 0, -12, 1.55], ['ogre', 0xff4d4d, 0x9a1622, -9, -5, 1.05], ['ogre', 0xffa726, 0xb8600a, 9, -5, 1.05], ['slime', 0x37d67a, 0x1a8f4c, 4.6, 1.5, .95], ['slime', 0x3fc3ff, 0x1577b8, -6.2, 1.2, .85]].map(([k, a, b, px, pz, sc]) => { const m = monster(k, a, b); m.scale.setScalar(sc); m.position.set(px, 0, pz); m.userData.o = [px, pz]; g.add(m); return m; });
  return { g, r(t) { use('grass', t + 20, 0, 0, 30); M.forEach((m, i) => { stomp(m, t * 5 + i * 1.3, i < 3 ? .55 + .2 * Math.sin(t * 5 + i) : 0); m.rotation.y = -m.userData.o[0] * .03; }); const u = h.userData; u.rA.rotation.x = -2.9 + Math.sin(t * 7) * .12; u.rA.rotation.z = -.2; u.lA.rotation.z = .55; u.lA.rotation.x = .1; u.body.rotation.y = .1; h.position.y = Math.abs(Math.sin(t * Math.PI / BEAT)) * .22; const q = clamp(t / 5); look(lerp(1.2, -.6, q), lerp(4.4, 4.8, q), lerp(27, 24.5, outCubic(q)), 0, lerp(5.2, 5.0, q), 0, 60); shake(t, .5 * Math.exp(-t * 7)); flash = Math.max(flash, 1 - t / .16); } }; })();
const SC = [S1, S2, S3, S4, S5, S6, S7];

// ===== 2D overlay =====
function word(str, cx, cy, size, t, o = {}) { if (t < 0) return; const k = outBack(t / .2), s = lerp(.2, 1, k); x.save(); x.translate(cx, cy); x.rotate((o.rot ?? -.04) + (1 - clamp(t / .2)) * .15); x.scale(s, s); x.globalAlpha = clamp(t / .06); x.font = `${size}px Guy`; const w = x.measureText(str).width, mw = o.max ?? 940; if (w > mw) { x.scale(mw / w, mw / w); } x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = o.stroke ?? '#170b33'; x.lineWidth = size * .24; x.strokeText(str, 0, size * .07); x.strokeText(str, 0, 0); const g = x.createLinearGradient(0, -size * .5, 0, size * .45); (o.fill ?? ['#ffffff', '#ffffff']).forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c)); x.fillStyle = g; x.fillText(str, 0, 0); x.restore(); }
const GOLD = ['#fff6a8', '#ffd21f', '#ff9d0a'], ICE = ['#ffffff', '#8df0ff', '#36b6ff'], RED = ['#ffd36b', '#ff6a2a', '#ff2e3e'], PUR = ['#ffffff', '#f0a8ff', '#c04dff'];
let icon = null; export const setIcon = i => icon = i;
function overlay(n, t) {
  if (n === 0) { if (t < .98) word('ONE SPEAR.', 540, 340, 170, t + .12, { fill: GOLD }); else if (t < 2.2) { word('ONE GIANT', 540, 280, 150, t - .98); word('MONSTER!', 540, 445, 195, t - 1.3, { fill: RED }); } }
  if (n === 1) { word('THROW', 540, 340, 190, t - .02); word('SPEARS!', 540, 535, 230, t - .3, { fill: GOLD }); }
  if (n === 2) { word('GET BETTER', 540, 330, 160, t - .02); word('SPEARS!', 540, 510, 225, t - .35, { fill: ICE }); }
  if (n === 3) { word('DEFEAT MORE', 540, 330, 150, t - .02); word('MONSTERS!', 540, 505, 200, t - .4, { fill: RED }); }
  if (n === 4) { word('REACH', 540, 320, 150, t - .02); word('BETTER AREAS!', 540, 480, 180, t - .3, { fill: GOLD }); }
  if (n === 5) { const X = BAR * .75; if (t < X) word('THEN...', 540, 420, 170, t - .55, { rot: 0 }); else word('REBIRTH!', 540, 400, 260, t - X, { fill: GOLD, rot: -.03 }); }
  if (n === 6) { const Y = icon ? 90 : 0; word('TROW SPEAR', 540, 400 + Y, 190, t - .05, { fill: GOLD, max: 930 }); word('FOR MONSTERS !', 540, 565 + Y, 160, t - .3, { max: 930 });
    const b = t - 1.45; if (b > 0) { const p = outBack(b / .25) * (1 + .035 * Math.sin(b * Math.PI * 2 / (BEAT * 2))); x.save(); x.translate(540, 1345); x.scale(p, p); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 24; x.shadowOffsetY = 12; x.fillStyle = '#170b33'; x.beginPath(); x.roundRect(-385, -92, 770, 184, 46); x.fill(); x.shadowColor = 'transparent'; const q = x.createLinearGradient(0, -80, 0, 80); q.addColorStop(0, '#5bf07a'); q.addColorStop(1, '#17b84a'); x.fillStyle = q; x.beginPath(); x.roundRect(-370, -78, 740, 156, 38); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-310, -42); x.lineTo(-240, 0); x.lineTo(-310, 42); x.closePath(); x.fill(); x.font = '78px Guy'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = '#0b6b2a'; x.lineWidth = 14; x.strokeText('PLAY ON ROBLOX', 42, 6, 540); x.fillText('PLAY ON ROBLOX', 42, 6, 540); x.restore(); }
    if (icon && t > .75) { const p = outBack((t - .75) / .28), S = 230; x.save(); x.translate(540, 238); x.rotate(-.03); x.scale(p, p); x.fillStyle = '#170b33'; x.beginPath(); x.roundRect(-S / 2 - 14, -S / 2 - 14, S + 28, S + 28, 50); x.fill(); x.beginPath(); x.roundRect(-S / 2, -S / 2, S, S, 38); x.clip(); x.drawImage(icon, -S / 2, -S / 2, S, S); x.restore(); }
    if (t > 1.8) { x.save(); x.globalAlpha = smooth(1.8, 2, t); x.font = '900 46px Inter'; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = 12; x.strokeStyle = '#170b33'; x.strokeText('by dissak_yt', 540, 1505); x.fillStyle = '#fff'; x.fillText('by dissak_yt', 540, 1505); x.restore(); } }
}
const r0 = rng(77), LN = Array.from({ length: 46 }, () => [r0() * 6.283, r0(), .3 + r0() * .7]);
export function frame(f) {
  const T = f / FPS + 1e-5; let n = 0; CUTS.forEach((c, i) => { if (i < 7 && T >= c) n = i; }); const t = T - CUTS[n]; flash = 0; speed = 0; flashL.intensity = 0; flashL.color.set(0xffd080); SC.forEach((s, i) => s.g.visible = i === n); SC[n].r(t); gl.render(scene, cam); x.globalAlpha = 1; x.drawImage(gl.domElement, 0, 0);
  if (speed) { x.save(); x.translate(540, 960); x.fillStyle = '#fff'; LN.forEach(([a, p, w], i) => { const q = (p + T * 3.1) % 1, R = 620 + q * 500, L = 330 * w; x.globalAlpha = speed * .5 * Math.sin(q * Math.PI); x.save(); x.rotate(a + Math.floor(p + T * 3.1) * 1.7); x.beginPath(); x.moveTo(R, 0); x.lineTo(R + L, -5 * w - 2); x.lineTo(R + L, 5 * w + 2); x.fill(); x.restore(); }); x.restore(); }
  const v = x.createRadialGradient(540, 960, 700, 540, 960, 1250); v.addColorStop(0, 'rgba(10,0,30,0)'); v.addColorStop(1, 'rgba(10,0,30,.42)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
  if (flash > 0) { x.globalAlpha = clamp(flash); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.globalAlpha = 1; }
  overlay(n, t);
  x.save(); x.globalAlpha = .9; x.font = '700 28px Inter'; x.textAlign = 'center'; x.shadowColor = 'rgba(0,0,0,.85)'; x.shadowBlur = 9; x.fillStyle = '#fff'; for (let i = 0; i < 2; i++) x.fillText('Animated trailer, not gameplay footage', 540, 1562); x.restore();
}
window.TRAILER = { frame, setIcon, total: Math.round(CUTS[7] * FPS), CUTS };
