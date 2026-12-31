// Offline-quality frame renderer: several jittered sub-frames are averaged for soft shadows,
// smooth edges and motion blur, then depth of field, bloom and grading are applied.
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { U, V, clamp, lerp } from './kit.js';

const FSV = `varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

export class Engine {
  constructor(w, h, samples) {
    this.w = w; this.h = h; this.samples = samples;
    const r = this.r = new T.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    r.setPixelRatio(1); r.setSize(w, h, false); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.NoToneMapping; r.info.autoReset = true;
    const hf = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
    this.main = new T.WebGLRenderTarget(w, h, { ...hf, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType) });
    this.acc = new T.WebGLRenderTarget(w, h, { ...hf, depthBuffer: false });
    this.half = [0, 1].map(() => new T.WebGLRenderTarget(w >> 1, h >> 1, { ...hf, depthBuffer: false }));
    this.refl = new T.WebGLRenderTarget(w >> 1, h >> 1, { ...hf, samples: 2 }); U.uRefl.value = this.refl.texture;
    this.mips = []; for (let i = 1; i <= 6; i++) this.mips.push(new T.WebGLRenderTarget(w >> i, h >> i, { ...hf, depthBuffer: false }));
    this.out = new T.WebGLRenderTarget(w, h, { type: T.UnsignedByteType, depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    this.fs = new T.Mesh(new T.PlaneGeometry(2, 2)); this.fs.frustumCulled = false; this.fsScene = new T.Scene(); this.fsScene.add(this.fs); this.fsCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.vcam = new T.PerspectiveCamera();
    const sm = (frag, uniforms, o = {}) => new T.ShaderMaterial({ vertexShader: FSV, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, ...o });
    this.mAcc = sm(`uniform sampler2D t;uniform float k;varying vec2 vUv;void main(){gl_FragColor=vec4(min(texture2D(t,vUv).rgb,vec3(60.))*k,1.);}`, { t: { value: null }, k: { value: 1 } }, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation });
    // half-res colour + signed blur radius in alpha
    this.mCoc = sm(`uniform sampler2D t,d;uniform float n,f,focus,range,maxc,near;varying vec2 vUv;
      void main(){float z=texture2D(d,vUv).x;float vz=n*f/(f-z*(f-n));float c=(vz-focus)/vz;c=c<0.?-near*max(0.,-c-range*.35):max(0.,c-range);gl_FragColor=vec4(texture2D(t,vUv).rgb,clamp(c*maxc*2.2,-maxc,maxc));}`,
      { t: { value: null }, d: { value: null }, n: { value: .1 }, f: { value: 100 }, focus: { value: 4 }, range: { value: .1 }, maxc: { value: 8 }, near: { value: 1 } });
    this.mDof = sm(`uniform sampler2D t;uniform vec2 px;uniform float maxc;varying vec2 vUv;
      void main(){vec4 c0=texture2D(t,vUv);vec3 s=c0.rgb;float w=1.;float mx=abs(c0.a);float a=0.;
      for(int i=1;i<44;i++){float r=sqrt(float(i)/44.)*maxc;a+=2.39996;vec4 q=texture2D(t,vUv+vec2(cos(a),sin(a))*r*px);
        float qc=q.a>c0.a+.6?min(abs(q.a),abs(c0.a)):abs(q.a);float k=smoothstep(r-1.2,r+1.2,qc);s+=q.rgb*k;w+=k;if(q.a<0.)mx=max(mx,abs(q.a)*k);}
      gl_FragColor=vec4(s/w,mx);}`, { t: { value: null }, px: { value: new T.Vector2(2 / w, 2 / h) }, maxc: { value: 8 } });
    this.mDown = sm(`uniform sampler2D t;uniform vec2 px;uniform float th;varying vec2 vUv;vec3 S(float x,float y){return texture2D(t,vUv+vec2(x,y)*px).rgb;}
      void main(){vec3 c=S(0.,0.)*.25+(S(-1.,-1.)+S(1.,-1.)+S(-1.,1.)+S(1.,1.))*.125+(S(-2.,0.)+S(2.,0.)+S(0.,2.)+S(0.,-2.))*.0625;
      if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th*.6,th*1.8,l);c=min(c,vec3(12.));}gl_FragColor=vec4(c,1.);}`, { t: { value: null }, px: { value: new T.Vector2() }, th: { value: 0 } });
    this.mUp = sm(`uniform sampler2D t;uniform vec2 px;uniform float k;varying vec2 vUv;vec3 S(float x,float y){return texture2D(t,vUv+vec2(x,y)*px).rgb;}
      void main(){vec3 c=S(0.,0.)*.25+(S(-1.,0.)+S(1.,0.)+S(0.,1.)+S(0.,-1.))*.125+(S(-1.,-1.)+S(1.,-1.)+S(-1.,1.)+S(1.,1.))*.0625;gl_FragColor=vec4(c*k,1.);}`, { t: { value: null }, px: { value: new T.Vector2() }, k: { value: 1 } }, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation });
    this.mOut = sm(`uniform sampler2D t,b,dof;uniform float useDof,bloom,exposure,sat,contrast,vig,grain,ca,seed,black;uniform vec3 lift,gain;varying vec2 vUv;
      vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537;vec3 b2=v*(.983729*v+.4329510)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b2),0.,1.);}
      float h(vec2 p){p=fract(p*vec2(443.897,441.423));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
      vec3 pick(vec2 u){vec3 c=texture2D(t,u).rgb;if(useDof>.5){vec4 d=texture2D(dof,u);c=mix(c,d.rgb,smoothstep(.35,1.6,d.a));}return c;}
      void main(){vec2 u=vec2(vUv.x,1.-vUv.y);vec2 d=u-.5;float r2=dot(d,d);vec3 c;
        if(ca>0.){vec2 o=d*r2*ca;c=vec3(pick(u+o).r,pick(u).g,pick(u-o).b);}else c=pick(u);
        c+=texture2D(b,u).rgb*bloom;c*=exposure;c*=mix(1.,smoothstep(1.05,.18,length(d*vec2(1.,.92))*1.15),vig);
        c=aces(c*1.6);c=pow(c,vec3(1./2.2));
        c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,sat);c=(c-.5)*contrast+.5;c=c*gain+lift*(1.-c);
        c+=(h(vUv*vec2(1080.,1920.)*.5+seed)-.5)*grain;gl_FragColor=vec4(clamp(c,0.,1.)*(1.-black),1.);}`,
      { t: { value: null }, b: { value: null }, dof: { value: null }, useDof: { value: 0 }, bloom: { value: .5 }, exposure: { value: 1 }, sat: { value: 1 }, contrast: { value: 1 }, vig: { value: .5 }, grain: { value: .03 }, ca: { value: 0 }, seed: { value: 0 }, black: { value: 0 }, lift: { value: new T.Color(0, 0, 0) }, gain: { value: new T.Color(1, 1, 1) } });
    const pm = new T.PMREMGenerator(r); this.envRoom = pm.fromScene(new RoomEnvironment(), .04).texture; this.pm = pm;
  }
  envFrom(scene) { return this.pm.fromScene(scene, .02).texture; }
  pass(m, rt, clear = false) { this.fs.material = m; this.r.autoClear = clear; this.r.setRenderTarget(rt); this.r.render(this.fsScene, this.fsCam); this.r.autoClear = true; }

  /** view of the scene mirrored in the horizontal plane y = level */
  reflect(scene, cam, level, hide) {
    const v = this.vcam, cp = new T.Vector3().setFromMatrixPosition(cam.matrixWorld), n = V(0, 1, 0), pp = V(cp.x, level, cp.z), rot = new T.Matrix4().extractRotation(cam.matrixWorld);
    const view = pp.clone().sub(cp).reflect(n).negate().add(pp), tgt = pp.clone().sub(V(0, 0, -1).applyMatrix4(rot).add(cp)).reflect(n).negate().add(pp);
    v.position.copy(view); v.up.set(0, 1, 0).applyMatrix4(rot).reflect(n); v.lookAt(tgt); v.near = cam.near; v.far = cam.far; v.updateMatrixWorld(); v.projectionMatrix.copy(cam.projectionMatrix);
    U.uReflMat.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    const pl = new T.Plane().setFromNormalAndCoplanarPoint(n, V(0, level, 0)).applyMatrix4(v.matrixWorldInverse), c = new T.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), pe = v.projectionMatrix.elements;
    const q = new T.Vector4((Math.sign(c.x) + pe[8]) / pe[0], (Math.sign(c.y) + pe[9]) / pe[5], -1, (1 + pe[10]) / pe[14]); c.multiplyScalar(2 / c.dot(q)); pe[2] = c.x; pe[6] = c.y; pe[10] = c.z + 1 - .003; pe[14] = c.w;
    hide.forEach(o => o.visible = false); this.r.setRenderTarget(this.refl); this.r.clear(); this.r.render(scene, v); hide.forEach(o => o.visible = true);
  }

  /** shot = {scene, camera, lights, post, reflect, update(t)} */
  frame(shot, t, frameNo, fps) {
    const { scene, camera, lights, post: P } = shot, N = this.samples, r = this.r;
    r.setRenderTarget(this.acc); r.setClearColor(0, 0); r.clear();
    for (let s = 0; s < N; s++) {
      const ts = t + (N > 1 ? (s / N - .5 + .5 / N) * (P.shutter ?? .5) / fps : 0);
      camera.clearViewOffset(); shot.update(Math.max(0, ts)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld();
      const a = (s + .5) / N, b = halton(s + 1, 2), ang = a * 2.39996 * N, rad = Math.sqrt(a);
      for (const L of lights.area || []) { const u = L.userData; L.position.copy(u.base).add(V(Math.cos(ang) * rad * u.size, Math.sin(ang * 1.3) * rad * u.size * .4, Math.sin(ang) * rad * u.size)); }
      (lights.sky || []).forEach((L, i, A) => { const k = s * A.length + i, n = N * A.length, el = Math.asin(Math.sqrt(lerp(.22, 1, (k + .5) / n))), az = k * 2.39996 + .7; const c = L.userData.center; L.position.set(c.x + Math.cos(az) * Math.cos(el) * 12, c.y + Math.sin(el) * 12, c.z + Math.sin(az) * Math.cos(el) * 12); });
      if (shot.reflect && (s === 0)) { r.shadowMap.autoUpdate = true; this.reflect(scene, camera, shot.reflect.y, shot.reflect.hide); }
      camera.setViewOffset(this.w, this.h, halton(s + 1, 2) - .5, halton(s + 1, 3) - .5, this.w, this.h); camera.updateProjectionMatrix();
      r.setRenderTarget(this.main); r.render(scene, camera);
      this.mAcc.uniforms.t.value = this.main.texture; this.mAcc.uniforms.k.value = 1 / N; this.pass(this.mAcc, this.acc);
    }
    camera.clearViewOffset();
    const o = this.mOut.uniforms; o.useDof.value = 0;
    if (P.dof) {
      const c = this.mCoc.uniforms; c.t.value = this.acc.texture; c.d.value = this.main.depthTexture; c.n.value = camera.near; c.f.value = camera.far; c.focus.value = P.dof.focus; c.range.value = P.dof.range ?? .06; c.maxc.value = P.dof.max ?? 8; c.near.value = P.dof.near ?? 1; this.pass(this.mCoc, this.half[0]);
      const d = this.mDof.uniforms; d.t.value = this.half[0].texture; d.maxc.value = P.dof.max ?? 8; this.pass(this.mDof, this.half[1]); o.dof.value = this.half[1].texture; o.useDof.value = 1;
    }
    let src = this.acc; this.mips.forEach((m, i) => { const u = this.mDown.uniforms; u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); u.th.value = i === 0 ? (P.bloomThreshold ?? 1) : 0; this.pass(this.mDown, m); src = m; });
    for (let i = this.mips.length - 1; i > 0; i--) { const u = this.mUp.uniforms; u.t.value = this.mips[i].texture; u.px.value.set(1 / this.mips[i].width, 1 / this.mips[i].height); u.k.value = .85; this.pass(this.mUp, this.mips[i - 1]); }
    o.t.value = this.acc.texture; o.b.value = this.mips[0].texture; o.bloom.value = P.bloom ?? .3; o.exposure.value = P.exposure ?? 1; o.sat.value = P.sat ?? 1; o.contrast.value = P.contrast ?? 1; o.vig.value = P.vig ?? .5; o.grain.value = P.grain ?? .03; o.ca.value = P.ca ?? 0; o.seed.value = (frameNo * 7.13) % 97; o.black.value = clamp(P.black ?? 0);
    o.lift.value.set(P.lift ?? 0); o.gain.value.set(P.gain ?? 0xffffff); o.lift.value.convertLinearToSRGB(); o.gain.value.convertLinearToSRGB();
    this.pass(this.mOut, this.out);
    const buf = new Uint8Array(this.w * this.h * 4); r.readRenderTargetPixels(this.out, 0, 0, this.w, this.h, buf); return buf;
  }
}
