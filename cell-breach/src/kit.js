// Small shared toolbox: maths, materials, geometry, textures, atmosphere.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const k = clamp((x - a) / ((b - a) || 1e-6)); return k * k * (3 - 2 * k); };
export const ease = { inOut: k => k * k * (3 - 2 * k), linear: k => k, out: k => 1 - (1 - k) ** 3, in: k => k ** 3, back: k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2 };
export const DEG = Math.PI / 180;
export const V = (x, y, z) => new T.Vector3(x, y, z);
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** smooth wandering value in -1..1, different for every seed */
export const wander = (t, seed) => Math.sin(t * .9 + seed * 7.3) * .5 + Math.sin(t * 1.7 + seed * 3.1) * .3 + Math.sin(t * .43 + seed * 11.9) * .2;

// ------------------------------------------------------------ shared shader globals
export const U = {
  uTime: { value: 0 }, uCaustic: { value: 0 }, uCausticCol: { value: new T.Color(0x7dffc0) },
  uRim: { value: new T.Color(0, 0, 0) },
  uRefl: { value: null }, uReflMat: { value: new T.Matrix4() },
};
export const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float caustic(vec2 p,float t){vec2 q=mod(p*1.6,6.2831)-250.;vec2 i=q;float c=1.;for(int n=0;n<4;n++){float k=t*(1.-3.5/float(n+1));i=q+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));c+=1./length(vec2(q.x/(sin(i.x+k)/.006),q.y/(cos(i.y+k)/.006)));}c/=4.;c=1.17-pow(c,1.4);return clamp(pow(abs(c),7.),0.,3.);}
`;

/** Adds world position, underwater caustics and a rim light to any standard material. */
function inject(m, extra = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, extra.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 wp_=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wp_=instanceMatrix*wp_;
        #endif
        vWPos=(modelMatrix*wp_).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWPos; uniform float uTime,uCaustic; uniform vec3 uCausticCol,uRim; uniform sampler2D uRefl; uniform mat4 uReflMat;
      ${NOISE}
      ${extra.head || ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${extra.normal || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${extra.color || ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${extra.rough || ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 wn_=inverseTransformDirection(normal,viewMatrix); vec3 vd_=normalize(vViewPosition);
          float fr_=pow(1.-clamp(dot(normal,vd_),0.,1.),3.);
          totalEmissiveRadiance+=uRim*fr_*(.35+.65*clamp(wn_.y+.4,0.,1.));
          if(uCaustic>0.) totalEmissiveRadiance+=diffuseColor.rgb*uCausticCol*uCaustic*caustic(vWPos.xz+vWPos.y*vec2(.45,.3),uTime*.55)*clamp(wn_.y*.6+.5,0.,1.);
        }
        ${extra.emissive || ''}`)
      .replace('#include <opaque_fragment>', `${extra.out || ''}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'cb' + (extra.key || '');
  return m;
}
const mcache = new Map();
export function mat(color, o = {}) {
  const { rough = .62, metal = 0, emissive = 0, ei = 1, flat = false, vc = false, side = T.FrontSide, map = null, bump = null, bumpScale = 1, opacity = 1, env = 1, extra = null, roughMap = null, unique = false } = o;
  const key = extra || unique || map || bump || roughMap ? null : [color, rough, metal, emissive, ei, flat, vc, side, opacity, env].join();
  if (key && mcache.has(key)) return mcache.get(key);
  const m = new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive, emissiveIntensity: ei, flatShading: flat, vertexColors: vc, side, map, bumpMap: bump, bumpScale, roughnessMap: roughMap, transparent: opacity < 1, opacity, envMapIntensity: env });
  inject(m, extra || {});
  if (key) mcache.set(key, m);
  return m;
}
export const glowMat = (color, i = 1, o = {}) => new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(i), fog: false, ...o });

// ------------------------------------------------------------ geometry
const gcache = new Map();
const memo = (k, f) => { if (!gcache.has(k)) gcache.set(k, f()); return gcache.get(k); };
export const rbox = (w, h, d, r = .03, s = 3) => memo(`rb${w},${h},${d},${r},${s}`, () => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4)));
export const box = (w, h, d) => memo(`b${w},${h},${d}`, () => new T.BoxGeometry(w, h, d));
export const cyl = (a, b, h, s = 24, open = false) => memo(`c${a},${b},${h},${s},${open}`, () => new T.CylinderGeometry(a, b, h, s, 1, open));
export const sph = (r, a = 20, b = 14) => memo(`s${r},${a},${b}`, () => new T.SphereGeometry(r, a, b));
export const plane = (w, h) => memo(`p${w},${h}`, () => new T.PlaneGeometry(w, h));
export const tor = (R, r, a = 10, b = 28, arc = Math.PI * 2) => memo(`t${R},${r},${a},${b},${arc}`, () => new T.TorusGeometry(R, r, a, b, arc));
export function mesh(g, m, p = [0, 0, 0], r = [0, 0, 0], s = 1, parent = null, shadow = true) {
  const o = new T.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s);
  o.castShadow = o.receiveShadow = shadow; if (parent) parent.add(o); return o;
}
/** tapered block, good for skirts, roofs, hair strands: bottom size (w0,d0), top size (w1,d1) */
export function taper(w0, d0, w1, d1, h, bev = 0) {
  return memo(`tp${[w0, d0, w1, d1, h, bev]}`, () => {
    const g = new RoundedBoxGeometry(1, 1, 1, 3, bev || .08), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const k = p.getY(i) + .5; p.setXYZ(i, p.getX(i) * lerp(w0, w1, k), (k - .5) * h, p.getZ(i) * lerp(d0, d1, k)); }
    g.computeVertexNormals(); return g;
  });
}
/** chunky low-poly blob */
export function blob(r, detail, jitter, seed) {
  return memo(`bl${[r, detail, jitter, seed]}`, () => {
    const g = new T.IcosahedronGeometry(r, detail), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = hash(Math.round(x * 97) + Math.round(y * 89) * 3.3 + Math.round(z * 83) * 7.7 + seed), k = 1 + (n - .5) * jitter; p.setXYZ(i, x * k, y * k, z * k); }
    g.computeVertexNormals(); return g;
  });
}
/** Collects many small static pieces into one vertex-coloured mesh (fast to draw). */
export class Batch {
  constructor(material) { this.m = material; this.parts = []; }
  add(g, color, p = [0, 0, 0], r = [0, 0, 0], s = 1, base = null) {
    let q = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k);
    const M = new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), Array.isArray(s) ? V(...s) : V(s, s, s));
    if (base) M.premultiply(base); q.applyMatrix4(M);
    const c = new T.Color(color), n = q.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    q.setAttribute('color', new T.BufferAttribute(a, 3)); this.parts.push(q); return this;
  }
  build(parent, shadow = true) { if (!this.parts.length) return null; const o = new T.Mesh(mergeGeometries(this.parts), this.m); o.castShadow = o.receiveShadow = shadow; parent.add(o); this.parts = []; return o; }
}
export const at = (x, y, z, ry = 0, s = 1) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), V(s, s, s));

// ------------------------------------------------------------ canvas textures
export function tex(w, h, draw, { srgb = true, repeat = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new T.CanvasTexture(c); t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat); } return t;
}
export const FONT = '"Montserrat CB"';
export function speckle(g, w, h, n, colors, r0, r1, R, alpha = .2) { for (let i = 0; i < n; i++) { g.globalAlpha = alpha * R(); g.fillStyle = colors[Math.floor(R() * colors.length)]; g.beginPath(); g.ellipse(R() * w, R() * h, r0 + R() * (r1 - r0), r0 + R() * (r1 - r0), R() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; }
export function woodTex(base, dark, planks, seed, horizontal = false) {
  return tex(1024, 1024, (g, w, h) => {
    const R = rng(seed); if (horizontal) { g.translate(w, 0); g.rotate(Math.PI / 2); }
    for (let i = 0; i < planks; i++) {
      const x = i * w / planks, pw = w / planks; const c = new T.Color(base).offsetHSL((R() - .5) * .02, (R() - .5) * .08, (R() - .5) * .07); g.fillStyle = '#' + c.getHexString(); g.fillRect(x, 0, pw, h);
      g.save(); g.beginPath(); g.rect(x, 0, pw, h); g.clip(); g.strokeStyle = dark;
      for (let j = 0; j < 26; j++) { const lx = x + R() * pw; g.globalAlpha = .08 + R() * .22; g.lineWidth = 1 + R() * 2.5; g.beginPath(); g.moveTo(lx, 0); const a = R() * 14, f = 1 + R() * 3, ph = R() * 6; for (let y = 0; y <= h; y += 24) g.lineTo(lx + Math.sin(y / h * f * 6.28 + ph) * a, y); g.stroke(); }
      for (let j = 0; j < 2; j++) { const kx = x + pw * (.2 + R() * .6), ky = R() * h; for (let r = 4; r > 0; r--) { g.globalAlpha = .3; g.beginPath(); g.ellipse(kx, ky, r * 4, r * 8, 0, 0, 7); g.stroke(); } }
      g.restore(); g.globalAlpha = .85; g.fillStyle = '#05080a'; g.fillRect(x - 2, 0, 4, h);
      g.globalAlpha = .35; g.fillStyle = '#ffffff'; g.fillRect(x + 3, 0, 1.5, h); g.globalAlpha = 1;
    }
  });
}

// ------------------------------------------------------------ atmosphere
const SPR_V = `varying vec2 vUv;varying vec3 vP;varying float vZ;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vec4 v=viewMatrix*w;vZ=-v.z;gl_Position=projectionMatrix*v;}`;
export function fogSheet(w, h, color, { alpha = .35, scale = 1, speed = .1, pos = [0, 0, 0], rot = [0, 0, 0], floor = false, add = false, seed = 0 } = {}) {
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: add ? T.AdditiveBlending : T.NormalBlending,
    uniforms: { uTime: U.uTime, c: { value: new T.Color(color) }, a: { value: alpha }, s: { value: scale }, sp: { value: speed }, sd: { value: seed } }, vertexShader: SPR_V,
    fragmentShader: `${NOISE} uniform float uTime,a,s,sp,sd;uniform vec3 c;varying vec2 vUv;varying float vZ;void main(){vec2 p=vUv*vec2(${(w / 2).toFixed(2)},${(h / 2).toFixed(2)})*s+sd;float n=fbm(p+vec2(uTime*sp,uTime*sp*.3)+fbm(p*1.7-uTime*sp*.6)*1.2);
      float e=smoothstep(0.,.25,vUv.x)*smoothstep(1.,.75,vUv.x)*${floor ? 'smoothstep(1.,.15,vUv.y)*smoothstep(0.,.12,vUv.y)' : 'smoothstep(0.,.3,vUv.y)*smoothstep(1.,.7,vUv.y)'};
      gl_FragColor=vec4(c,a*e*smoothstep(.3,.75,n)*smoothstep(.4,1.6,vZ));}`
  });
  const o = new T.Mesh(plane(w, h), m); o.position.set(...pos); o.rotation.set(...rot); o.renderOrder = 5; return o;
}
/** soft light cone / shaft */
export function shaft(r0, r1, h, color, i = .5, seg = 32) {
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uTime: U.uTime, c: { value: new T.Color(color) }, i: { value: i } },
    vertexShader: `varying vec2 vUv;varying vec3 vN,vV;void main(){vUv=uv;vec4 v=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-v.xyz;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `uniform vec3 c;uniform float i,uTime;varying vec2 vUv;varying vec3 vN,vV;void main(){float f=abs(dot(normalize(vN),normalize(vV)));gl_FragColor=vec4(c*i*pow(f,2.2)*pow(vUv.y,1.6)*(.88+.12*sin(uTime*1.3+vUv.x*25.)),1.);}`
  });
  const o = new T.Mesh(cyl(r0, r1, h, seg, true), m); o.renderOrder = 6; return o;
}
/** round soft glow that always faces the camera */
export function halo(color, size, i = 1) {
  const m = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(color) }, i: { value: i }, s: { value: size } },
    vertexShader: `uniform float s;varying vec2 p;void main(){p=position.xy*2.;vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);v.xy+=position.xy*s;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `uniform vec3 c;uniform float i;varying vec2 p;void main(){float r=length(p);float a=pow(max(0.,1.-r),2.6);gl_FragColor=vec4(c*i*a,1.);}`
  });
  const o = new T.Mesh(plane(1, 1), m); o.frustumCulled = false; o.renderOrder = 7; return o;
}
/** rising bubbles or drifting specks, position is a pure function of time */
export function particles({ n, box: [bx, by, bz], center = [0, 0, 0], size = [.01, .03], speed = [.1, .3], seed = 1, bubble = true, color = 0xffffff, wob = .06, opacity = .8 }) {
  const R = rng(seed), g = sph(1, 12, 8);
  const m = bubble ? new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { c: { value: new T.Color(color) }, o: { value: opacity } },
    vertexShader: `varying vec3 vN,vV;void main(){vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);vN=normalMatrix*mat3(instanceMatrix)*normal;vV=-v.xyz;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `uniform vec3 c;uniform float o;varying vec3 vN,vV;void main(){vec3 n=normalize(vN),v=normalize(vV);float f=pow(1.-abs(dot(n,v)),2.2);float h=pow(max(0.,dot(n,normalize(vec3(-.45,.7,.55)))),40.);gl_FragColor=vec4(c*(.35+f*1.4)+h*3.,o*(f*.85+.08+h));}`
  }) : new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const o = new T.InstancedMesh(g, m, n); o.frustumCulled = false; o.renderOrder = 4; const P = [];
  for (let i = 0; i < n; i++) P.push({ x: (R() - .5) * bx, y0: R(), z: (R() - .5) * bz, s: lerp(size[0], size[1], R() ** 2), v: lerp(speed[0], speed[1], R()), p: R() * 6.28 });
  const M = new T.Matrix4();
  o.userData.update = t => { P.forEach((q, i) => { const k = ((q.y0 + q.v * t / by) % 1 + 1) % 1, f = Math.min(1, k * 8, (1 - k) * 8); M.makeScale(q.s * f, q.s * f, q.s * f); M.setPosition(center[0] + q.x + Math.sin(t * 2 + q.p) * wob, center[1] + (k - .5) * by, center[2] + q.z + Math.cos(t * 1.6 + q.p) * wob); o.setMatrixAt(i, M); }); o.instanceMatrix.needsUpdate = true; };
  o.userData.update(0); return o;
}

// ------------------------------------------------------------ cup
export const CUP = { r: .115, rb: .085, h: .2 };
export function cupGeo() {
  return memo('cup', () => {
    const { r, rb, h } = CUP, P = [[0, 0], [rb * .8, 0], [rb * .97, .004], [rb, .014], [lerp(rb, r, .5), h * .5], [r, h - .006], [r - .004, h], [r - .012, h - .002], [r - .016, h - .01], [lerp(rb, r, .5) - .014, h * .5], [rb - .014, .024], [0, .018]].map(p => new T.Vector2(...p));
    const body = new T.LatheGeometry(P, 40).toNonIndexed();
    const hd = new T.TorusGeometry(.052, .0135, 10, 22, Math.PI * 1.12).toNonIndexed(); hd.rotateZ(-Math.PI / 2 - .19); hd.scale(1.05, 1.15, 1.25); hd.translate(lerp(rb, r, .52) - .003, h * .52, 0);
    const g = mergeGeometries([body, hd]); g.computeVertexNormals();
    // keep the cup smooth: recompute from the original smooth normals
    const b2 = new T.LatheGeometry(P, 40).toNonIndexed(); g.attributes.normal.array.set(b2.attributes.normal.array, 0); g.attributes.normal.array.set(hd.attributes.normal.array, b2.attributes.normal.array.length);
    return g;
  });
}
