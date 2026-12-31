// Blocky toy characters built from a short description in episode.json.
import * as T from 'three';
import { V, DEG, mat, glowMat, rbox, box, cyl, sph, tor, taper, mesh, rng, hash, clamp, lerp, smooth, wander, halo, blob, tex, speckle } from './kit.js';
import { track } from './timeline.js';

let stoneC = {}; const stoneTex = b => stoneC[b] ||= tex(512, 512, (g, w, h) => { const R = rng(6); g.fillStyle = b ? '#909090' : '#e6e0d6'; g.fillRect(0, 0, w, h); speckle(g, w, h, 700, b ? ['#404040', '#d8d8d8'] : ['#6f675d', '#ffffff', '#8d8478'], 2, 26, R, .5); for (let i = 0; i < 26; i++) { let x = R() * w, y = R() * h; g.strokeStyle = b ? '#000' : '#2b2520'; g.globalAlpha = .85; g.lineWidth = 1 + R() * 3; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (R() - .5) * 110; y += (R() - .5) * 110; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; }, { srgb: !b });
const BUILD = {
  child: { thigh: .2, shin: .19, foot: .085, legW: .15, legD: .16, hipX: .092, torsoH: .4, torsoW: .4, torsoD: .25, armU: .185, armL: .17, armW: .115, headW: .5, headH: .47, headD: .44, neck: .035, hand: .1, finger: .055, eye: .066 },
  adult: { thigh: .4, shin: .38, foot: .1, legW: .17, legD: .19, hipX: .12, torsoH: .62, torsoW: .5, torsoD: .29, armU: .34, armL: .32, armW: .135, headW: .43, headH: .5, headD: .4, neck: .07, hand: .125, finger: .1, eye: .058 },
};
// degrees. z of shoulders = away from the body. x negative = forward.
const POSES = {
  stand: { shR: [2, 0, 9], shL: [2, 0, 9], elR: [-14, 0, 0], elL: [-14, 0, 0] },
  calm: { shR: [4, 0, 7], shL: [4, 0, 7], elR: [-8, 0, 0], elL: [-8, 0, 0], neck: [4, 0, 0] },
  loom: { spine: [10, 0, 0], shR: [-6, 0, 16], shL: [-6, 0, 16], elR: [-32, 0, 0], elL: [-32, 0, 0], neck: [-4, 0, 0] },
  welcome: { shR: [-12, 0, 24], shL: [-12, 0, 24], elR: [-38, 0, 0], elL: [-38, 0, 0] },
  crouch: { spine: [46, 0, 0], neck: [-26, 0, 0], hipR: [-98, 0, 8], hipL: [-62, 0, 8], knR: [112, 0, 0], knL: [122, 0, 0], shR: [-30, 0, 12], shL: [-10, 0, 26], elR: [-20, 0, 0], elL: [-50, 0, 0] },
  bend: { spine: [52, 0, 0], neck: [-26, 0, 0], hipR: [-34, 0, 5], hipL: [-26, 0, 5], knR: [48, 0, 0], knL: [44, 0, 0], shR: [-40, 0, 6], shL: [-6, 0, 24], elR: [-10, 0, 0], elL: [-44, 0, 0] },
  lie: { lie: 1, shR: [-20, 0, 38], shL: [10, 0, 52], elR: [-40, 0, 0], elL: [-20, 0, 0], hipR: [-12, 0, 8], hipL: [-4, 0, 14], knR: [22, 0, 0], knL: [10, 0, 0] },
  sit: { spine: [6, 0, 0], shR: [22, 0, 24], shL: [22, 0, 24], elR: [-12, 0, 0], elL: [-12, 0, 0], hipR: [-84, 0, 14], hipL: [-88, 0, 14], knR: [26, 0, 0], knL: [12, 0, 0] },
  scared: { spine: [-4, 0, 0], shR: [-38, 0, 6], shL: [-38, 0, 6], elR: [-98, 0, 0], elL: [-98, 0, 0], neck: [2, 0, 0] },
  menace: { spine: [14, 0, 0], neck: [-10, 0, 0], shR: [-62, 0, 40], shL: [-62, 0, 40], elR: [-72, 0, 0], elL: [-72, 0, 0] },
  offer: { shR: [-52, 0, 4], elR: [-34, 0, 0], shL: [2, 0, 9], elL: [-14, 0, 0] },
  carry: { shR: [-30, 0, 12], elR: [-52, 0, 0], shL: [2, 0, 9], elL: [-14, 0, 0] },
  float: { shR: [6, 0, 34], shL: [-4, 0, 40], elR: [-30, 0, 0], elL: [-46, 0, 0], hipR: [-24, 0, 6], hipL: [-8, 0, 8], knR: [40, 0, 0], knL: [26, 0, 0], neck: [12, 0, 0] },
};
const JOINTS = ['hips', 'spine', 'neck', 'shR', 'shL', 'elR', 'elL', 'hipR', 'hipL', 'knR', 'knL'];
const poseVec = p => { const q = typeof p === 'string' ? POSES[p] : { ...(POSES[p.base] || {}), ...p }; if (!q) throw new Error('Unknown pose ' + p); return [...JOINTS.flatMap(j => q[j] || [0, 0, 0]), q.lie || 0]; };
// mouth: [half width, corner lift, open, lip thickness]   brow: [height, inner tilt]
const FACES = {
  neutral: { m: [.05, .004, 0, .009], b: [0, 0] }, smile: { m: [.085, .034, .004, .01], b: [.008, -2] }, happy: { m: [.085, .03, .05, .008], b: [.02, -4] },
  wide: { m: [.135, .05, .012, .008], b: [.018, -3] }, grin: { m: [.155, .055, .046, .007], b: [.006, 6] }, curious: { m: [.034, .002, .012, .009], b: [.024, -5] },
  scared: { m: [.052, -.016, .05, .008], b: [.03, -20] }, gasp: { m: [.042, -.002, .085, .008], b: [.042, -16] }, sad: { m: [.055, -.026, 0, .009], b: [.012, -18] },
  sleepy: { m: [.036, -.004, .008, .008], b: [-.006, -6] }, calm: { m: [.06, .012, 0, .009], b: [0, 0] }, angry: { m: [.08, -.02, .03, .009], b: [-.02, 22] },
};
const faceVec = n => { const f = typeof n === 'string' ? FACES[n] : n; return [...f.m, ...f.b]; };

function buildHand(B, s, skin, { long = false, web = null, nails = null } = {}) {
  const g = new T.Group(), L = B.hand, w = L * .95, th = L * .5, fl = B.finger; mesh(rbox(th, L, w, .02), skin, [0, -L / 2, 0], [0, 0, 0], 1, g);
  const fingers = [], n = 3, fw = w / n;
  for (let i = 0; i < n; i++) {
    const a = new T.Group(), len = fl * (i === 1 ? 1.12 : 1); a.position.set(0, -L + .01, (i - 1) * fw * .98); g.add(a); mesh(rbox(th * .82, len * .62, fw * .86, .012), skin, [0, -len * .28, 0], [0, 0, 0], 1, a);
    const b = new T.Group(); b.position.y = -len * .55; a.add(b); mesh(rbox(th * .72, len * .6, fw * .78, .012), skin, [0, -len * .26, 0], [0, 0, 0], 1, b);
    if (nails) mesh(taper(.006, .01, th * .5, fw * .55, len * .4), nails, [0, -len * .68, 0], [0, 0, 0], 1, b);
    if (web && i < n - 1) mesh(rbox(th * .3, len * .5, fw * .6, .005), web, [0, -len * .22, fw * .5], [0, 0, 0], 1, a);
    fingers.push([a, b]);
  }
  const ta = new T.Group(); ta.position.set(0, -L * .3, w * .5); ta.rotation.x = -.75; g.add(ta); mesh(rbox(th * .8, fl * .9, fw * .85, .012), skin, [0, -fl * .4, 0], [0, 0, 0], 1, ta);
  g.userData.curl = c => { fingers.forEach(([a, b], i) => { a.rotation.z = -s * c * (1.35 - i * .06); b.rotation.z = -s * c * 1.5; }); ta.rotation.set(-.75 + c * .45, 0, -s * c * .9); };
  g.userData.curl(.12); return g;
}

export class Character {
  constructor(spec, name) {
    const B = { ...BUILD[spec.build || 'adult'], ...(spec.size || {}) }; this.B = B; this.spec = spec; this.name = name; this.seed = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 97; const R = rng(this.seed + 5);
    const skin = this.skin = spec.stone ? mat(spec.skin, { map: stoneTex(false), bump: stoneTex(true), bumpScale: 4, rough: .7 }) : mat(spec.skin, { rough: spec.wet ? .34 : .55 });
    const root = this.root = new T.Group(), body = this.body = new T.Group(), hips = this.hips = new T.Group(), spine = this.spine = new T.Group(); root.add(body); body.add(hips); hips.add(spine);
    const top = spec.coat || spec.shirt || { color: '#888' }, topM = mat(top.color, { rough: spec.wet ? .3 : .78 }), topD = mat('#' + new T.Color(top.color).multiplyScalar(.5).getHexString(), { rough: spec.wet ? .34 : .8 });
    const legM = mat(spec.trousers || '#333', { rough: spec.wet ? .35 : .8 }), shoeM = mat(spec.shoes || '#442', { rough: .5 });
    // torso
    const q = spec.round ? 2.2 : 1, tw = B.torsoW, th = B.torsoH, td = B.torsoD; this.chest = new T.Group(); spine.add(this.chest);
    mesh(rbox(tw, th, td, spec.round ? .11 : .055, spec.round ? 6 : 4), topM, [0, th / 2 + .01, 0], [0, 0, 0], 1, this.chest);
    mesh(rbox(tw * .95, .12, td * .96, .04), spec.coat ? topM : legM, [0, -.01, 0], [0, 0, 0], 1, hips);
    if (spec.shirt && !spec.shirt.plain) {
      for (const s of [-1, 1]) mesh(rbox(tw * .2, .035, td * .32, .012), mat(new T.Color(top.color).multiplyScalar(.82).getHex(), { rough: .8 }), [s * tw * .13, th - .002, td * .36], [.55, s * -.25, s * .5], 1, this.chest);
      for (let i = 0; i < 3; i++) mesh(cyl(.011, .011, .01, 12), mat('#fff6d8', { rough: .4 }), [0, th * (.74 - i * .2), td / 2 + .003], [Math.PI / 2, 0, 0], 1, this.chest);
      mesh(rbox(tw * .24, th * .2, .014, .006), mat(new T.Color(top.color).multiplyScalar(.86).getHex(), { rough: .8 }), [tw * .24, th * .6, td / 2 + .002], [0, 0, 0], 1, this.chest);
      mesh(rbox(tw * 1.01, .04, td * 1.01, .015), mat('#3a2a1c', { rough: .5 }), [0, .035, 0], [0, 0, 0], 1, this.chest); mesh(rbox(.05, .045, .015, .008), mat('#d9b04a', { rough: .3, metal: .7 }), [0, .035, td / 2 + .006], [0, 0, 0], 1, this.chest);
    }
    this.hem = [];
    if (spec.coat) this.coat(B, topM, topD, R);
    // legs
    const leg = s => {
      const a = new T.Group(); a.position.set(s * B.hipX, 0, 0); hips.add(a); mesh(rbox(B.legW, B.thigh + .05, B.legD, .035 * q), legM, [0, -B.thigh / 2, 0], [0, 0, 0], 1, a);
      const k = new T.Group(); k.position.y = -B.thigh; a.add(k); mesh(rbox(B.legW * .94, B.shin + .04, B.legD * .94, .032 * q), legM, [0, -B.shin / 2 + .005, 0], [0, 0, 0], 1, k);
      mesh(rbox(B.legW * 1.04, B.foot, B.legD * 1.55, .035), shoeM, [0, -B.shin - B.foot / 2 + .012, B.legD * .24], [0, 0, 0], 1, k); mesh(rbox(B.legW * 1.08, .022, B.legD * 1.6, .01), mat(spec.sole || '#efe9da', { rough: .6 }), [0, -B.shin - B.foot + .02, B.legD * .24], [0, 0, 0], 1, k);
      return [a, k];
    };
    [this.hipR, this.knR] = leg(-1);[this.hipL, this.knL] = leg(1);
    // arms
    const arm = s => {
      const a = new T.Group(); a.position.set(s * (tw / 2 + B.armW * .34), th - B.armW * .55, 0); spine.add(a); const long = !!spec.coat, sl = mat(spec.shirt ? spec.shirt.color : top.color, { rough: spec.wet ? .3 : .78 });
      if (long) mesh(rbox(B.armW * 1.12, B.armU + .07, B.armW * 1.15, .04 * q), sl, [0, -B.armU / 2 + .02, 0], [0, 0, 0], 1, a);
      else { mesh(rbox(B.armW * 1.14, B.armU * .82, B.armW * 1.18, .035 * q), sl, [0, -B.armU * .3, 0], [0, 0, 0], 1, a); mesh(rbox(B.armW * .84, B.armU, B.armW * .86, .03 * q), skin, [0, -B.armU * .55, 0], [0, 0, 0], 1, a); }
      const e = new T.Group(); e.position.y = -B.armU; a.add(e);
      if (long) { mesh(taper(B.armW * 1.5, B.armW * 1.55, B.armW * 1.06, B.armW * 1.1, B.armL * .92, .12), sl, [0, -B.armL * .42, 0], [0, 0, 0], 1, e); mesh(taper(B.armW * 1.62, B.armW * 1.66, B.armW * 1.5, B.armW * 1.56, .05, .2), topD, [0, -B.armL * .86, 0], [0, 0, 0], 1, e); mesh(rbox(B.armW * .8, B.armL * .3, B.armW * .82, .03), skin, [0, -B.armL * .9, 0], [0, 0, 0], 1, e); const d = new T.Object3D(); d.position.set(s * .06, -B.armL * .92, -.05); e.add(d); this.hem.push(d); }
      else mesh(rbox(B.armW * .82, B.armL + .03, B.armW * .84, .03 * q), skin, [0, -B.armL / 2, 0], [0, 0, 0], 1, e);
      const h = buildHand(B, s, skin, spec.webbed ? { web: mat('#' + new T.Color(spec.skin).multiplyScalar(.6).getHexString(), { rough: .3 }), nails: mat('#1d2b1e', { rough: .25 }) } : spec.claws ? { nails: mat('#1a1512', { rough: .25 }) } : {}); h.position.y = -B.armL; e.add(h);
      return [a, e, h];
    };
    [this.shR, this.elR, this.handR] = arm(-1);[this.shL, this.elL, this.handL] = arm(1);
    // head
    const neck = this.neck = new T.Group(); neck.position.set(0, th + .005, 0); spine.add(neck); mesh(rbox(B.headW * .36, B.neck + .1, B.headD * .4, .03), skin, [0, B.neck / 2 - .01, 0], [0, 0, 0], 1, neck);
    const head = this.head = new T.Group(); head.position.y = B.neck; neck.add(head); const hc = this.hc = new T.Group(); hc.position.y = B.headH / 2; head.add(hc);
    mesh(rbox(B.headW, B.headH, B.headD, spec.round ? .19 : .1, spec.round ? 8 : 5), skin, [0, 0, 0], [0, 0, 0], 1, hc);
    this.face(B, spec, skin); this.hair(B, spec, R); this.extras(B, spec, R, skin, topM);
    if (spec.scale) root.scale.setScalar(spec.scale);
    this.drip = spec.coat && spec.coat.drip ? this.makeDrips() : null;
  }

  coat(B, M, D, R) {
    const tw = B.torsoW, th = B.torsoH, td = B.torsoD, c = this.chest, h = B.thigh + B.shin * .52, sk = this.skirt = new T.Group(); this.hips.add(sk);
    mesh(taper(tw * 1.42, td * 1.85, tw * 1.06, td * 1.14, h, .1), M, [0, -h / 2 + .1, 0], [0, 0, 0], 1, sk);
    mesh(taper(tw * 1.46, td * 1.9, tw * 1.39, td * 1.8, h * .16, .16), D, [0, -h + .1 + h * .07, 0], [0, 0, 0], 1, sk);
    // ragged wet hem
    for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, x = clamp(Math.cos(a) * 1.35, -1, 1) * tw * .7, z = clamp(Math.sin(a) * 1.35, -1, 1) * td * .9, l = .05 + R() * .09; mesh(taper(.012, .012, .075, .03, l, .15), D, [x, -h + .1 - l * .35, z], [0, -a + Math.PI / 2, 0], 1, sk); if (i % 2 === 0) { const d = new T.Object3D(); d.position.set(x, -h + .1 - l * .85, z); sk.add(d); this.hem.push(d); } }
    // open front, folds
    mesh(taper(.05, .02, .022, .02, h * .98, .1), mat('#07140d', { rough: .4 }), [0, -h / 2 + .09, td * .755], [-.165, 0, 0], 1, sk);
    for (const s of [-1, 1]) for (const k of [.42, .8]) mesh(taper(.045, .03, .02, .02, h * .8, .3), D, [s * tw * (.2 + k * .33), -h * .58 + .1, td * (.78 - .02)], [-.175, 0, s * -.12 * k], 1, sk);
    // chest: lapels, buttons, seam, high collar, belt
    for (const s of [-1, 1]) {
      mesh(taper(.02, .02, tw * .3, .026, th * .62, .12), D, [s * tw * .155, th * .7, td / 2 + .012], [0, 0, s * .2], 1, c);
      for (let i = 0; i < 3; i++) mesh(sph(.021, 14, 10), mat('#c9a13b', { rough: .25, metal: .85 }), [s * tw * .17, th * (.42 - i * .15), td / 2 + .012], [0, 0, 0], [1, 1, .6], c);
      mesh(rbox(tw * .27, .05, .03, .012), D, [s * tw * .3, .02, td / 2 + .012], [0, 0, 0], 1, c);
      mesh(rbox(tw * .34, .15, .045, .02), M, [s * tw * .235, th + .045, td * .22], [.15, s * -.75, s * -.12], 1, c);
      mesh(rbox(.17, .05, td * 1.02, .024), D, [s * (tw / 2 - .02), th - .012, 0], [0, 0, s * -.16], 1, c);
    }
    mesh(rbox(tw * .74, .19, .045, .02), M, [0, th + .055, -td * .4], [-.12, 0, 0], 1, c); mesh(box(.012, th * .5, .01), mat('#07140d', { rough: .5 }), [0, th * .26, td / 2 + .002], [0, 0, 0], 1, c);
  }

  face(B, spec, skin) {
    const f = this.faceG = new T.Group(); this.hc.add(f); const z = B.headD / 2, e = spec.eyes || {}, r = B.eye * (e.size || 1); this.eyes = [];
    for (const s of [-1, 1]) {
      const g = new T.Group(); g.position.set(s * B.headW * .215, B.headH * .03, z - r * .1); g.scale.set(r * .92, r * 1.16, r * .42); f.add(g);
      const ring = mesh(sph(1.1, 24, 16), mat('#' + new T.Color(spec.skin).multiplyScalar(e.glow ? .22 : .62).getHexString(), { rough: .6 }), [0, 0, -.16], [0, 0, 0], 1, g, false);
      const ball = new T.Group(); g.add(ball); const glow = e.glow;
      const sc = glow ? glowMat(glow, e.power || 2.2) : mat('#ffffff', { rough: .16 }); const scl = mesh(sph(1, 28, 18), sc, [0, 0, 0], [0, 0, 0], 1, g, false); scl.castShadow = false;
      const cap = (rad, ang, m) => mesh(new T.SphereGeometry(rad, 24, 10, 0, Math.PI * 2, 0, ang), m, [0, 0, 0], [Math.PI / 2, 0, 0], 1, ball, false);
      if (glow) { const c = cap(1.03, .3, new T.MeshBasicMaterial({ color: 0x050a02 })); c.scale.set(.62, 1, 1.5); }
      else { cap(1.02, .74 * (e.pupil || 1), mat(e.iris || '#3b2414', { rough: .12 })); cap(1.035, .42 * (e.pupil || 1), new T.MeshBasicMaterial({ color: 0x050302 })); }
      if (!glow) mesh(sph(.2, 10, 8), glowMat('#ffffff', 1.4), [-.3, .42, .93], [0, 0, 0], [1, 1, .4], g, false);
      const lidM = mat('#' + new T.Color(spec.skin).multiplyScalar(.86).getHexString(), { rough: .55, side: T.DoubleSide }); const lid = new T.Group(); g.add(lid); mesh(new T.SphereGeometry(1.09, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidM, [0, 0, 0], [0, 0, 0], 1, lid, false);
      const low = new T.Group(); g.add(low); mesh(new T.SphereGeometry(1.085, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), lidM, [0, 0, 0], [0, 0, 0], 1, low, false);
      const h = glow ? halo(glow, B.eye * 5.5, .55) : null; if (h) { h.position.set(s * B.headW * .215, B.headH * .03, z + .05); f.add(h); }
      const brow = mesh(rbox(r * 1.75, r * .36, .03, .01), mat(spec.brow || (spec.hair ? spec.hair.color : '#222'), { rough: .7 }), [0, 0, 0], [0, 0, 0], 1, f); this.eyes.push({ s, g, ball, lid, low, brow, h, scl, r });
    }
    const dk = '#' + new T.Color(spec.skin).multiplyScalar(.86).getHexString();
    if (!spec.snout) mesh(spec.nose === 'long' ? taper(.05, .16, .035, .04, .16, .2) : rbox(.05, .055, .05, .02), mat(dk, { rough: .5 }), [0, -B.headH * .1, z + (spec.nose === 'long' ? .05 : .008)], [0, 0, 0], 1, f);
    for (const s of [-1, 1]) mesh(rbox(.05, .11, .08, .024), skin, [s * (B.headW / 2 + .012), -.01, 0], [0, 0, 0], 1, f);
    if (spec.cheeks) for (const s of [-1, 1]) mesh(cyl(.042, .042, .004, 24), mat(spec.cheeks, { rough: .7, opacity: .55 }), [s * B.headW * .315, -B.headH * .135, z + .001], [Math.PI / 2, 0, 0], 1, f, false);
    // mouth: a strip whose shape is rewritten every frame
    const strip = (m, dz) => { const g = new T.BufferGeometry(), n = 18; g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 2 * 3), 3)); const nn = new Float32Array(n * 2 * 3); for (let i = 0; i < n * 2; i++) nn[i * 3 + 2] = 1; g.setAttribute('normal', new T.BufferAttribute(nn, 3)); const ix = []; for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); const o = new T.Mesh(g, m); o.position.set(0, -B.headH * .255, z + dz); o.frustumCulled = false; f.add(o); return (top, bot, w) => { const p = g.attributes.position; for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1; p.setXYZ(i * 2, u * w, top(u), 0); p.setXYZ(i * 2 + 1, u * w, bot(u), 0); } p.needsUpdate = true; }; };
    this.mouth = [strip(new T.MeshStandardMaterial({ color: spec.lip || 0x3a1210, roughness: .5, side: T.DoubleSide }), .003), strip(mat(spec.wet ? '#d9e3b4' : '#ffffff', { rough: .3, side: T.DoubleSide, unique: true }), .005), strip(mat('#c9525a', { rough: .5, side: T.DoubleSide, unique: true }), .0045)];
  }
  setMouth([w, c, o, th]) {
    const base = u => c * (u * u - .45), len = u => Math.pow(Math.max(0, 1 - u * u), .55), k = this.spec.mouthScale || 1, toothy = this.spec.teeth;
    const zig = u => toothy ? .55 + .45 * Math.abs(((u * w * 34) % 1 + 1) % 1 * 2 - 1) : 1, top = u => (base(u) + th * len(u)) * k, bot = u => (base(u) - (th + o) * len(u)) * k;
    this.mouth[0](top, bot, w * k); const tv = clamp((o - .008) / .02); this.mouth[1](u => top(u) - .002, u => top(u) - .002 - Math.min(o * .5, .026) * len(u) * tv * zig(u), w * k * .96); this.mouth[2](u => Math.min(top(u), bot(u) + o * .36 * len(u) * tv * (1 - u * u)), u => bot(u) + .001, w * k * .6);
  }

  hair(B, spec, R) {
    const H = spec.hair; if (!H) return; const w = B.headW, h = B.headH, d = B.headD, hc = this.hc, m = mat(H.color, { rough: H.style.includes('wet') ? .16 : .72 }), m2 = mat('#' + new T.Color(H.color).offsetHSL(.01, .02, .045).getHexString(), { rough: H.style.includes('wet') ? .14 : .72 }); this.strands = [];
    if (H.style === 'short') {
      mesh(rbox(w * 1.07, h * .36, d * 1.08, .09, 4), m, [0, h * .39, -d * .02], [0, 0, 0], 1, hc); mesh(rbox(w * 1.06, h * .66, d * .36, .07, 4), m, [0, h * .13, -d * .37], [0, 0, 0], 1, hc);
      for (const s of [-1, 1]) { mesh(rbox(.05, h * .3, d * .3, .02), m, [s * w * .515, h * .16, d * .06], [0, 0, 0], 1, hc); }
      const n = 6; for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1; mesh(taper(.02, .03, w / n * 1.3, .055, h * (.2 + .05 * hash(i + 3)), .2), i % 2 ? m : m2, [u * w * .43, h * (.245 + .03 * Math.abs(u)), d * .525], [-.16, 0, .22 - u * .12], 1, hc); }
      if (!(spec.extras || []).some(x => x === 'cap' || x === 'felt')) for (let i = 0; i < 7; i++) mesh(taper(.05, .04, .17, .15, .13, .3), i % 2 ? m2 : m, [((i % 4) / 3 - .5) * w * .72, h * .575, (i < 4 ? .2 : -.18) * d + R() * .03], [Math.PI + (i < 4 ? -.45 : .25), 0, (.5 - (i % 4) / 3) * .8], 1, hc);
    } else {
      const long = H.length || .85; mesh(rbox(w * 1.08, h * .26, d * 1.1, .1, 4), m, [0, h * .43, -.004], [0, 0, 0], 1, hc); mesh(rbox(w * 1.05, h * .95, d * .3, .07, 4), m, [0, 0, -d * .4], [0, 0, 0], 1, hc);
      const add = (ang, len, wd, rad = 1, y = h * .4, tilt = 0) => { const p = new T.Group(), x = clamp(Math.sin(ang) * 1.35, -1, 1) * w * .54 * rad, z = clamp(Math.cos(ang) * 1.35, -1, 1) * d * .54 * rad; p.position.set(x, y, z); p.rotation.set(0, ang, 0); hc.add(p); const q = new T.Group(); p.add(q); mesh(taper(.014, .012, wd, .042, len, .2), this.strands.length % 3 ? m : m2, [0, -len / 2 + .03, 0], [0, 0, 0], 1, q); const tip = new T.Object3D(); tip.position.y = -len + .03; q.add(tip); this.strands.push({ q, tilt, ph: R() * 6, tip }); if (this.strands.length % 5 === 0) this.hem.push(tip); };
      const n = 30; for (let i = 0; i < n; i++) { const a = lerp(.78, Math.PI * 2 - .78, i / (n - 1)); add(a, long * (.75 + R() * .4), .07 + R() * .04, 1 + R() * .06, h * (.38 + R() * .06), -.03 - R() * .05); }
      for (let i = 0; i < 14; i++) { const a = lerp(.95, Math.PI * 2 - .95, i / 13); add(a, long * (.5 + R() * .3), .06, 1.1, h * .46, -.06); }
      if (H.fringe !== false) for (const [a, l, wd] of [[.66, .62, .06], [-.66, .74, .065], [.42, .2, .05], [-.45, .26, .05], [.2, .13, .045], [-.18, .16, .05], [.02, .12, .05]]) add(a, h * l * 1.3, wd, 1.04, h * .47, .02);
    }
  }

  extras(B, spec, R, skin, topM) {
    const hc = this.hc, w = B.headW, h = B.headH, d = B.headD, has = n => (spec.extras || []).includes(n), dark = mat('#' + new T.Color(spec.skin).multiplyScalar(.55).getHexString(), { rough: .7 }), bone = mat('#d8cda6', { rough: .4 });
    if (has('horns')) for (const s of [-1, 1]) { mesh(taper(.075, .075, .05, .05, .13, .2), bone, [s * w * .3, h * .56, .04], [0, 0, s * -.35], 1, hc); mesh(taper(.05, .05, .01, .01, .15, .2), bone, [s * w * .42, h * .74, .05], [.1, 0, s * .15], 1, hc); }
    if (has('wolfEars')) for (const s of [-1, 1]) { mesh(taper(.13, .06, .02, .02, .2, .12), skin, [s * w * .33, h * .6, 0], [0, 0, s * -.2], 1, hc); mesh(taper(.07, .02, .01, .01, .13, .12), dark, [s * w * .33, h * .58, .03], [0, 0, s * -.2], 1, hc); }
    if (spec.snout) { mesh(rbox(w * .46, h * .28, .2, .045), skin, [0, -h * .16, d / 2 + .06], [0, 0, 0], 1, hc); mesh(rbox(.08, .05, .05, .02), mat('#111', { rough: .2 }), [0, -h * .05, d / 2 + .16], [0, 0, 0], 1, hc); for (const s of [-1, 1]) mesh(taper(.004, .004, .028, .02, .06, .2), bone, [s * w * .15, -h * .32, d / 2 + .13], [0, 0, 0], 1, hc); }
    if (has('fur')) for (let i = 0; i < 46; i++) { const a = R() * 6.28, y = R(); mesh(taper(.008, .008, .07, .035, .13, .15), i % 2 ? skin : dark, [Math.cos(a) * B.torsoW * .5, B.torsoH * y, Math.sin(a) * B.torsoD * .52], [0, -a + Math.PI / 2, 0], 1, this.chest); }
    if (has('mane')) for (let i = 0; i < 26; i++) { const a = R() * 6.28; mesh(taper(.01, .01, .09, .04, .2, .15), i % 2 ? skin : dark, [Math.cos(a) * w * .5, -h * .3 + R() * .16, Math.sin(a) * d * .5 - .03], [.2, -a + Math.PI / 2, 0], 1, hc); }
    if (has('wings')) for (const s of [-1, 1]) { const g = new T.Group(); g.position.set(s * .1, B.torsoH * .8, -B.torsoD * .55); g.rotation.set(0, s * .5, s * -.3); this.chest.add(g); for (let i = 0; i < 6; i++) mesh(taper(.03, .012, .09, .02, .5 + i * .06, .15), i % 2 ? topM : dark, [s * (.08 + i * .065), -.12 - i * .012, 0], [0, 0, s * (.5 - i * .11)], 1, g); }
    if (has('batWings')) for (const s of [-1, 1]) { const g = new T.Group(); g.position.set(s * .1, B.torsoH * .75, -B.torsoD * .5); g.rotation.set(0, s * .45, 0); this.chest.add(g); mesh(taper(.03, .03, .045, .045, .5, .2), dark, [s * .2, .12, 0], [0, 0, s * -1.1], 1, g); for (let i = 0; i < 4; i++) mesh(taper(.015, .01, .17, .016, .46 - i * .07, .12), skin, [s * (.1 + i * .11), -.05 + i * .045, 0], [0, 0, s * .12], 1, g); }
    if (has('spikes')) for (let i = 0; i < 6; i++) mesh(taper(.09, .05, .008, .008, .17 - i * .012, .12), mat('#c8532a', { rough: .4 }), [0, h * (.62 - i * .2), -d * (i < 1 ? 0 : .52)], [i < 1 ? 0 : -1.2 - i * .1, 0, 0], 1, hc);
    if (has('beard')) mesh(taper(.012, .012, .13, .07, .22, .15), mat('#1c1210', { rough: .8 }), [0, -h * .58, d * .32], [-.12, 0, 0], 1, hc);
    if (has('hat')) { const hm = mat('#231631', { rough: .75 }); mesh(cyl(.42, .44, .03, 28), hm, [0, h * .5, 0], [-.06, 0, 0], 1, hc); mesh(cyl(.13, .25, .24, 20), hm, [0, h * .74, 0], [-.05, 0, 0], 1, hc); mesh(cyl(.03, .135, .24, 16), hm, [.04, h * 1.16, -.05], [-.35, 0, -.35], 1, hc); mesh(cyl(.254, .258, .05, 24), mat('#7fe04a', { rough: .4, emissive: '#3a8a1c', ei: .6 }), [0, h * .56, 0], [-.05, 0, 0], 1, hc); }
    if (has('bigBeard')) { const c1 = mat(spec.beard || '#b9b4aa', { rough: .85 }), c2 = mat('#' + new T.Color(spec.beard || '#b9b4aa').multiplyScalar(.72).getHexString(), { rough: .85 }), L = spec.beardLen || .26; for (let i = 0; i < 34; i++) { const u = R() * 2 - 1, r = Math.floor(i / 12), l = L * (1.1 - Math.abs(u) * .45) * (.75 + R() * .45); mesh(taper(.008, .008, .085, .045, l, .2), i % 3 ? c1 : c2, [u * w * .47, -h * (.36 + r * .035) - l * .4, d * (.5 + r * .035) - Math.abs(u) * .05], [.1, 0, u * -.22 + (R() - .5) * .14], 1, hc); } for (const s of [-1, 1]) mesh(taper(.012, .02, .06, .045, .19, .2), c1, [s * .085, -h * .19, d * .55], [0, 0, s * 1.15], 1, hc); }
    if (has('felt')) { const m = mat(spec.hat || '#3a3128', { rough: .92 }); mesh(cyl(w * .78, w * .82, .03, 28), m, [0, h * .43, 0], [-.05, 0, .03], 1, hc); mesh(taper(w * 1.08, d * 1.1, w * .82, d * .82, h * .42, .16), m, [0, h * .62, -.01], [-.05, 0, .03], 1, hc); mesh(taper(w * 1.11, d * 1.13, w * 1.06, d * 1.08, .05, .1), mat('#1c1611', { rough: .7 }), [0, h * .47, -.004], [-.05, 0, .03], 1, hc); }
    if (has('cap')) { const m = mat(spec.hat || '#5a4632', { rough: .9 }); mesh(rbox(w * 1.14, h * .24, d * 1.16, .07, 4), m, [0, h * .5, -.01], [-.08, 0, 0], 1, hc); mesh(rbox(w * .84, .03, d * .36, .014), m, [0, h * .42, d * .66], [.16, 0, 0], 1, hc); }
    if (has('hood')) { const m = mat(spec.hoodColor || '#2b2320', { rough: .95 }), m2 = mat('#4a2f22', { rough: .9 }); mesh(rbox(w * 1.26, h * .32, d * 1.2, .09, 4), m, [0, h * .5, -d * .06], [-.1, 0, 0], 1, hc); mesh(rbox(w * 1.24, h * 1.12, d * .4, .08, 4), m, [0, -.02, -d * .46], [0, 0, 0], 1, hc); for (const s of [-1, 1]) mesh(rbox(.07, h * 1.0, d * 1.0, .03), m, [s * w * .6, -.01, -d * .06], [0, 0, s * .06], 1, hc); let y = h * .66; [[1.0, .2, -.02, 0], [.74, .2, -.05, .1], [.48, .2, -.11, .26], [.25, .22, -.2, .5]].forEach(([k, l, z, t]) => { mesh(taper(w * k, d * k, w * k * .7, d * k * .7, l, .14), m, [.03 * (1 - k), y + l * .3, z], [-t, 0, .12 * (1 - k)], 1, hc); y += l * .62; }); for (let i = 0; i < 9; i++) mesh(taper(.012, .02, .075, .04, .07 + R() * .06, .2), i % 2 ? m : m2, [(i / 8 - .5) * w * 1.18, h * .33, d * .56], [-.1, 0, 0], 1, hc); }
    if (has('hammer')) { const g = new T.Group(); g.position.set(-.04, -B.hand * .75, 0); g.rotation.set(1.35, 0, 0); this.handR.add(g); mesh(cyl(.018, .022, .8, 10), mat('#5d4026', { rough: .8 }), [0, .08, 0], [0, 0, 0], 1, g); mesh(rbox(.09, .1, .27, .02), mat('#83858a', { rough: .3, metal: .9 }), [0, .46, 0], [0, 0, 0], 1, g); }
    if (has('veins')) { const m = mat('#e4ecf6', { rough: .15, metal: 1, env: 5 }); for (let i = 0; i < 16; i++) mesh(new T.OctahedronGeometry(1, 0), m, [(R() - .5) * w * .9, (R() - .3) * h * .6, d * .5], [R() * 3, R() * 3, 0], .008 + R() * .014, hc); }
    if (has('tail')) { let g = this.hips; for (let i = 0; i < 6; i++) { const q = new T.Group(); q.position.set(0, i ? -.13 : 0, i ? 0 : -B.torsoD * .45); q.rotation.set(i ? -.22 : .85, 0, i ? .12 : 0); g.add(q); mesh(taper(.1 - i * .015, .1 - i * .015, .12 - i * .015, .12 - i * .015, .16, .2), skin, [0, -.07, 0], [0, 0, 0], 1, q); g = q; } if (has('spade')) mesh(taper(.01, .01, .12, .03, .13, .1), dark, [0, -.2, 0], [0, 0, 0], 1, g); }
  }

  makeDrips() {
    const N = 52, g = new T.InstancedMesh(sph(1, 12, 10), new T.MeshStandardMaterial({ color: '#cfeee4', roughness: .04, metalness: 0, emissive: '#5fae98', emissiveIntensity: .35, envMapIntensity: 2.2 }), N), r = new T.InstancedMesh(tor(1, .07, 6, 28), new T.MeshStandardMaterial({ color: '#dff6ee', roughness: .1, emissive: '#5fae98', emissiveIntensity: .25 }), N);
    g.frustumCulled = r.frustumCulled = false; g.castShadow = true; this.fx = new T.Group(); this.fx.add(g, r);
    const D = []; for (let i = 0; i < N; i++) D.push({ e: this.hem[i % this.hem.length], p: .9 + hash(i + 31) * 1.1, ph: hash(i * 3 + 7) * 2, s: .013 + hash(i + 77) * .013 }); return { g, r, D };
  }
  updateDrips(t, ground, on = 1) {
    const { g, r, D } = this.drip, M = new T.Matrix4(), q = new T.Quaternion(), rq = new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0)), w = V(0, 0, 0), zero = new T.Matrix4().makeScale(0, 0, 0);
    D.forEach((d, i) => {
      d.e.getWorldPosition(w); const c = ((t + d.ph + 20) % d.p), hang = d.p * .42, fall = c - hang, gy = ground(w.x, w.z), H = Math.max(.02, w.y - gy), tf = Math.sqrt(2 * H / 7.5);
      if (fall < 0) { const k = smooth(0, 1, c / hang) * on; M.compose(V(w.x, w.y - d.s * k * .9, w.z), q, V(d.s * k * .85, d.s * k * 1.35, d.s * k * .85)); g.setMatrixAt(i, M); }
      else if (fall < tf) { M.compose(V(w.x, w.y - 3.75 * fall * fall - d.s, w.z), q, V(d.s * .75 * on, d.s * (1.4 + fall * 2.5) * on, d.s * .75 * on)); g.setMatrixAt(i, M); } else g.setMatrixAt(i, zero);
      const k = (fall - tf) / .5; if (k > 0 && k < 1) { const s = (.02 + .1 * k) * on; M.compose(V(w.x, gy + .012, w.z), rq, V(s, s, s * (1 - k) * 1.6)); r.setMatrixAt(i, M); } else r.setMatrixAt(i, zero);
    }); g.instanceMatrix.needsUpdate = r.instanceMatrix.needsUpdate = true;
  }

  /** Hook this character to the keys written in episode.json. */
  animate(cfg, clock, world) {
    const K = [{ t: 0, dur: 0, ...cfg }, ...(cfg.keys || [])], p0 = cfg.pos || [0, 0, 0]; this.world = world; this.cfg = cfg;
    const vec = p => p.length === 2 ? [p[0], world.ground(p[0], p[1]), p[1]] : p;
    this.T = {
      pos: track(K, 'pos', clock, vec(p0), vec), rot: track(K, 'rot', clock, cfg.rot || 0), pose: track(K, 'pose', clock, poseVec('stand'), poseVec), face: track(K, 'face', clock, faceVec('neutral'), faceVec), eyes: track(K, 'eyes', clock, 1), gaze: track(K, 'gaze', clock, [0, 0]),
      curlR: track(K, 'curlR', clock, .14), curlL: track(K, 'curlL', clock, .14), hrR: track(K, 'handRotR', clock, [0, 0, 0]), hrL: track(K, 'handRotL', clock, [0, 0, 0]), tremble: track(K, 'tremble', clock, 0), glow: track(K, 'glow', clock, 1), tilt: track(K, 'tilt', clock, 0), poleR: track(K, 'poleR', clock, [-.6, -.7, -.5]), poleL: track(K, 'poleL', clock, [.6, -.7, -.5])
    };
    if (cfg.only) { const keep = this[cfg.only]; this.root.traverse(o => { if (!o.isMesh) return; let p = o; while (p && p !== keep) p = p.parent; o.visible = !!p; }); }
    // targets that can point at things: [x,y,z], "camera", "prop:cup", "actor:tomas"
    const tgt = name => { const ks = K.filter(k => k[name] !== undefined).map(k => ({ t: clock.at(k.t), d: k.dur ?? .5, v: k[name] })).sort((a, b) => a.t - b.t); return t => { let w = 0, v = null; for (const k of ks) { const p = k.d <= 0 ? (t >= k.t ? 1 : 0) : clamp((t - k.t) / k.d), e = p * p * (3 - 2 * p); if (p <= 0) continue; if (k.v == null) w *= 1 - e; else { const q = world.point(k.v, t); v = v && w > .001 ? v.clone().lerp(q, e) : q; w = lerp(w, 1, e); } } return { w, v }; }; };
    this.T.look = tgt('look'); this.T.reachR = tgt('reachR'); this.T.reachL = tgt('reachL');
  }
  blink(t) { const sd = this.seed + (this.world.seed || 0); let k = 0, c = -hash(sd) * 2; for (let i = 0; c < t + 1 && i < 40; i++) { c += 1.7 + hash(sd + i * 1.7) * 2.6; const d = Math.abs(t - c) / .075; if (d < 1) k = Math.max(k, 1 - d * d); } return k; }

  update(t) {
    const S = this.T, B = this.B, P = S.pose(t), J = {}, sd = this.seed; JOINTS.forEach((j, i) => J[j] = P.slice(i * 3, i * 3 + 3)); const lie = P[JOINTS.length * 3];
    const p = S.pos(t), a = S.pos(t - .02), b = S.pos(t + .02), v = Math.hypot(b[0] - a[0], b[2] - a[2]) / .04, walk = this.cfg.glide ? 0 : clamp(v / .45), dist = Math.hypot(p[0] - (this.cfg.pos || [0])[0], p[2] - (this.cfg.pos || [0, 0]).at(-1)), ph = dist * (3.3 / (B.thigh + B.shin));
    this.root.position.set(...p); this.root.rotation.set(0, S.rot(t) * DEG, 0);
    const br = Math.sin(t * 2.1 + sd), idle = 1 - walk * .6, w = (k, s) => wander(t * k, sd + s) * idle, tr = S.tremble(t) * .02;
    // walk cycle
    if (walk > .01) { const s = Math.sin(ph); J.hipR[0] += -30 * s * walk; J.hipL[0] += 30 * s * walk; J.knR[0] += 42 * Math.max(0, Math.cos(ph)) * walk; J.knL[0] += 42 * Math.max(0, -Math.cos(ph)) * walk; J.shR[0] += 34 * s * walk; J.shL[0] += -34 * s * walk; J.elR[0] -= 18 * walk; J.elL[0] -= 18 * walk; J.spine[0] += 4 * walk; J.spine[1] += 5 * s * walk; }
    const set = (o, r, s = 1) => o.rotation.set(r[0] * DEG, r[1] * DEG * s, r[2] * DEG * s);
    set(this.spine, [J.spine[0] + br * .7 + w(.6, 1) * 1.2, J.spine[1] + w(.5, 2) * 2.5, J.spine[2] + w(.45, 3) * 1.4]); this.hips.rotation.set(J.hips[0] * DEG, J.hips[1] * DEG, J.hips[2] * DEG);
    this.chest.scale.set(1 + br * .008, 1 + br * .012, 1 + br * .03);
    set(this.shR, [J.shR[0] + w(.8, 4) * 4 + br, J.shR[1], J.shR[2] + br * 1.2 + w(.6, 5) * 2], -1); set(this.shL, [J.shL[0] + w(.75, 6) * 4 + br, J.shL[1], J.shL[2] + br * 1.2 + w(.7, 7) * 2]); set(this.elR, [J.elR[0] + w(.9, 8) * 5, J.elR[1], J.elR[2]], -1); set(this.elL, [J.elL[0] + w(.85, 9) * 5, J.elL[1], J.elL[2]]);
    set(this.hipR, J.hipR, -1); set(this.hipL, J.hipL); set(this.knR, J.knR, -1); set(this.knL, J.knL);
    if (tr) { this.spine.rotation.z += Math.sin(t * 61) * tr; this.spine.rotation.x += Math.sin(t * 53 + 1) * tr * .7; }
    this.neck.rotation.set((J.neck[0] + w(.7, 10) * 2.2) * DEG, (J.neck[1] + w(.5, 11) * 5) * DEG, (J.neck[2] + S.tilt(t) + w(.55, 12) * 2) * DEG);
    // keep the lowest part on the ground
    const ry = lerp(this.groundY(), B.torsoD * .5, lie); this.body.position.set(0, ry + (walk ? Math.abs(Math.cos(ph)) * .012 * walk : 0) + (this.cfg.lift || 0) + (this.cfg.bob ? wander(t * .8, sd) * this.cfg.bob : 0), 0); this.body.rotation.set(-lie * 90 * DEG, 0, 0);
    this.root.updateMatrixWorld(true);
    // look at things: head first, eyes do the rest
    const L = S.look(t); let gx = S.gaze(t)[0] + wander(t * .9, sd + 20) * .1, gy = S.gaze(t)[1] + wander(t * .7, sd + 21) * .06;
    if (L.v && L.w > .001) {
      const q = this.neck.parent.worldToLocal(L.v.clone()).sub(this.neck.position).sub(V(0, B.headH * .5, 0)); const yaw = Math.atan2(q.x, q.z), pit = -Math.atan2(q.y, Math.hypot(q.x, q.z)), cy = clamp(yaw * .82, -1.15, 1.15), cp = clamp(pit * .8, -.75, this.cfg.maxNod ?? .45);
      this.neck.rotation.y = lerp(this.neck.rotation.y, cy + w(.5, 11) * .04, L.w); this.neck.rotation.x = lerp(this.neck.rotation.x, cp + w(.7, 10) * .025, L.w); gx += clamp(yaw - cy, -.5, .5) * L.w; gy += clamp(pit - cp, -.42, .42) * L.w;
    }
    this.root.updateMatrixWorld(true);
    for (const s of ['R', 'L']) { const Rch = S['reach' + s](t); if (Rch.v && Rch.w > .001) this.ik(s, Rch.v, Rch.w, V(...S['pole' + s](t))); const hr = S['hr' + s](t), h = this['hand' + s], m = s === 'R' ? -1 : 1; h.rotation.set(hr[0] * DEG + w(1.1, 13) * .05, hr[1] * DEG * m, hr[2] * DEG * m + w(.9, 14) * .04); h.userData.curl(S['curl' + s](t) + w(1.3, 15) * .03); }
    // face
    const F = S.face(t), ey = S.eyes(t), open = ey * (1 - (ey > 1.08 ? 0 : this.blink(t))); this.setMouth(F); const glow = S.glow(t);
    for (const e of this.eyes) {
      e.ball.rotation.set(clamp(gy, -.5, .5), clamp(gx, -.6, .6), 0); e.lid.rotation.x = lerp(1.62, -.12 - .55 * clamp(open, 0, 1.3), clamp(open, 0, 1.15)); e.low.rotation.x = lerp(-.25, .42, clamp(open, 0, 1.2)); e.lid.rotation.x = open <= .02 ? 1.5 : lerp(1.5, -.35, clamp(open, 0, 1.1));
      const B2 = B.headH * .03 + e.r * 1.62; e.brow.position.set(e.s * B.headW * .215, B2 + F[4] + (open < .5 ? -.01 : 0), B.headD / 2 + .008); e.brow.rotation.z = e.s * F[5] * DEG; if (e.h) e.h.material.uniforms.i.value = .55 * glow * clamp(open * 1.2);
      if (this.spec.eyes?.glow) e.scl.material.color.set(this.spec.eyes.glow).multiplyScalar((this.spec.eyes.power || 2.2) * glow);
    }
    if (this.strands) for (const s of this.strands) s.q.rotation.set(s.tilt + Math.sin(t * 1.15 + s.ph) * .022, 0, Math.sin(t * .9 + s.ph * 1.3) * .03);
    if (this.skirt) this.skirt.rotation.set(Math.sin(t * .8 + 1) * .012, 0, Math.sin(t * .7) * .014);
    this.root.updateMatrixWorld(true); if (this.drip) this.updateDrips(t, this.world.ground, this.cfg.drip ?? 1);
  }
  groundY() { // height of the hips so that the lowest foot / knee / seat touches the floor
    const B = this.B, y = (h, k) => { const a = h.rotation.x, b = a + k.rotation.x, kn = -B.thigh * Math.cos(a) * Math.cos(h.rotation.z), an = kn - B.shin * Math.cos(b); return Math.min(kn - B.legW * .4, an - B.foot * Math.abs(Math.cos(b)) - Math.max(0, Math.sin(b)) * B.legD * .9 + .008); };
    return -Math.min(y(this.hipR, this.knR), y(this.hipL, this.knL), -.075);
  }
  ik(s, target, w, pole) {
    const B = this.B, sh = this['sh' + s], el = this['el' + s], ws = this.root.scale.x, S = sh.getWorldPosition(V(0, 0, 0)), L1 = B.armU * ws, L2 = (B.armL + B.hand * .75) * ws; const d = target.clone().sub(S); let D = d.length(); const Dm = clamp(D, Math.abs(L1 - L2) + .01, L1 + L2 - .002), dir = d.normalize();
    pole = pole.clone().applyQuaternion(this.root.getWorldQuaternion(new T.Quaternion())); const pp = pole.sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize(); const ca = clamp((L1 * L1 + Dm * Dm - L2 * L2) / (2 * L1 * Dm), -1, 1), E = S.clone().add(dir.clone().multiplyScalar(L1 * ca)).add(pp.clone().multiplyScalar(L1 * Math.sqrt(1 - ca * ca))), W = S.clone().add(dir.clone().multiplyScalar(Dm));
    const aim = (from, to) => { const y = from.clone().sub(to).normalize(), z = pp.clone().negate(); z.sub(y.clone().multiplyScalar(z.dot(y))).normalize(); const x = y.clone().cross(z); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); };
    const put = (o, q) => { const pq = o.parent.getWorldQuaternion(new T.Quaternion()).invert(); o.quaternion.slerp(pq.multiply(q), w); o.updateMatrixWorld(true); };
    put(sh, aim(S, E)); put(el, aim(E, W));
  }
  /** middle of the palm, where a held thing sits */
  palm(s) { return this['hand' + s].localToWorld(V((s === 'R' ? 1 : -1) * .05, -this.B.hand * .8, 0)); }
  wrist(s) { return this['hand' + s].getWorldPosition(V(0, 0, 0)); }
}
