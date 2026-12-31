// SET "house": the Vodník's drowned cottage. Shelves of upside-down cups, a table, a doorway.
// Back wall z = -2.4, doorway in the wall z = 2.6, window in the wall x = -2.3.
import * as T from 'three';
import { V, U, NOISE, CUP, cupGeo, mat, glowMat, rbox, box, cyl, sph, tor, plane, taper, mesh, rng, hash, clamp, lerp, smooth, ease, wander, tex, woodTex, halo, fogSheet, shaft, particles, Batch, speckle } from './kit.js';
import { ribbon } from './set_lake.js';

const TOP = .62; // table height
/** letters scratched by hand, drawn as many thin jittery strokes */
function scratch(word) {
  const L = { Y: [[0, 0, .5, .48], [1, 0, .5, .48], [.5, .48, .48, 1]], O: [[.5, 0, .08, .3], [.08, .3, .1, .75], [.1, .75, .5, 1], [.5, 1, .92, .72], [.92, .72, .9, .28], [.9, .28, .5, 0]], U: [[.05, 0, .1, .7], [.1, .7, .45, 1], [.45, 1, .88, .72], [.88, .72, .93, 0]] };
  return tex(1024, 512, (g, w, h) => {
    const R = rng(5), n = word.length, cw = w * .84 / n; g.lineCap = 'round';
    const line = (x0, y0, x1, y1, lw, c, j) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); for (let k = 0; k <= 7; k++) { const u = k / 7, x = lerp(x0, x1, u) + (R() - .5) * j, y = lerp(y0, y1, u) + (R() - .5) * j; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); };
    [...word].forEach((ch, i) => (L[ch] || [[0, 0, 1, 1], [1, 0, 0, 1]]).forEach(s => { const P = [s[0], s[2]].map(x => w * .08 + i * cw + cw * (.1 + x * .78)), Q = [s[1], s[3]].map(y => h * (.1 + y * .8)); line(P[0], Q[0], P[1], Q[1], 54, 'rgba(24,14,8,.96)', 5); for (let k = 0; k < 8; k++) { const o = (R() - .5) * 52, e = R() * 34; line(P[0] + o, Q[0] + (R() - .5) * 16 - e * .4, P[1] + o * .8, Q[1] + (R() - .5) * 16 + e, 3 + R() * 9, k % 3 ? 'rgba(20,11,6,.95)' : 'rgba(235,215,180,.75)', 7); } }));
    for (let k = 0; k < 14; k++) { const x = R() * w, y = R() * h; line(x, y, x + (R() - .5) * 130, y + (R() - .5) * 60, 2, 'rgba(30,18,10,.5)', 4); }
  });
}

export function house(ctx) {
  const { scene, opts, clock } = ctx, up = [], late = [], root = new T.Group(); scene.add(root); const R = rng(opts.seed || 31), murk = new T.Color('#052a22');
  scene.fog = new T.FogExp2(murk, opts.fog ?? .13); scene.background = murk; scene.environment = ctx.engine.envRoom; scene.environmentIntensity = .07; U.uCaustic.value = opts.caustics ?? .85; U.uCausticCol.value.set('#8dffcf'); U.uRim.value.set('#2fd6a4').multiplyScalar(.2);
  const wall = mat('#ffffff', { map: woodTex('#5c6b55', '#101a14', 9, 7, true), rough: .8, env: .6 }), floorM = mat('#ffffff', { map: woodTex('#6a6a4e', '#10160f', 8, 17), rough: .62, env: .9 }), beam = mat('#3d4636', { rough: .85 }), shelfM = mat('#7d6a45', { rough: .7 }), dark = mat('#1d261f', { rough: .8 });
  // shell: walls do not cast shadows, so soft light still reaches the room
  const W = (g, m, p, r) => { const o = mesh(g, m, p, r, 1, root); o.castShadow = false; return o; };
  W(plane(5, 5.2), floorM, [0, 0, .1], [-Math.PI / 2, 0, 0]); W(plane(5, 3.1), wall, [0, 1.55, -2.4], [0, 0, 0]); W(plane(5.2, 3.1), wall, [2.3, 1.55, .1], [0, -Math.PI / 2, 0]); W(plane(5, 5.2), beam, [0, 3.05, .1], [Math.PI / 2, 0, 0]);
  { const s = new T.Shape([[-2.6, 0], [2.6, 0], [2.6, 3.1], [-2.6, 3.1]].map(p => new T.Vector2(...p))); s.holes.push(new T.Path([[-.75, 1.05], [.75, 1.05], [.75, 2.25], [-.75, 2.25]].map(p => new T.Vector2(...p)))); const g = new T.ShapeGeometry(s), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 5.2, uv.getY(i) / 3.1); W(g, wall, [-2.3, 0, 0], [0, Math.PI / 2, 0]); }
  { const s = new T.Shape([[-2.5, 0], [2.5, 0], [2.5, 3.1], [-2.5, 3.1]].map(p => new T.Vector2(...p))); s.holes.push(new T.Path([[-.62, 0], [.62, 0], [.62, 2.35], [-.62, 2.35]].map(p => new T.Vector2(...p)))); const g = new T.ShapeGeometry(s), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 5, uv.getY(i) / 3.1); W(g, wall, [0, 0, 2.6], [0, Math.PI, 0]); }
  const B = new Batch(mat('#ffffff', { vc: true, rough: .8 }));
  for (let i = 0; i < 6; i++) B.add(rbox(4.7, .2, .18, .03), i % 2 ? '#46503c' : '#3d4636', [0, 2.92, -2.1 + i * .88]);
  for (const x of [-2.2, 2.2]) for (const z of [-2.3, 2.5]) B.add(rbox(.22, 3.05, .22, .04), '#3d4636', [x, 1.52, z]);
  // window frame, door frame
  for (const [y, z, h, d] of [[1.65, -.78, 1.36, .1], [1.65, .78, 1.36, .1], [1.65, 0, 1.24, .05]]) B.add(rbox(.12, h, d, .02), '#7d6a45', [-2.27, y, z]); for (const y of [1.0, 1.65, 2.3]) B.add(rbox(y === 1.65 ? .09 : .16, y === 1.65 ? .05 : .11, 1.66, .02), '#7d6a45', [-2.27, y, 0]);
  for (const s of [-1, 1]) B.add(rbox(.16, 2.42, .2, .03), '#7d6a45', [s * .68, 1.21, 2.56]); B.add(rbox(1.62, .18, .24, .03), '#8a764e', [0, 2.44, 2.56]); B.add(rbox(1.3, .05, .3, .02), '#6a5a3a', [0, .025, 2.6]);
  // outside: glowing green water behind the window and the door
  const outM = k => new T.ShaderMaterial({ fog: false, uniforms: { uTime: U.uTime, k: { value: k } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `${NOISE} uniform float uTime,k;varying vec2 v;void main(){float n=fbm(v*vec2(3.,2.)+vec2(uTime*.06,uTime*.03));float ray=pow(max(0.,vn(vec2(v.x*9.+v.y*2.5+uTime*.12,1.))),2.);vec3 c=mix(vec3(.01,.13,.10),vec3(.16,.78,.52),pow(v.y,1.4)*(.45+n*.8)+ray*.3*v.y);gl_FragColor=vec4(c*k,1.);}` });
  mesh(plane(4.5, 3.6), outM(1.15), [-3.2, 1.9, 0], [0, Math.PI / 2, 0], 1, root, false); mesh(plane(4, 3.6), outM(opts.doorGlow ?? .55), [0, 1.5, 4.0], [0, Math.PI, 0], 1, root, false);
  const kelp = (x, z, h, n = 1) => { for (let k = 0; k < n; k++) { const g = new T.Group(); g.position.set(x + (hash(x * 7 + k) - .5) * .4, 0, z + (hash(z * 5 + k) - .5) * .3); root.add(g); let q = g; const N = 7, sg = []; for (let i = 0; i < N; i++) { const s = new T.Group(); s.position.y = i ? h / N : 0; q.add(s); mesh(taper(.12 - i * .009, .016, .112 - i * .009, .014, h / N * 1.12, .2), mat(i % 2 ? '#2c6b3a' : '#256034', { rough: .5 }), [0, h / N / 2, 0], [0, i * .3, 0], 1, s); if (i % 2) mesh(taper(.012, .01, .06, .012, .16, .2), mat('#37824a', { rough: .5 }), [.05, h / N * .6, 0], [0, 0, 2.2], 1, s); sg.push(s); q = s; } up.push(t => sg.forEach((s, i) => { s.rotation.z = Math.sin(t * .9 - i * .5 + x * 3 + k) * .1; s.rotation.x = Math.sin(t * .7 - i * .4 + z) * .06; })); } };
  kelp(-2.75, .35, 1.9, 2); kelp(-2.8, -.5, 2.2, 2); kelp(-1.05, 3.35, 1.2, 1); kelp(1.1, 3.5, 1.5, 1); kelp(-2.0, -2.05, .8, 2); kelp(2.05, -2.0, .95, 2); kelp(2.0, 2.2, .8, 2);

  // ---- cups
  const cols = ['#e8ead8', '#c9d8c4', '#9fc4b8', '#d9b48a', '#b5655a', '#7fa0b8', '#e2cf8e', '#8d7fa3'], cg = cupGeo(), cupM = mat('#ffffff', { rough: .28, env: 2.2, side: T.DoubleSide, unique: true }), slots = [];
  const shelf = (x0, x1, y, wallPos, axis) => { const len = x1 - x0, mid = (x0 + x1) / 2, P = axis === 'x' ? [mid, y, wallPos] : [wallPos, y, mid]; B.add(axis === 'x' ? rbox(len, .045, .34, .012) : rbox(.34, .045, len, .012), hash(y * 9) > .5 ? '#86724a' : '#7a6743', P); for (let u = x0 + .22; u < x1 - .1; u += .62) B.add(taper(.03, .04, .04, .24, .16, .1), '#5b4d31', axis === 'x' ? [u, y - .09, wallPos + (wallPos < 0 ? -.03 : .03)] : [wallPos, y - .09, u], [0, axis === 'x' ? (wallPos < 0 ? 0 : Math.PI) : Math.PI / 2, 0]); const n = Math.floor(len / .285); for (let i = 0; i < n; i++) { if (R() < .07) continue; const u = x0 + (i + .5) * len / n + (R() - .5) * .03, o = (R() - .5) * .06; slots.push({ p: axis === 'x' ? [u, y + .0225, wallPos + o] : [wallPos + o, y + .0225, u], r: R() * 6.28, s: .9 + R() * .22, c: cols[Math.floor(R() * cols.length)] }); } };
  for (const y of [.5, .92, 1.34, 1.76, 2.18, 2.58]) { shelf(-2.05, 2.05, y, -2.2, 'x'); shelf(-1.9, 1.6, y, 2.1, 'z'); if (y > .6) { shelf(-2.05, -.85, y, 2.4, 'x'); shelf(.85, 2.05, y, 2.4, 'x'); } }
  if (opts.floorCups !== false) for (const [x, z] of [[-1.5, -1.5], [-1.2, -1.75], [1.35, -1.45], [1.62, -1.2], [1.5, -1.75], [-1.75, .9], [1.7, .8]]) slots.push({ p: [x, 0, z], r: R() * 6, s: 1.1, c: cols[Math.floor(R() * cols.length)] });
  const inst = new T.InstancedMesh(cg, cupM, slots.length); inst.castShadow = inst.receiveShadow = true; inst.frustumCulled = false; root.add(inst);
  const flip = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI), knocks = (ctx.cfg.knocks || []).map(k => clock.at(k)), M = new T.Matrix4(), q1 = new T.Quaternion(), q2 = new T.Quaternion();
  const place = (i, dx, rot, tx, tz) => { const s = slots[i]; q1.setFromEuler(new T.Euler(tx, s.r + rot, tz)); q2.copy(q1).multiply(flip); M.compose(V(s.p[0], s.p[1] + CUP.h * s.s + dx, s.p[2]), q2, V(s.s, s.s, s.s)); inst.setMatrixAt(i, M); };
  slots.forEach((s, i) => { place(i, 0, 0, 0, 0); inst.setColorAt(i, new T.Color(s.c)); });
  // a third of the cups hold something alive: they rattle on every knock and leak a little light
  const live = slots.map((s, i) => i).filter(i => hash(i * 3.7 + 2) < .34), glows = live.filter((_, k) => k % 2 === 0).map(i => { const s = slots[i], h = halo('#9dffd6', .34, 0); h.position.set(s.p[0], s.p[1] + .02, s.p[2] + (s.p[2] < 0 ? .13 : 0) + (s.p[2] > 2.2 ? -.13 : 0)); if (Math.abs(s.p[0] - 2.1) < .1) h.position.x -= .13; root.add(h); return { h, i }; });
  up.push(t => { live.forEach(i => { let a = 0; for (const [n, k] of knocks.entries()) { const d = t - k - hash(i + n * 13) * .1; if (d > 0 && d < .5 && hash(i * 1.3 + n * 5.1) < .5) a = Math.max(a, Math.exp(-d * 8) * Math.sin(d * 46 + i)) || a; } const id = Math.max(0, wander(t * 2.1, i) - .72) * 1.2 * Math.sin(t * 50 + i); const w = a + id; place(i, Math.abs(w) * .022, w * .12, w * .11 * Math.sin(i * 2.4), w * .13 * Math.cos(i * 1.7)); }); inst.instanceMatrix.needsUpdate = true; glows.forEach(({ h, i }) => { let k = 0; for (const x of knocks) { const d = t - x; if (d > 0) k = Math.max(k, Math.exp(-d * 4)); } h.material.uniforms.i.value = .22 + .12 * Math.sin(t * 2 + i) + k * .4 * hash(i); }); });

  // ---- furniture and clutter
  const tb = opts.table; if (tb) { const [x, z] = tb, tm = mat('#ffffff', { map: woodTex('#8a6f45', '#1c150b', 5, 23, true), rough: .55, env: 1.1 }); mesh(rbox(1.36, .06, .8, .018), tm, [x, TOP - .03, z], [0, 0, 0], 1, root); for (const a of [-1, 1]) for (const b of [-1, 1]) mesh(taper(.06, .06, .09, .09, TOP - .06, .1), shelfM, [x + a * .57, (TOP - .06) / 2, z + b * .3], [0, 0, 0], 1, root); mesh(rbox(1.2, .1, .05, .012), shelfM, [x, TOP - .12, z + .31], [0, 0, 0], 1, root); mesh(rbox(1.2, .1, .05, .012), shelfM, [x, TOP - .12, z - .31], [0, 0, 0], 1, root); }
  else if (opts.stool !== false) { mesh(cyl(.2, .19, .05, 24), shelfM, [1.15, .4, -.95], [0, 0, 0], 1, root); for (let i = 0; i < 3; i++) mesh(cyl(.022, .028, .4, 8), beam, [1.15 + Math.cos(i * 2.09) * .13, .2, -.95 + Math.sin(i * 2.09) * .13], [Math.sin(i * 2.09) * .16, 0, -Math.cos(i * 2.09) * .16], 1, root); mesh(cg, mat('#b5655a', { rough: .28, env: 2, side: T.DoubleSide }), [1.15, .425 + CUP.h, -.95], [Math.PI, .6, 0], 1, root); }
  { // hanging lantern
    const g = new T.Group(); g.position.set(...(opts.lantern || [-.95, 2.75, -.7])); root.add(g); mesh(cyl(.008, .008, .5, 6), dark, [0, -.2, 0], [0, 0, 0], 1, g); const b = new T.Group(); b.position.y = -.58; g.add(b); mesh(cyl(.12, .14, .04, 8), dark, [0, -.16, 0], [0, 0, 0], 1, b); mesh(cyl(.03, .15, .1, 8), dark, [0, .17, 0], [0, 0, 0], 1, b); for (let i = 0; i < 4; i++) mesh(cyl(.009, .009, .3, 6), dark, [Math.cos(i * 1.571 + .78) * .11, 0, Math.sin(i * 1.571 + .78) * .11], [0, 0, 0], 1, b); mesh(sph(.06, 16, 12), glowMat('#e6ff9a', 3.2), [0, -.03, 0], [0, 0, 0], [1, 1.35, 1], b, false); const h = halo('#c8ff7a', 1.15, .6); b.add(h); const L = new T.PointLight('#d4ff8a', opts.lanternPower ?? 3.6, 6, 1.5); b.add(L); up.push(t => { g.rotation.z = Math.sin(t * .8) * .07; g.rotation.x = Math.sin(t * .63) * .05; const f = .92 + .08 * Math.sin(t * 7) * Math.sin(t * 3.1); L.intensity = (opts.lanternPower ?? 3.6) * f; h.material.uniforms.i.value = .6 * f; });
  }
  // red ribbons of earlier guests, pinned next to the door and the window
  for (const [x, y, z, r] of [[-.98, 1.6, 2.24, Math.PI], [1.0, 1.72, 2.24, Math.PI], [-2.14, 2.42, -.35, Math.PI / 2], [-2.14, 2.42, .4, Math.PI / 2]]) { const b = ribbon('#a81420'), g = new T.Group(); g.position.set(x, y, z); g.rotation.y = r; b.rotation.x = Math.PI / 2; b.scale.setScalar(.62); const q = new T.Group(); q.add(b); g.add(q); root.add(g); up.push(t => { q.rotation.z = Math.sin(t * .8 + x * 3) * .08; q.rotation.x = Math.sin(t * .6 + z) * .06; }); }
  for (const [x, z, s] of [[-1.85, -1.75, .3], [1.9, 1.5, .26], [-1.9, 1.7, .34]]) { B.add(rbox(s * 1.5, s, s, .03), '#5a4b30', [x, s / 2, z], [0, x, 0]); B.add(rbox(s * 1.54, .04, s * 1.05, .01), '#2f3a30', [x, s * .7, z], [0, x, 0]); }
  for (let i = 0; i < 36; i++) { const x = (R() - .5) * 4.3, z = (R() - .5) * 4.6, c = ['#8fa08a', '#6f8574', '#a89c7c'][i % 3]; if (Math.hypot(x, z + .7) < .7) continue; B.add(sph(.05, 8, 6), c, [x, .012, z], [0, R() * 3, 0], [.5 + R(), .5, .5 + R() * .7]); }
  B.build(root);

  // soft dark spot where a cup touches the table
  const contact = (x, y, z, r) => { const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float a;varying vec2 v;void main(){float d=length(v);gl_FragColor=vec4(0.,.02,.015,a*.82*pow(smoothstep(1.,.34,d),1.5));}' }); const o = mesh(plane(r * 2, r * 2), m, [x, y + .0015, z], [-Math.PI / 2, 0, 0], 1, root, false); o.renderOrder = 1; return m.uniforms.a; };

  // ---- the cup of the story
  const hc = opts.heroCup;
  if (hc) {
    const s = hc.scale || 1, g = new T.Group(), body = new T.Group(); root.add(g); g.add(body); mesh(cg, mat(hc.color || '#e8ead8', { rough: .3, env: 2.4, side: T.DoubleSide, unique: true }), [0, 0, 0], [0, hc.handle ?? .12, 0], s, body);
    if (hc.label) { const { r, rb, h } = CUP, k0 = .24, k1 = .84, rr = k => lerp(rb, r, k) + .0012, lb = new T.CylinderGeometry(rr(k1) * s, rr(k0) * s, h * (k1 - k0) * s, 40, 1, true, -.8, 1.6), lm = mat('#ffffff', { map: scratch(hc.label), rough: .7, unique: true, opacity: .999 }); lm.depthWrite = false; const o = mesh(lb, lm, [0, h * s * (k0 + k1) / 2, 0], [0, 0, 0], 1, body, false); o.receiveShadow = true; o.renderOrder = 2; }
    const [cx, cz] = hc.pos, lift = ctx.ev('lift', null), drop = ctx.ev('drop', null), P = V(cx, TOP, cz), H = CUP.h * s, pos = t => { const p = P.clone(); if (lift != null) { const k = ease.inOut(clamp((t - lift) / 1.1)); p.y += k * .13 + (k > .5 ? wander(t * 1.4, 3) * .006 * k : 0); p.x += k * .04; p.z += k * .03; } return p; };
    // origin of body = middle of the cup
    g.children[0].children.forEach(o => o.position.y -= H / 2);
    const ca = contact(cx, TOP, cz, (hc.upside ? CUP.r : CUP.rb) * s * 1.75);
    ctx.props.cup = t => { const p = pos(t); return hc.upside ? V(p.x + (CUP.r + .015) * s, p.y + H * .52, p.z + .03) : V(p.x, p.y + H / 2, p.z); };
    up.push(t => {
      const p = pos(t); ca.value = lift != null ? 1 - smooth(0, .5, t - lift) : drop != null ? 1 - smooth(0, .3, t - drop) : 1; g.position.set(p.x, p.y + H / 2, p.z); g.rotation.set(0, 0, 0); body.rotation.set(hc.upside ? Math.PI : 0, 0, 0); g.scale.setScalar(1);
      if (lift != null) { const k = ease.inOut(clamp((t - lift) / 1.1)), r = t < lift ? Math.sin(t * 44) * .025 * Math.max(0, Math.sin(t * 5)) : 0; g.rotation.z = -k * .3 + r; g.rotation.x = k * .1; }
      if (drop != null && t > drop) { // hop up, turn over above the camera, fall over it
        const a = t - drop, cam = ctx.camera.position, k = ease.inOut(clamp(a / .55)), f = clamp((a - .55) / .3), hi = V(cam.x, cam.y + .62, cam.z - .02), top = g.position.clone().lerp(hi, k); top.y += Math.sin(k * Math.PI) * .12; g.scale.setScalar(lerp(1, 2.6, k)); g.rotation.set(Math.PI * k, 0, 0); g.position.copy(top); g.position.y -= f * f * .78;
      }
    });
    if (lift != null) { // the little soul
      const so = new T.Group(); root.add(so); const core = mesh(sph(.026, 18, 14), glowMat('#e9fff2', 3), [0, 0, 0], [0, 0, 0], 1, so, false), h1 = halo('#8dffd0', .42, 1), h2 = halo('#ffffff', .11, 1.2), L = new T.PointLight('#a6ffd8', 0, 3.2, 1.6); so.add(h1, h2, L); const tails = Array.from({ length: 9 }, (_, i) => { const h = halo('#7dffc8', .15 - i * .012, .5 - i * .05); root.add(h); return h; });
      const path = t => { const a = Math.max(0, t - lift - .28), k = smooth(.8, 4.6, a); return V(cx + Math.sin(a * 2.0) * .07 * smooth(0, .8, a) - k * .24 - smooth(0, 1.1, a) * .12, TOP + .07 + a * .085 + k * .22, cz - .05 - k * .3 + Math.cos(a * 1.7) * .03 * smooth(0, .8, a)); };
      ctx.props.soul = path; up.push(t => { const a = t - lift, on = smooth(.0, .5, a), p = path(t); so.position.copy(p); const f = 1 + .12 * Math.sin(t * 6.3) + .06 * Math.sin(t * 13); core.scale.setScalar(on * f); h1.material.uniforms.i.value = on * f * .55; h2.material.uniforms.i.value = on * .9; L.intensity = on * f * .1; tails.forEach((h, i) => { const d = (i + 1) * .075; h.position.copy(path(t - d)); h.position.y -= .004 * i; h.material.uniforms.i.value = a - d > .3 ? on * (.3 - i * .03) : 0; }); });
    }
  }
  for (const [x, z] of opts.tableCups || []) { const i = Math.abs(x * 7 + z * 3); mesh(cg, mat(cols[Math.floor(hash(i) * cols.length)], { rough: .28, env: 2.2, side: T.DoubleSide }), [x, TOP + CUP.h, z], [Math.PI, i * 5, 0], 1, root); contact(x, TOP, z, CUP.r * 1.7); }

  // ---- water: bubbles, specks, light shafts, haze
  const bb = particles({ n: 70, box: [3.8, 3, 4.2], center: [0, 1.5, .1], size: [.006, .03], speed: [.16, .42], seed: 6, color: '#b8ffe6', wob: .05 }), sp = particles({ n: 130, box: [4, 3, 4.4], center: [0, 1.5, .1], size: [.002, .006], speed: [.01, .05], seed: 9, bubble: false, color: '#c9ffe9', opacity: .6, wob: .14 }); root.add(bb, sp); up.push(bb.userData.update, sp.userData.update);
  for (const [z, a, i] of [[-.45, .95, .2], [.4, 1.02, .16], [.02, .9, .13]]) { const s = shaft(.3, .75, 4.2, '#5dffb8', i * (opts.shafts ?? 1)); s.position.set(-.75, 1.25, z); s.rotation.z = a; root.add(s); }
  root.add(fogSheet(4.6, 1.5, '#1d8a68', { alpha: .2, scale: 1.3, speed: .09, pos: [0, .45, -.2], floor: true }), fogSheet(4.6, 2.8, '#0f6a52', { alpha: .2, scale: .9, speed: .05, pos: [0, 1.4, -1.7], seed: 4 }), fogSheet(4.6, 2.8, '#17805f', { alpha: .2, scale: .9, speed: -.05, pos: [0, 1.4, 2.0], seed: 8 }));

  // ---- light
  const win = new T.SpotLight('#8dffce', opts.windowPower ?? 40, 9, .62, .7, 1.4); win.position.set(-3.1, 3.3, .35); win.target.position.set(.35, .4, -.35); win.castShadow = true; win.shadow.mapSize.set(1024, 1024); win.shadow.radius = 4; win.shadow.bias = -.002; win.shadow.normalBias = .02; win.userData = { base: win.position.clone(), size: .3 }; scene.add(win, win.target); const area = [win];
  if (opts.key) { const k = new T.SpotLight(opts.key.color || '#c8ffe0', opts.key.power ?? 10, 7, opts.key.angle ?? .6, .9, 1.4); k.position.set(...opts.key.pos); k.target.position.set(...opts.key.at); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.radius = 4; k.shadow.bias = -.002; k.shadow.normalBias = .02; k.userData = { base: k.position.clone(), size: .25 }; scene.add(k, k.target); area.push(k); }
  if (opts.doorGlow) { const d = new T.PointLight('#5dffb4', 3.5 * opts.doorGlow, 5, 1.4); d.position.set(0, 1.9, 3.3); scene.add(d); }
  const c = V(0, 1, 0), sky = [0, 1].map(() => { const L = new T.DirectionalLight('#7fe8c4', opts.fill ?? .42); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); Object.assign(L.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: .5, far: 24 }); L.shadow.radius = 4; L.shadow.normalBias = .02; L.shadow.bias = -.001; L.target.position.copy(c); L.userData = { center: c }; scene.add(L, L.target); return L; });
  scene.add(new T.HemisphereLight('#5fc9a4', '#1c4a38', opts.ambient ?? .16));
  return { update: t => up.forEach(f => f(t)), late: t => late.forEach(f => f(t)), lights: { area, sky }, ground: () => 0, post: { exposure: 1.0, bloom: .3, bloomThreshold: 1.1, sat: 1.12, contrast: 1.12, vig: .85, grain: .04, ca: .01, lift: '#010806', dof: { focus: 2.5, range: .16, max: 7, near: .8 } } };
}
