// SET "lab": a dark corridor with a row of glass tubes, name signs and a green selector.
import * as T from 'three';
import { V, DEG, U, NOISE, mat, glowMat, rbox, box, cyl, sph, tor, plane, taper, mesh, rng, hash, clamp, lerp, smooth, ease, tex, speckle, FONT, fogSheet, shaft, halo, particles, Batch } from './kit.js';
import { Character } from './characters.js';

export const GAP = 1.78;
const GREEN = '#7dff3a', PURPLE = '#a04bff';

function panelTex(seed) {
  const paint = bump => tex(1024, 1024, (g, w, h) => {
    const R = rng(seed); g.fillStyle = bump ? '#808080' : '#39424c'; g.fillRect(0, 0, w, h); if (!bump) speckle(g, w, h, 900, ['#20272e', '#4c5863', '#2a3038'], 6, 60, R, .16); else for (let i = 0; i < 900; i++) R();
    const n = 4, c = w / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const px = x * c, py = y * c; if (!bump) { g.fillStyle = `rgba(${R() < .5 ? '0,0,0' : '150,170,190'},${R() * .12})`; g.fillRect(px, py, c, c); } else R(), R(); g.strokeStyle = bump ? '#202020' : '#12171c'; g.lineWidth = 9; g.strokeRect(px + 2, py + 2, c - 4, c - 4); g.strokeStyle = bump ? '#b0b0b0' : '#5a6671'; g.lineWidth = 2; g.strokeRect(px + 9, py + 9, c - 18, c - 18); g.fillStyle = bump ? '#e0e0e0' : '#6b7783'; for (const [a, b] of [[24, 24], [c - 24, 24], [24, c - 24], [c - 24, c - 24]]) { g.beginPath(); g.arc(px + a, py + b, 6, 0, 7); g.fill(); } if ((x + y * 3) % 5 === 1) { g.fillStyle = bump ? '#303030' : '#0c1014'; for (let k = 0; k < 6; k++) g.fillRect(px + 50, py + 60 + k * 24, c - 100, 11); } }
    if (!bump) for (let i = 0; i < 34; i++) { const x = R() * w, y = R() * h, l = 60 + R() * 260, gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(96,58,28,.5)'); gr.addColorStop(1, 'rgba(60,40,20,0)'); g.fillStyle = gr; g.fillRect(x, y, 3 + R() * 14, l); }
  }, { srgb: !bump, repeat: [4, 1.25] }); return [paint(false), paint(true)];
}
const floorTex = () => tex(1024, 1024, (g, w, h) => { const R = rng(9); g.fillStyle = '#2b3138'; g.fillRect(0, 0, w, h); speckle(g, w, h, 1500, ['#161a1f', '#3d464f', '#20262c'], 4, 70, R, .18); g.strokeStyle = '#0a0d10'; g.lineWidth = 8; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); } }, { repeat: [7, 3] });
const hazard = () => tex(512, 64, (g, w, h) => { g.fillStyle = '#d8b21a'; g.fillRect(0, 0, w, h); g.fillStyle = '#14140f'; for (let i = -1; i < 9; i++) { g.beginPath(); g.moveTo(i * 64, h); g.lineTo(i * 64 + 32, h); g.lineTo(i * 64 + 64, 0); g.lineTo(i * 64 + 32, 0); g.fill(); } speckle(g, w, h, 120, ['#3a3010', '#000'], 2, 9, rng(4), .5); }, { repeat: [2, 1] });

export function sign(text, sub, color, alarm) {
  return tex(1024, 288, (g, w, h) => {
    g.fillStyle = '#04080a'; g.fillRect(0, 0, w, h); g.strokeStyle = color; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); g.globalAlpha = .18; g.fillStyle = color; g.fillRect(14, 14, w - 28, h - 28); g.globalAlpha = 1;
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; let s = 158; g.font = `800 ${s}px ${FONT}`; while (g.measureText(text).width > w - 90) g.font = `800 ${--s}px ${FONT}`; g.fillText(text, w / 2, 128); g.font = `800 42px ${FONT}`; g.globalAlpha = .9; g.fillText(sub, w / 2, 238); g.globalAlpha = .22; g.fillStyle = '#000'; for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 2);
  });
}
function screenTex(kind, brand) {
  return tex(512, 320, (g, w, h) => {
    const R = rng(kind.length * 7 + 3), c = kind === 'alarm' ? '#ff3b30' : kind === 'wave' ? '#8dff4a' : '#b276ff'; g.fillStyle = kind === 'alarm' ? '#1b0303' : '#030a07'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = c; g.lineWidth = 4; g.strokeRect(8, 8, w - 16, h - 16); g.textAlign = 'center';
    if (kind === 'alarm') { g.font = `800 74px ${FONT}`; const [a, b] = brand.split(' '); g.fillText(a, w / 2, 132); g.fillText(b || '', w / 2, 212); g.font = `800 28px ${FONT}`; g.fillText('CONTAINMENT LOST', w / 2, 274); g.fillRect(8, 30, w - 16, 22); }
    else if (kind === 'wave') { for (let k = 0; k < 3; k++) { g.beginPath(); for (let x = 20; x < w - 20; x += 4) { const y = 80 + k * 80 + Math.sin(x * .05 * (k + 1)) * 14 + ((x * (k + 3)) % 97 < 9 ? -34 : 0); x === 20 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); } }
    else { g.textAlign = 'left'; g.font = `800 22px ${FONT}`; for (let i = 0; i < 9; i++) { g.globalAlpha = .4 + R() * .6; g.fillRect(26, 30 + i * 30, 40 + R() * 250, 12); g.fillRect(400, 30 + i * 30, 20 + R() * 70, 12); } g.globalAlpha = 1; }
  });
}

export function lab(ctx) {
  const { scene, opts, clock, brand } = ctx, cells = opts.cells, root = new T.Group(); scene.add(root); const W = cells.length * GAP, up = [];
  scene.fog = new T.FogExp2('#0a1420', .055); scene.background = new T.Color('#04070b'); scene.environment = ctx.engine.envRoom; scene.environmentIntensity = .16;
  U.uRim.value.set('#4a3cff').multiplyScalar(.16);
  const stop = Math.max(0, cells.findIndex(c => c.broken)), metal = mat('#4a545f', { rough: .38, metal: .85 }), dark = mat('#1b2127', { rough: .5, metal: .7 }), rust = mat('#5b4634', { rough: .7, metal: .4 }), rubber = mat('#0d1013', { rough: .55 });

  // ---- shell
  const [pt, pb] = panelTex(3), wallM = mat('#ffffff', { map: pt, bump: pb, bumpScale: 3, rough: .5, metal: .55 });
  mesh(plane(26, 6), wallM, [W / 2 - 1, 2, -1.45], [0, 0, 0], 1, root);
  const floorM = mat('#ffffff', { map: floorTex(), rough: .5, metal: .2, extra: { key: 'labfloor', out: `
      { vec4 q=uReflMat*vec4(vWPos,1.); vec2 u=q.xy/q.w; float w=fbm(vWPos.xz*1.4); float wet=smoothstep(.36,.62,w); vec2 b=vec2(vn(vWPos.xz*26.)-.5,vn(vWPos.zx*21.)-.5)*mix(.03,.006,wet);
        vec3 r=vec3(0.); for(int i=0;i<5;i++){float k=(float(i)-2.)*mix(.012,.0028,wet);r+=texture2D(uRefl,u+b+vec2(0.,k)).rgb;} r/=5.; float f=mix(.16,.62,pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.));
        outgoingLight=outgoingLight*mix(1.,.5,wet)+min(r,vec3(6.))*f*mix(.45,1.15,wet); }` } });
  const floor = mesh(plane(26, 12), floorM, [W / 2 - 1, 0, 3], [-Math.PI / 2, 0, 0], 1, root);
  const B = new Batch(mat('#ffffff', { vc: true, rough: .45, metal: .7 })), R = rng(21);
  // ceiling: girders, pipes, cable bundles
  mesh(plane(26, 12), mat('#11161b', { rough: .9 }), [W / 2 - 1, 3.75, 3], [Math.PI / 2, 0, 0], 1, root, false);
  for (let i = -4; i < cells.length + 5; i++) B.add(box(.16, .26, 6), '#262e36', [i * GAP + GAP / 2, 3.58, 1]);
  for (const [y, z, r, c] of [[3.35, -1.1, .13, '#5a4636'], [3.1, -1.25, .08, '#3f5a4a'], [3.42, -.72, .06, '#6d6d72'], [3.3, .9, .1, '#444d57']]) { B.add(cyl(r, r, 26, 18), c, [W / 2 - 1, y, z], [0, 0, Math.PI / 2]); for (let i = -8; i < 16; i++) B.add(cyl(r * 1.28, r * 1.28, .07, 18), '#2d343b', [i * 1.13 + r, y, z], [0, 0, Math.PI / 2]); }
  for (let i = -1; i <= cells.length; i++) { // columns between the cells
    const x = i * GAP - GAP / 2; B.add(rbox(.2, 3.7, .3, .03), '#2f3943', [x, 1.85, -1.22]); B.add(rbox(.12, 3.5, .06, .02), '#1c232a', [x, 1.85, -1.05]);
    for (let k = 0; k < 7; k++) B.add(cyl(.018, .018, .05, 8), '#8894a0', [x + (k % 2 ? .04 : -.04), .4 + k * .5, -1.01], [Math.PI / 2, 0, 0]);
    for (let k = 0; k < 3; k++) { const cv = new T.CatmullRomCurve3([V(x - .08 + k * .08, 3.6, -1.0), V(x + .1 - k * .1, 2.6 - R() * .4, -.86), V(x - .06 + k * .05, 1.4, -.9), V(x + (R() - .5) * .3, .35, -.7), V(x + (R() < .5 ? -.35 : .35), .16, -.32)]); B.add(new T.TubeGeometry(cv, 26, .02 + R() * .012, 8), ['#0e1114', '#28130f', '#10202a'][k], [0, 0, 0]); }
    const led = mesh(rbox(.05, .05, .02, .008), glowMat(i % 2 ? GREEN : PURPLE, 2.4), [x, 2.05, -1.0], [0, 0, 0], 1, root, false); up.push(t => { led.visible = (t * 1.7 + i * .37) % 1 > .35; });
  }
  // wall light strips give the tubes a glowing backdrop
  cells.forEach((c, i) => { const x = i * GAP; for (const s of [-1, 1]) mesh(rbox(.045, 1.9, .03, .012), glowMat(c.broken ? '#ff2a1a' : (i % 2 ? PURPLE : GREEN), c.broken ? 1.3 : 1.7), [x + s * .66, 1.55, -1.36], [0, 0, 0], 1, root, false); });

  // ---- cells
  const haz = mat('#ffffff', { map: hazard(), rough: .55 }), glass = (c, k) => new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { c: { value: new T.Color(c) }, k: { value: k }, uTime: U.uTime },
    vertexShader: `varying vec3 vN,vV;varying vec2 vUv;void main(){vUv=uv;vec4 v=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-v.xyz;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `uniform vec3 c;uniform float k;varying vec3 vN,vV;varying vec2 vUv;void main(){vec3 n=normalize(vN);float d=abs(dot(n,normalize(vV)));float f=pow(1.-d,2.4);float s=smoothstep(.045,.0,abs(n.x+.52))*.8+smoothstep(.02,.0,abs(n.x+.40))*.5+smoothstep(.03,.0,abs(n.x-.63))*.35;vec3 col=c*(f*1.5+.05)*k+vec3(.8,.95,1.)*s*.5;gl_FragColor=vec4(col,clamp(f*.75+s*.45+.05,0.,.9));}` });
  const fluid = c => new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.BackSide, uniforms: { c: { value: new T.Color(c) }, uTime: U.uTime, seed: { value: hash(c.length + cells.length) * 9 } },
    vertexShader: `varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `${NOISE} uniform vec3 c;uniform float uTime,seed;varying vec2 vUv;varying vec3 vP;void main(){float g=pow(1.-vUv.y,1.7)*1.05+pow(vUv.y,5.)*.55+.13;float n=fbm(vec2(vP.x*2.6+seed,vP.y*1.4-uTime*.22));gl_FragColor=vec4(c*g*(.45+n*1.1),.72);}` });
  cells.forEach((c, i) => {
    const x = i * GAP, g = new T.Group(); g.position.x = x; root.add(g); const col = c.broken ? '#35ff5a' : (c.color || (i % 2 ? PURPLE : GREEN)), hot = new T.Color(col);
    mesh(cyl(.74, .82, .16, 48), dark, [0, .08, 0], [0, 0, 0], 1, g); mesh(cyl(.7, .72, .26, 48), metal, [0, .29, 0], [0, 0, 0], 1, g); mesh(tor(.69, .035, 10, 48), rubber, [0, .43, 0], [Math.PI / 2, 0, 0], 1, g); mesh(cyl(.735, .735, .085, 48, true), haz, [0, .22, 0], [0, 0, 0], 1, g);
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; mesh(rbox(.07, .2, .05, .015), dark, [Math.cos(a) * .73, .3, Math.sin(a) * .73], [0, -a + Math.PI / 2, 0], 1, g); }
    mesh(cyl(.62, .62, .02, 40), glowMat(col, c.broken ? .5 : 1.9), [0, .44, 0], [0, 0, 0], 1, g, false);
    const top = new T.Group(); g.add(top); top.position.y = 2.72; mesh(cyl(.72, .69, .2, 48), metal, [0, .02, 0], [0, 0, 0], 1, top); mesh(cyl(.6, .72, .16, 48), dark, [0, .2, 0], [0, 0, 0], 1, top); mesh(cyl(.17, .17, .7, 20), rust, [0, .6, 0], [0, 0, 0], 1, top); mesh(tor(.69, .035, 10, 48), rubber, [0, -.1, 0], [Math.PI / 2, 0, 0], 1, top); mesh(cyl(.6, .6, .015, 40), glowMat(col, c.broken ? .25 : 1.2), [0, -.09, 0], [0, 0, 0], 1, top, false);
    // name sign, hanging in front of the cap
    const lit = c.broken ? '#ff4a35' : (i % 2 ? '#d3a4ff' : '#b8ff6a'), sm = new T.MeshBasicMaterial({ map: sign(c.name, `CELL ${String(i + 1).padStart(2, '0')}`, lit), color: new T.Color(1.35, 1.35, 1.35), fog: false }), sg = new T.Group(); sg.position.set(0, 2.78, .8); if (c.broken) sg.rotation.z = -.07; g.add(sg);
    mesh(rbox(1.24, .4, .07, .03), dark, [0, 0, -.045], [0, 0, 0], 1, sg); mesh(plane(1.16, .326), sm, [0, 0, .001], [0, 0, 0], 1, sg, false); for (const s of [-1, 1]) mesh(cyl(.015, .015, .22, 8), metal, [s * .5, .26, -.05], [0, 0, 0], 1, sg);
    if (c.broken) up.push(t => { const f = hash(Math.floor(t * 13)) > .16 ? 1 : .35; sm.color.setScalar(1.45 * f); });
    if (!c.broken) {
      const ch = new Character(ctx.characters[c.monster], c.monster + i); g.add(ch.root); ch.animate({ pos: [0, .52, 0], lift: 0, bob: .035, rot: c.rot ?? 0, pose: 'float', face: c.face || 'neutral', look: 'camera', eyes: c.eyes ?? 1 }, clock, { ground: () => .52, point: ctx.point }); ch.root.traverse(o => { if (o.isMesh) o.castShadow = false; }); up.push(t => ch.update(t));
      mesh(cyl(.6, .6, 2.18, 48, true), fluid(col), [0, 1.53, 0], [0, 0, 0], 1, g, false).renderOrder = 1; const gl = mesh(cyl(.64, .64, 2.2, 56, true), glass(col, .9), [0, 1.53, 0], [0, 0, 0], 1, g, false); gl.renderOrder = 8;
      const b = particles({ n: 26, box: [.8, 2.1, .8], center: [0, 1.52, 0], size: [.008, .03], speed: [.18, .42], seed: i + 3, color: hot.clone().lerp(new T.Color('#fff'), .6), wob: .03 }); g.add(b); up.push(b.userData.update);
      const L = new T.PointLight(col, 3.2, 3.6, 1.7); L.position.set(0, .75, .55); g.add(L);
    } else {
      // jagged glass: the lower and upper rim survive, the front is gone
      const gm = mat('#bfffd8', { rough: .04, metal: 0, opacity: .1, side: T.DoubleSide, emissive: '#2fff7a', ei: .5, env: 1.2, unique: true }); gm.depthWrite = false; const RR = rng(77);
      const ring = (up1, y0) => { const n = 46; const pos = [], ix = []; for (let k = 0; k <= n; k++) { const a = k / n * 6.283 + Math.PI / 2, front = smooth(-.55, .35, Math.cos(k / n * 6.283)), hh = up1 ? lerp(.62, .1, front) * (.3 + RR()) : lerp(1.15, .13, front) * (.25 + RR() * .95); const cx = Math.cos(a) * .64, cz = Math.sin(a) * .64; pos.push(cx, y0, cz, cx * (1 + RR() * .02), y0 + (up1 ? -hh : hh), cz); if (k < n) ix.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setIndex(ix); const ng = q.toNonIndexed(); ng.computeVertexNormals(); const o = mesh(ng, gm, [0, 0, 0], [0, 0, 0], 1, g, false); o.renderOrder = 8;
        const e = new T.BufferGeometry(); const ep = []; for (let k = 0; k < n; k++) ep.push(...pos.slice(k * 6 + 3, k * 6 + 6), ...pos.slice(k * 6 + 9, k * 6 + 12)); for (let k = 0; k < ep.length; k += 6) { const a = V(ep[k], ep[k + 1], ep[k + 2]), b = V(ep[k + 3], ep[k + 4], ep[k + 5]), d = b.clone().sub(a), m = mesh(cyl(.005, .005, 1, 5), glowMat('#b8ffd6', .8), a.clone().add(b).multiplyScalar(.5).toArray(), [0, 0, 0], [1, d.length(), 1], g, false); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); } };
      ring(false, .44); ring(true, 2.62);
      for (let k = 0; k < 46; k++) { const a = RR() * 2.6 + .27, rr = .82 + RR() * 1.25, s = .04 + RR() * .13, sh = new T.Shape([new T.Vector2(0, 0), new T.Vector2(s, s * .3 * RR()), new T.Vector2(s * (.3 + RR() * .4), s * (.6 + RR() * .8))]); mesh(new T.ExtrudeGeometry(sh, { depth: .01, bevelEnabled: false }), mat('#9ff5c0', { rough: .05, opacity: .62, emissive: '#1fa050', ei: .35, env: 3 }), [Math.cos(a) * rr, .015 + RR() * .02, Math.sin(a) * rr], [-Math.PI / 2 + (RR() - .5) * .7, (RR() - .5) * .6, RR() * 6], 1, g); }
      // spilled fluid running out of the tube, plus wet footprints leading away
      const pud = tex(512, 512, (q, w, h) => { const r = rng(12); q.clearRect(0, 0, w, h); q.fillStyle = '#fff'; for (let k = 0; k < 60; k++) { const a = r() * 6.28, d = r() ** .7 * 150; q.beginPath(); q.ellipse(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d * .9, 20 + r() * 56, 16 + r() * 44, r() * 3, 0, 7); q.fill(); } }, { srgb: false });
      const pm = new T.MeshStandardMaterial({ color: '#1fd45a', emissive: '#22c950', emissiveIntensity: .32, roughness: .04, transparent: true, opacity: .8, alphaMap: pud, depthWrite: false, envMapIntensity: 3 }); const p = mesh(plane(2.7, 2.3), pm, [.05, .012, 1.12], [-Math.PI / 2, 0, .3], 1, g, false); p.renderOrder = 2;
      for (let k = 0; k < 7; k++) mesh(cyl(1, 1, .004, 20), pm.clone(), [.2 + k * .16 + (k % 2 ? .13 : -.1), .014, 1.7 + k * .34], [0, .3, 0], [.055, 1, .13], g, false).material.alphaMap = null;
      const dr = particles({ n: 10, box: [.7, 1.9, .5], center: [0, 1.6, .1], size: [.008, .018], speed: [-1.9, -1.3], seed: 8, color: '#9dffb8', wob: 0 }); g.add(dr); up.push(dr.userData.update);
      const spark = halo('#bfe6ff', .5, 0); spark.position.set(.42, 2.6, .42); g.add(spark); const sl = new T.PointLight('#bfe0ff', 0, 4, 1.6); sl.position.copy(spark.position); g.add(sl); up.push(t => { const f = Math.floor(t * 24), on = hash(Math.floor(t * 2.6) + 4) > .45 && hash(f) > .5 ? 1 : 0; spark.material.uniforms.i.value = on * 2.2; sl.intensity = on * 7; });
      const L = new T.PointLight('#4dff7a', 3.6, 4, 1.6); L.position.set(0, .8, .3); g.add(L);
      for (let k = 0; k < 4; k++) { const cv = new T.CatmullRomCurve3([V(-.3 + k * .2, 2.62, .1 * k), V(-.32 + k * .22, 2.3 - k * .1, .12), V(-.2 + k * .16, 2.05 - k * .12, .2 - k * .04)]); mesh(new T.TubeGeometry(cv, 14, .014, 6), rubber, [0, 0, 0], [0, 0, 0], 1, g); }
    }
  });
  B.build(root);

  // ---- consoles, barrels, monitors
  const cons = (x, z, ry, kind) => { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; root.add(g); mesh(taper(.62, .42, .56, .32, .86, .05), dark, [0, .43, 0], [0, 0, 0], 1, g); mesh(rbox(.66, .05, .42, .02), metal, [0, .9, .03], [.42, 0, 0], 1, g); for (let i = 0; i < 12; i++) mesh(rbox(.035, .02, .035, .008), glowMat(['#ff4030', GREEN, PURPLE, '#ffcc33'][i % 4], .9 + hash(i + x) * 1.2), [-.2 + (i % 6) * .08, .945 - Math.floor(i / 6) * .036, .04 + Math.floor(i / 6) * .08], [.42, 0, 0], 1, g, false); mesh(rbox(.62, .42, .06, .03), rubber, [0, 1.24, -.12], [-.12, 0, 0], 1, g); mesh(rbox(.06, .2, .05, .02), metal, [0, 1.0, -.14], [0, 0, 0], 1, g); const s = mesh(plane(.55, .345), new T.MeshBasicMaterial({ map: screenTex(kind, brand), color: 0xffffff, fog: false }), [0, 1.24, -.087], [-.12, 0, 0], 1, g, false); up.push(t => s.material.color.setScalar(kind === 'alarm' ? (Math.sin(t * 9) > -.2 ? 1.7 : .5) : 1.25 + .1 * Math.sin(t * 20))); };
  (opts.consoles || []).forEach(c => cons(...c));
  const barrel = (x, z, c) => { const g = new T.Group(); g.position.set(x, 0, z); root.add(g); mesh(cyl(.25, .25, .72, 28), mat(c, { rough: .4, metal: .5 }), [0, .37, 0], [0, 0, 0], 1, g); for (const y of [.03, .26, .49, .72]) mesh(tor(.252, .016, 8, 28), metal, [0, y, 0], [Math.PI / 2, 0, 0], 1, g); mesh(cyl(.21, .21, .012, 24), glowMat(GREEN, .9), [0, .735, 0], [0, 0, 0], 1, g, false); };
  (opts.barrels || []).forEach(b => barrel(...b));

  // ---- alarm beacons
  const sx = stop * GAP, beacons = [[sx - GAP * 1.5, 3.36, .3], [sx + .95, 3.3, .75]].map(([x, y, z]) => { const g = new T.Group(); g.position.set(x, y, z); root.add(g); mesh(cyl(.12, .13, .07, 20), dark, [0, .1, 0], [0, 0, 0], 1, g); const dome = mesh(sph(.1, 20, 14), glowMat('#ff2412', 3), [0, 0, 0], [0, 0, 0], [1, 1.1, 1], g, false), h = halo('#ff2a14', 1.9, 1); g.add(h); const spin = new T.Group(); g.add(spin); for (const s of [0, Math.PI]) { const b = shaft(.03, .62, 2.6, '#ff2a14', .34); b.geometry = b.geometry.clone().translate(0, -1.3, 0); b.rotation.set(0, 0, 1.25); const q = new T.Group(); q.rotation.y = s; q.add(b); spin.add(q); } const L = new T.PointLight('#ff2010', 0, 9, 1.3); L.position.y = -.25; g.add(L); return { dome, h, spin, L }; });
  up.push(t => beacons.forEach((b, i) => { const k = Math.pow(.5 + .5 * Math.sin(t * 7.2 + i * 1.2), 1.6); b.spin.rotation.y = t * 4.6 + i; b.L.intensity = 2 + 15 * k; b.h.material.uniforms.i.value = .35 + .9 * k; b.dome.material.color.set('#ff2412').multiplyScalar(1 + 3 * k); }));

  // ---- fog
  root.add(fogSheet(16, 3.4, '#3a6f52', { alpha: .42, scale: .75, speed: .14, pos: [sx - 2, .55, 1.0], floor: true }), fogSheet(16, 2.6, '#5a3f9c', { alpha: .38, scale: .9, speed: -.1, pos: [sx - 2, .4, 1.8], floor: true, seed: 5 }), fogSheet(16, 4, '#2c5a4c', { alpha: .3, scale: .5, speed: .07, pos: [sx - 2, 1.8, -.95], seed: 9 }), fogSheet(16, 1.6, '#6fa58a', { alpha: .3, scale: 1.1, speed: .16, pos: [sx - 2, .3, 2.6], floor: true, seed: 14 }));
  const dust = particles({ n: 90, box: [9, 3, 4], center: [sx - 2, 1.6, 1.8], size: [.003, .009], speed: [.02, .08], seed: 44, bubble: false, color: '#cfffd8', opacity: .55, wob: .12 }); root.add(dust); up.push(dust.userData.update);

  // ---- green selector
  const sel = new T.Group(); root.add(sel); const sg = glowMat('#5dff2e', 2.6), H = 3.0, Wd = 1.6, parts = [];
  for (const sx1 of [-1, 1]) for (const sy of [-1, 1]) { parts.push(mesh(rbox(.36, .055, .045, .012), sg, [sx1 * (Wd / 2 - .18), sy * H / 2, 0], [0, 0, 0], 1, sel, false), mesh(rbox(.055, .42, .045, .012), sg, [sx1 * Wd / 2, sy * (H / 2 - .2), 0], [0, 0, 0], 1, sel, false)); }
  const arrow = mesh(new T.ConeGeometry(.13, .2, 4), sg, [0, H / 2 + .26, 0], [Math.PI, Math.PI / 4, 0], 1, sel, false), scan = mesh(plane(Wd - .06, .5), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: {}, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;void main(){float a=pow(v.y,3.)*.5+smoothstep(.96,1.,v.y);gl_FragColor=vec4(vec3(.25,1.,.12)*a*.55,1.);}' }), [0, 0, .02], [0, 0, 0], 1, sel, false); scan.renderOrder = 9;
  const SL = new T.PointLight('#5dff2e', 4, 3, 1.6); SL.position.z = .5; sel.add(SL); const S = opts.selector || {}, a = S.from ?? 0, t0 = clock.at(S.start ?? .2), t1 = clock.at(S.stop ?? '80%');
  ctx.events.selector = []; { const n = stop - a; for (let k = 1; k <= n; k++) ctx.events.selector.push(t0 + (t1 - t0) * k / n); }
  up.push(t => { const n = Math.max(1, stop - a), k = clamp((t - t0) / (t1 - t0)) * n, i = Math.min(n - 1, Math.floor(k)), f = clamp((k - i - .45) / .55), x = (a + i + (t >= t1 ? 1 : ease.inOut(f))) * GAP, lock = t >= t1 ? t - t1 : -1, pop = lock >= 0 ? 1 + .16 * Math.exp(-lock * 7) * Math.cos(lock * 22) : 1 + .02 * Math.sin(t * 9); sel.position.set(x, 1.66, .98); sel.scale.set(pop, pop, 1); const bl = lock >= 0 ? (lock < 1.1 && Math.floor(lock * 9) % 2 ? .5 : 1.25) : .9; sg.color.set('#5dff2e').multiplyScalar(2.4 * bl); SL.intensity = 4 * bl; arrow.position.y = H / 2 + .26 + Math.abs(Math.sin(t * 5)) * .07; scan.position.y = lerp(-H / 2 + .25, H / 2 - .25, (Math.sin(t * 3.4) + 1) / 2); });

  // ---- light
  const key = new T.SpotLight('#9fc4ff', 60, 14, .62, .8, 1.5); key.position.set(sx + 1.6, 3.6, 4.6); key.target.position.set(sx - .4, .9, 0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 4; key.shadow.bias = -.002; scene.add(key, key.target); key.userData = { base: key.position.clone(), size: .35 };
  scene.add(new T.HemisphereLight('#5f7fb0', '#2a5a30', .55));
  return {
    update: t => up.forEach(f => f(t)), lights: { area: [key], sky: [] }, reflect: { y: 0, hide: [floor] }, ground: () => 0,
    post: { exposure: 1.12, bloom: .32, bloomThreshold: 1.1, sat: 1.12, contrast: 1.08, vig: .75, grain: .045, ca: .012, lift: '#030507', dof: { focus: 4, range: .22, max: 6, near: .6 } }
  };
}
