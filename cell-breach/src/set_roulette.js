// SET "roulette": an endless ring of monster tanks spins past a laser pointer, slows down, dies, and snaps back to one.
// options: {cells:[{name,monster}], target, turns (cells passed), stop (time the wheel stops), reveal (true = title shot)}
import * as T from 'three';
import { V, U, mat, glowMat, rbox, cyl, tor, plane, mesh, hash, clamp, lerp, smooth, ease, fogSheet, shaft, halo, particles, Batch, rng } from './kit.js';
import { sign } from './set_lab.js';
import { Character } from './characters.js';
export const GAP = 1.95;
/** cells travelled at time t. tools/audio.py uses the same formula for the clicks. */
export const wheel = (t, stop, n) => { const u = clamp(t / stop), s = (n + .43) * (1 - (1 - u) ** 1.7), back = smooth(stop + .3, stop + .44, t); return s - .43 * back; };
export function roulette(ctx) {
  const { scene, opts, clock, camera } = ctx, root = new T.Group(), up = []; scene.add(root); const cells = opts.cells, N = cells.length, tg = opts.target, rev = !!opts.reveal, stop = rev ? 0 : clock.at(opts.stop), n = opts.turns || 14;
  scene.fog = new T.FogExp2('#120203', .07); scene.background = new T.Color('#080102'); scene.environment = ctx.engine.envRoom; scene.environmentIntensity = .12; U.uRim.value.set('#ff2a1c').multiplyScalar(.5);
  const metal = mat('#3a3f47', { rough: .35, metal: .85 }), dark = mat('#15171b', { rough: .5, metal: .7 }), B = new Batch(mat('#ffffff', { vc: true, rough: .5, metal: .6 })), R = rng(5);
  mesh(plane(24, 9), mat('#1a0f12', { rough: .7, metal: .4 }), [0, 3, -2.6], [0, 0, 0], 1, root); mesh(plane(24, 14), mat('#0e0f13', { rough: .28, metal: .6 }), [0, 0, 3], [-Math.PI / 2, 0, 0], 1, root);
  for (let i = -5; i < 6; i++) { B.add(rbox(.3, 7, .3, .03), '#2a1518', [i * 1.7, 3, -2.4]); B.add(rbox(.16, .2, 6, .03), '#1d1f25', [i * 1.7, 4.7, 0]); } for (const [y, r] of [[4.3, .16], [3.95, .08], [4.5, .06]]) B.add(cyl(r, r, 24, 16), '#3a2022', [0, y, -1.7], [0, 0, Math.PI / 2]); B.build(root);
  for (const [x, y] of [[-1.6, 4.35], [1.7, 4.4]]) { const h = halo('#ff1c10', 2.6, 1); h.position.set(x, y, -1.2); root.add(h); up.push(t => h.material.uniforms.i.value = .35 + .6 * (.5 + .5 * Math.sin(t * 6 + x))); }
  const glass = () => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec3 n,v;varying vec2 u;void main(){u=uv;vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-q.xyz;gl_Position=projectionMatrix*q;}', fragmentShader: 'uniform float k;varying vec3 n,v;varying vec2 u;void main(){vec3 m=normalize(n);float f=pow(1.-abs(dot(m,normalize(v))),2.);float s=smoothstep(.04,0.,abs(m.x+.5))*.6+smoothstep(.02,0.,abs(m.x-.62))*.4;gl_FragColor=vec4(vec3(.62,.8,1.)*(f*.9+s*.6+.05+pow(1.-u.y,4.)*.35)*k,clamp(f*.6+s*.4+.07,0.,.8));}' });
  const G = cells.map((c, i) => {
    const g = new T.Group(); root.add(g); mesh(cyl(.8, .86, .22, 48), dark, [0, .11, 0], [0, 0, 0], 1, g); mesh(cyl(.76, .78, .1, 40), metal, [0, .27, 0], [0, 0, 0], 1, g); const ring = glowMat('#dfeaff', 1.6), cap = glowMat('#f2f6ff', 3); mesh(tor(.75, .018, 8, 48), ring, [0, .33, 0], [Math.PI / 2, 0, 0], 1, g, false);
    mesh(cyl(.78, .76, .24, 48), dark, [0, 3.02, 0], [0, 0, 0], 1, g); mesh(rbox(.42, .05, .14, .02), cap, [0, 2.88, .55], [0, 0, 0], 1, g, false); const sh = shaft(.12, .7, 2.5, '#cfe0ff', .55); sh.position.set(0, 1.62, 0); g.add(sh); const gm = glass(); mesh(cyl(.72, .72, 2.6, 40, true), gm, [0, 1.6, 0], [0, 0, 0], 1, g, false).renderOrder = 8;
    for (const s of [-1, 1]) mesh(rbox(.07, 2.7, .07, .02), metal, [s * .74, 1.6, .16], [0, 0, 0], 1, g);
    const sm = new T.MeshBasicMaterial({ map: sign(c.name, `CELL ${String(i + 1).padStart(2, '0')}`, '#ffffff'), fog: false }); mesh(rbox(1.5, .46, .08, .03), dark, [0, 3.34, .5], [0, 0, 0], 1, g); mesh(plane(1.42, .4), sm, [0, 3.34, .545], [0, 0, 0], 1, g, false);
    const ch = new Character(ctx.characters[c.monster], c.monster + i); g.add(ch.root); ch.animate({ pos: [0, .34, 0], pose: rev ? 'menace' : (c.pose || 'loom'), face: rev ? 'grin' : (c.face || 'angry'), look: 'camera', eyes: 1.1, drip: 0, curlR: rev ? .35 : .2, curlL: rev ? .35 : .2, tremble: rev ? .5 : 0 }, clock, { ground: () => .34, point: ctx.point }); if (rev && i === tg) { ch.root.scale.multiplyScalar(opts.grow || 1.15); }
    return { g, ch, ring, cap, sh, gm, sm };
  });
  // laser pointer
  const beam = new T.Group(); root.add(beam); beam.visible = !rev; const lm = glowMat('#e8c21a', 1.5); mesh(rbox(.026, 3.25, .02, .008), lm, [0, 1.75, 1.05], [0, 0, 0], 1, beam, false); for (const s of [-1, 1]) mesh(new T.ConeGeometry(.1, .17, 4), lm, [0, 1.75 + s * 1.68, 1.05], [s > 0 ? Math.PI : 0, Math.PI / 4, 0], 1, beam, false);
  // speed lines for the title
  const lines = new T.Group(); lines.visible = rev; root.add(lines); const lq = Array.from({ length: 46 }, (_, i) => mesh(plane(1, 1), new T.MeshBasicMaterial({ color: '#ff2430', transparent: true, fog: false, depthTest: false, blending: T.AdditiveBlending }), [0, 0, 0], [0, 0, 0], 1, lines, false)); lq.forEach(l => l.renderOrder = 20);
  root.add(fogSheet(9, 1.5, '#8a93b8', { alpha: .5, scale: 1.1, speed: .25, pos: [0, .35, 1.3], floor: true }), fogSheet(12, 5, '#7a1210', { alpha: .5, scale: .5, speed: .12, pos: [0, 3, -1.5] })); const p = particles({ n: 60, box: [4, 4, 3], center: [0, 2, 1], size: [.004, .011], speed: [.1, .35], seed: 3, bubble: false, color: '#ffb0a0', opacity: .6 }); root.add(p); up.push(p.userData.update);
  const key = new T.SpotLight('#dfe9ff', 80, 14, .5, .8, 1.5); key.position.set(.5, 5.2, 4.2); key.target.position.set(0, 1.4, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.002; key.userData = { base: key.position.clone(), size: .3 }; scene.add(key, key.target); const top = new T.PointLight('#dfe9ff', 9, 5, 1.5); top.position.set(0, 2.9, .5); const r1 = new T.PointLight('#ff1c10', 26, 9, 1.4), hemi = new T.HemisphereLight('#7c86a8', '#5a0a08', .5); r1.position.set(-1.6, 3.6, -1); const r2 = r1.clone(); r2.position.x = 1.7; scene.add(top, r1, r2, hemi);
  return {
    update: t => {
      up.forEach(f => f(t)); const s = rev ? n : wheel(t, stop, n), off = rev ? 1 : t < stop + .02 ? 1 : t < stop + .4 ? (hash(Math.floor(t * 30)) > .8 ? .5 : .04) : 1.5; key.intensity = 80 * off; top.intensity = 9 * off; hemi.intensity = .5 * Math.max(.25, off);
      G.forEach((c, i) => { let x = ((i - tg + n - s) % N + N) % N; if (x > N / 2) x -= N; c.g.position.x = x * GAP; c.g.visible = rev ? Math.abs(x) < 1.2 : Math.abs(x) * GAP < 2.9; const on = off * (rev || hash(i * 5.1 + 2) > .3 || i === tg ? 1 : .35); c.ring.color.set('#dfeaff').multiplyScalar(1.6 * on); c.cap.color.set('#f2f6ff').multiplyScalar(3 * on); c.sh.material.uniforms.i.value = .55 * on; c.gm.uniforms.k.value = on; c.sm.color.setScalar(.25 + 1.1 * on); if (c.g.visible) c.ch.update(t); });
    },
    late: t => { if (!rev) return; lines.position.copy(camera.position); lines.quaternion.copy(camera.quaternion); const f = Math.floor(t * 15); lq.forEach((l, i) => { const a = hash(i * 3.3 + f * .71) * 6.283, r0 = .62 + hash(i + f * 1.3) * .5, len = .5 + hash(i * 7 + f) * .8; l.position.set(Math.cos(a) * (r0 + len / 2) * .62, Math.sin(a) * (r0 + len / 2), -2); l.rotation.set(0, 0, Math.atan2(Math.sin(a), Math.cos(a) * .62)); l.scale.set(len, .006 + hash(i * 9 + f) * .016, 1); l.material.opacity = .35 + .6 * hash(i + f * 3); }); },
    lights: { area: [key], sky: [] }, ground: () => 0, post: { exposure: 1.1, bloom: .4, bloomThreshold: 1.1, sat: 1.15, contrast: 1.12, vig: .9, grain: .045, ca: .02, lift: '#050102', shutter: .55 }
  };
}
