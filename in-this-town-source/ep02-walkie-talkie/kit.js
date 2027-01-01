import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
export {T};
export const scene=new T.Scene();
export const PI=Math.PI;
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const lerp=(a,b,k)=>a+(b-a)*k;
export const lin=(t,a,b)=>clamp((t-a)/(b-a));
export const ss=(t,a,b)=>{const k=lin(t,a,b);return k*k*(3-2*k)};
export const eo=(t,a,b)=>1-Math.pow(1-lin(t,a,b),3);
export const ei=(t,a,b)=>Math.pow(lin(t,a,b),2);
export const spring=(t,f=14,d=6)=>t<=0?0:1-Math.exp(-d*t)*Math.cos(f*t);
export const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)};
export const wob=(t,s=0)=>Math.sin(t*1.3+s)*.5+Math.sin(t*2.1+s*2.3)*.3+Math.sin(t*3.7+s*1.7)*.2;
export const v3=(x,y,z)=>new T.Vector3(x,y,z);
export const canvas=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c};
export const tex=(c,rep)=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...rep)}return t};
const shade=(c,k)=>{const q=new T.Color(c);return'#'+(k<1?q.multiplyScalar(k):q.lerp(new T.Color('#fff'),k-1)).getHexString()};
export {shade};
const paint=(g,c)=>{const col=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=col.r;a[i*3+1]=col.g;a[i*3+2]=col.b}g.setAttribute('color',new T.BufferAttribute(a,3));return g};
const clean=g=>{for(const k of Object.keys(g.attributes))if(!['position','normal','color'].includes(k))g.deleteAttribute(k);g.clearGroups();return g.index?g.toNonIndexed():g};
export const rbox=(w,h,d,r=.07,seg=2)=>new RoundedBoxGeometry(w,h,d,seg,Math.min(r,w/2.1,h/2.1,d/2.1));

/* ---------- a set: merged static geometry you can switch on per shot ---------- */
export const sets={};
export class Stage{
 constructor(name){this.g=new T.Group();this.g.visible=false;scene.add(this.g);this.s=[];this.gl=[];this.ns=[];this.M=new T.Matrix4();sets[name]=this}
 put(g,c,o={}){g=clean(g);paint(g,c);g.applyMatrix4(this.M);(o.glow?this.gl:o.ns?this.ns:this.s).push(g)}
 tr(g,x,y,z,o){const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(o.rx||0,o.ry||0,o.rz||0));m.setPosition(x,y,z);g.applyMatrix4(m);return g}
 box(x,y,z,w,h,d,c,o={}){this.put(this.tr(o.flat?new T.BoxGeometry(w,h,d):rbox(w,h,d,o.r??.06,o.seg||1),x,y,z,o),c,o);return this}
 cyl(x,y,z,r1,r2,h,c,o={}){this.put(this.tr(new T.CylinderGeometry(r1,r2,h,o.n||24),x,y,z,o),c,o);return this}
 sph(x,y,z,r,c,o={}){const g=new T.SphereGeometry(r,o.n||20,o.m||14);if(o.s)g.scale(...o.s);this.put(this.tr(g,x,y,z,o),c,o);return this}
 tor(x,y,z,r,t,c,o={}){this.put(this.tr(new T.TorusGeometry(r,t,10,o.n||32,o.arc||PI*2),x,y,z,o),c,o);return this}
 cone(x,y,z,r,h,c,o={}){this.put(this.tr(new T.ConeGeometry(r,h,o.n||24),x,y,z,o),c,o);return this}
 at(x,y,z,ry,fn){const old=this.M.clone();this.M=this.M.clone().multiply(new T.Matrix4().makeTranslation(x,y,z)).multiply(new T.Matrix4().makeRotationY(ry));fn();this.M=old;return this}
 plane(x,y,z,w,h,c,o={}){const t=c.getContext?tex(c,o.rep):c;const m=new T.Mesh(new T.PlaneGeometry(w,h),o.glow?new T.MeshBasicMaterial({map:t,transparent:!!o.tr}):new T.MeshStandardMaterial({map:t,roughness:o.rough??.7,transparent:!!o.tr,side:o.dbl?T.DoubleSide:T.FrontSide}));m.position.set(x,y,z);m.rotation.set(o.rx||0,o.ry||0,o.rz||0);m.receiveShadow=true;m.castShadow=!!o.cast;this.g.add(m);return m}
 add(o){this.g.add(o);return o}
 done(rough=.58){if(this.s.length){const m=new T.Mesh(mergeGeometries(this.s),new T.MeshStandardMaterial({vertexColors:true,roughness:rough}));m.castShadow=m.receiveShadow=true;this.g.add(m)}if(this.ns.length){const m=new T.Mesh(mergeGeometries(this.ns),new T.MeshStandardMaterial({vertexColors:true,roughness:.8}));m.receiveShadow=true;this.g.add(m)}if(this.gl.length)this.g.add(new T.Mesh(mergeGeometries(this.gl),new T.MeshBasicMaterial({vertexColors:true})));return this}
}
/* ---------- dynamic objects ---------- */
export const dyn=[];export const reg=o=>{o.visible=false;scene.add(o);dyn.push(o);return o};
const cache={};export const mat=(c,o={})=>{const k=c+JSON.stringify(o);return cache[k]||=new T.MeshStandardMaterial({color:c,roughness:.55,...o})};
export const B=(p,x,y,z,w,h,d,c,r=.07,seg=2)=>{const m=new T.Mesh(rbox(w,h,d,r,seg),c.isMaterial||Array.isArray(c)?c:mat(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m};
export const mesh=(p,g,c,x=0,y=0,z=0)=>{const m=new T.Mesh(g,c.isMaterial?c:mat(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m};
export const show=(o,x,y,z,ry=0,rx=0,rz=0,s=1)=>{o.visible=true;o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.setScalar(s);o.updateMatrixWorld(true);return o};
export const wpos=o=>o.getWorldPosition(v3());

/* ---------- fabric ---------- */
const S=256;let seed=1;const rnd=()=>hash(seed++);
function weave(x,c,amt=.06){x.fillStyle=c;x.fillRect(0,0,S,S);for(let i=0;i<S;i+=2){x.fillStyle=`rgba(0,0,0,${amt*rnd()})`;x.fillRect(i,0,1,S);x.fillStyle=`rgba(255,255,255,${amt*rnd()})`;x.fillRect(0,i,S,1)}}
function folds(x,n=7,a=.16){a*=.6;for(let i=0;i<n;i++){const y=rnd()*S,l=110+rnd()*150,x0=rnd()*S-90,dy=(rnd()-.5)*120;for(const[c,o,w]of[['0,0,0',0,20],['255,255,255',-15,12]]){x.strokeStyle=`rgba(${c},${a*(c[0]==='0'?1:.55)})`;x.lineWidth=w;x.lineCap='round';x.filter='blur(8px)';x.beginPath();x.moveTo(x0,y+o);x.quadraticCurveTo(x0+l/2,y+dy+o,x0+l,y+dy*.4+o);x.stroke()}}x.filter='none'}
const edge=(x,a=.22)=>{const g=x.createLinearGradient(0,0,S,0);g.addColorStop(0,`rgba(0,0,0,${a})`);g.addColorStop(.18,'rgba(0,0,0,0)');g.addColorStop(.82,'rgba(0,0,0,0)');g.addColorStop(1,`rgba(0,0,0,${a})`);x.fillStyle=g;x.fillRect(0,0,S,S)};
const band=(x,y,h,c,rib=0)=>{x.fillStyle=c;x.fillRect(0,y,S,h);if(rib)for(let i=0;i<S;i+=8){x.fillStyle='rgba(0,0,0,.16)';x.fillRect(i,y,3,h)}x.fillStyle='rgba(0,0,0,.25)';x.fillRect(0,y-2,S,3)};
export const FAB={
 plain:(c)=>x=>{weave(x,c);folds(x);edge(x)},
 hoodie:(c)=>x=>{weave(x,c,.05);folds(x,8,.2);edge(x);band(x,S-34,34,shade(c,.86),1)},
 jeans:(c='#3c66b0')=>x=>{weave(x,c,.2);const g=x.createRadialGradient(128,90,10,128,90,120);g.addColorStop(0,'rgba(255,255,255,.28)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,S,S);folds(x,5,.14);edge(x,.3);x.strokeStyle='rgba(240,190,90,.75)';x.lineWidth=3;x.setLineDash([9,6]);x.beginPath();x.moveTo(14,0);x.lineTo(14,S);x.moveTo(242,0);x.lineTo(242,S);x.stroke();x.setLineDash([]);band(x,S-26,26,shade(c,1.25))},
 stripes:(c,d,n=7)=>x=>{weave(x,c,.05);x.fillStyle=d;for(let i=0;i<n;i++)x.fillRect(0,(i+.25)*S/n,S,S/n*.45);folds(x,5,.14);edge(x)},
 vstripes:(c,d,n=8)=>x=>{weave(x,c,.05);x.fillStyle=d;for(let i=0;i<n;i++)x.fillRect((i+.3)*S/n,0,S/n*.35,S);folds(x,6,.14);edge(x)},
 plaid:(c,d,e)=>x=>{weave(x,c,.06);x.globalAlpha=.5;x.fillStyle=d;for(let i=0;i<4;i++){x.fillRect(i*64+8,0,26,S);x.fillRect(0,i*64+8,S,26)}x.fillStyle=e;for(let i=0;i<4;i++){x.fillRect(i*64+48,0,5,S);x.fillRect(0,i*64+48,S,5)}x.globalAlpha=1;folds(x,5,.14);edge(x)},
 dots:(c,d)=>x=>{weave(x,c,.04);x.fillStyle=d;for(let i=0;i<6;i++)for(let j=0;j<6;j++){x.beginPath();x.arc(i*43+(j%2?32:11),j*43+20,7,0,7);x.fill()}folds(x,7,.13);edge(x,.15)}};
const fabT=f=>tex(canvas(S,S,x=>f(x)));
export const cloth=(f,over)=>new T.MeshStandardMaterial({map:fabT(x=>{f(x);over&&over(x)}),roughness:.85});

/* ---------- chunky strand hair ---------- */
function strand(p0,p1,p2,w,th,n){const R=6,K=7,pos=[],idx=[];const a=v3(...p0),b=v3(...p1),c=v3(...p2),N=v3(...n).normalize();
 for(let k=0;k<R;k++){const u=k/(R-1),q=a.clone().multiplyScalar((1-u)**2).addScaledVector(b,2*u*(1-u)).addScaledVector(c,u*u),t=b.clone().sub(a).multiplyScalar(2*(1-u)).addScaledVector(c.clone().sub(b),2*u).normalize(),s=t.clone().cross(N).normalize(),o=s.clone().cross(t).normalize(),pr=u<.3?lerp(.75,1,u/.3):Math.pow(1-(u-.3)/.7,.75);
  for(let j=0;j<K;j++){const g=j/K*PI*2;const P=q.clone().addScaledVector(s,Math.cos(g)*w*pr).addScaledVector(o,Math.sin(g)*th*pr);pos.push(P.x,P.y,P.z)}}
 for(let k=0;k<R-1;k++)for(let j=0;j<K;j++){const a=k*K+j,b=k*K+(j+1)%K,c=a+K,d=b+K;idx.push(a,c,b,b,c,d)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g.toNonIndexed()}
const HR=.44;
function cap(list,c,low=.3,r=.47){const R_=r+.005,q=[];q.push(new T.Vector2(R_,.6));for(let i=0;i<=5;i++){const a=i/5*PI/2;q.push(new T.Vector2(R_-.2+Math.cos(a)*.2,.635+Math.sin(a)*.2))}q.push(new T.Vector2(0,.835));const s=new T.LatheGeometry(q,32);list.push(paint(clean(s),hs(c,.74)));
 const b=new T.CylinderGeometry(r,r*.98,.64-low,24,1,true,PI*.3,PI*1.4);b.translate(0,(.64+low)/2,-.01);list.push(paint(clean(b),hs(c,.66)))}
const hs=(c,k)=>'#'+new T.Color(c).multiplyScalar(k).getHexString();
export const HAIR={
 messy(c,sd=3){const L=[];cap(L,c,.16);const S_=(a,b,d,w,t,n,i)=>L.push(paint(strand(a,b,d,w,t,n),hs(c,.78+hash(sd+i)*.62)));
  for(let i=0;i<34;i++){const a=i*2.39996,e=lerp(1.45,.12,Math.sqrt(i/34)),r=.44,y=.5+Math.sin(e)*.36,h=Math.cos(e)*r;const x=Math.cos(a)*h,z=Math.sin(a)*h-.02;if(z>.24&&e<.75)continue;const l=.24+hash(sd+i*1.7)*.16,sw=.16*(hash(sd+i*3.1)-.3);
   S_([x*.9,y-.03,z*.9],[x*1.2+sw,y+.09+Math.sin(e)*.07,z*1.2],[x*1.3+Math.cos(a+1)*l*.5+sw,y-.05+Math.sin(e)*l*.55,z*1.3+Math.sin(a+1)*l*.5],.115,.06,[x,.6*Math.sin(e)+.2,z],i)}
  for(let i=0;i<8;i++){const u=i/7,x=lerp(-.36,.36,u),z=Math.sqrt(Math.max(0,.2-x*x))+.02;S_([x*.8+.03,.86,z*.72],[x*1.0+.05,.9,z*1.28],[x*1.04-.1+hash(sd+i)*.12,.56+hash(sd+i*2)*.1,z*1.16+.03],.1,.05,[x,.4,z],50+i)}
  for(const s of[-1,1])for(let i=0;i<4;i++){const z=.24-i*.16;S_([s*.4,.66,z],[s*.53,.5,z+.02],[s*.47,.24+hash(sd+i+s)*.1,z+.05],.1,.045,[s,0,.2],70+i+s)}
  for(let i=0;i<9;i++){const a=PI+(i-4)*.27,x=Math.sin(a)*.44,z=Math.cos(a)*.44;S_([x,.5,z],[x*1.15,.3,z*1.15],[x*1.04+.03,.02+hash(sd+i*5)*.09,z*1.1],.11,.05,[x,0,z],90+i)}
  return mergeGeometries(L)},
 long(c,sd=8,len=.75){const L=[];cap(L,c,.1,.475);const S_=(a,b,d,w,t,n,i)=>L.push(paint(strand(a,b,d,w,t,n),hs(c,.8+hash(sd+i)*.5)));
  for(let i=0;i<22;i++){const a=i/22*PI*2,x=Math.cos(a)*.2,z=Math.sin(a)*.2-.02;S_([x*.3,.86,z*.3-.02],[x*1.9,.87,z*1.9],[x*2.35,.56,z*2.35],.1,.04,[x,.8,z],i)}
  for(let i=0;i<9;i++){const u=i/8,x=lerp(-.37,.37,u),z=Math.sqrt(Math.max(0,.2-x*x))+.03;S_([x*.55,.87,z*.66],[x*.95,.88,z*1.22],[x*1.06+(x>0?.05:-.05),.57+.05*hash(sd+i),z*1.12],.088,.04,[x,.4,z],40+i)}
  for(const s of[-1,1])for(let i=0;i<4;i++){const z=.3-i*.13;S_([s*.4,.66,z*.9],[s*.56,.25,z*1.05],[s*(.47+.03*i),-.28-.1*hash(sd+i),z*1.1+.05],.105,.05,[s,0,.3],60+i+s*5)}
  for(let i=0;i<13;i++){const a=PI+(i-6)*.22,x=Math.sin(a)*.45,z=Math.cos(a)*.45;S_([x,.6,z],[x*1.18,.05,z*1.25],[x*1.02,.1-len-.12*hash(sd+i*3),z*1.2],.12,.055,[x,0,z],80+i)}
  return mergeGeometries(L)},
 pony(c,sd=5){const L=[];cap(L,c,.18,.47);const S_=(a,b,d,w,t,n,i)=>L.push(paint(strand(a,b,d,w,t,n),hs(c,.8+hash(sd+i)*.5)));
  for(let i=0;i<20;i++){const a=i/20*PI*2,x=Math.cos(a)*.44,z=Math.sin(a)*.44;if(z>.3)continue;S_([x,.5,z],[x*.95,.86,z*.9],[0,.84,-.3],.1,.035,[x,.5,z],i)}
  for(let i=0;i<8;i++){const u=i/7,x=lerp(-.37,.37,u),z=Math.sqrt(Math.max(0,.2-x*x))+.03;S_([x*.6-.05,.87,z*.66],[x+.02,.9,z*1.22],[x*1.1+.1,.6-.1*u,z*1.1],.1,.04,[x,.4,z],40+i)}
  for(let i=0;i<8;i++){const o=(i-3.5)*.07;S_([o*.5,.84,-.4],[o*1.8,1.02+.04*hash(i),-.78],[o*2.6,.15-.15*hash(sd+i),-.82-.1*hash(i+2)],.11,.07,[0,.2,-1],60+i)}
  return mergeGeometries(L)},
 curly(c,sd=2){const L=[];cap(L,c,.2,.46);for(let i=0;i<78;i++){const a=i*2.39996,e=lerp(1.5,-.25,i/78),y=.52+Math.sin(e)*.38,h=Math.cos(e)*.47,x=Math.cos(a)*h,z=Math.sin(a)*h-.04;if(z>.2&&y<.66)continue;const g=new T.IcosahedronGeometry(.1+.05*hash(sd+i),2);g.scale(1,.92,1);g.translate(x,y,z);L.push(paint(clean(g),hs(c,.84+hash(sd+i*2)*.4)))}return mergeGeometries(L)},
 sides(c){const L=[];const b=new T.CylinderGeometry(.465,.465,.3,24,1,false,PI*.33,PI*1.34);b.translate(0,.38,-.01);L.push(paint(clean(b),c));for(let i=0;i<16;i++){const a=PI*.36+i/15*PI*1.28,x=Math.sin(a)*.46,z=Math.cos(a)*.46;L.push(paint(strand([x,.54,z],[x*1.12,.36,z*1.12],[x*1.02,.14,z*1.03],.09,.04,[x,0,z]),hs(c,.9+.3*hash(i))))}return mergeGeometries(L)}};

/* ---------- faces: round white eyes, small pupils, thin ink ---------- */
function drawFace(x,f,st){x.clearRect(0,0,S,S);const{eyes='round',look=[0,0],wide=1,brow='n',mouth='smile',tears=0,bags=0,blush=st.blush?1:0}=f;const ink='#1b1420';
 for(const s of[-1,1]){const cx=128+s*43,cy=108,r=25*wide;
  if(blush){x.fillStyle=`rgba(255,80,110,${.34*blush})`;x.beginPath();x.ellipse(cx+s*20,150,19,11,0,0,7);x.fill()}
  x.strokeStyle=ink;x.lineCap='round';x.lineWidth=8;
  if(eyes==='happy'){x.beginPath();x.arc(cx,cy+10,21,1.12*PI,1.88*PI);x.stroke()}
  else if(eyes==='closed'){x.beginPath();x.arc(cx,cy-4,21,.14*PI,.86*PI);x.stroke()}
  else if(eyes==='tight'){x.beginPath();x.moveTo(cx+s*16,cy-13);x.lineTo(cx-s*13,cy);x.lineTo(cx+s*16,cy+13);x.stroke()}
  else{x.fillStyle=ink;x.beginPath();x.ellipse(cx,cy,r+5,r*1.1+5,0,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.ellipse(cx,cy,r,r*1.1,0,0,7);x.fill();x.save();x.beginPath();x.ellipse(cx,cy,r,r*1.1,0,0,7);x.clip();
   const pr=wide>1.15?6.5:10.5;x.fillStyle=ink;x.beginPath();x.arc(cx+look[0]*12-s*2,cy+look[1]*13,pr,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(cx+look[0]*12-s*2+3.5,cy+look[1]*13-4,pr*.32,0,7);x.fill();
   if(eyes==='half'){x.fillStyle=st.skin;x.fillRect(cx-40,cy-45,80,42);x.fillStyle=ink;x.fillRect(cx-40,cy-6,80,6)}x.restore()}
  if(st.lash&&eyes!=='closed'&&eyes!=='happy'&&eyes!=='tight'){x.lineWidth=5;for(const k of[0,1]){x.beginPath();x.moveTo(cx+s*(r-1),cy-16+k*11);x.lineTo(cx+s*(r+12),cy-24+k*12);x.stroke()}}
  if(bags){x.strokeStyle='rgba(70,40,110,.55)';x.lineWidth=6;x.beginPath();x.arc(cx,cy+13,24,.22*PI,.78*PI);x.stroke()}
  if(tears){x.fillStyle='#4db5ff';x.globalAlpha=.92;x.beginPath();x.roundRect(cx-8,cy+22,16,30+tears*70,8);x.fill();x.fillStyle='#d4f0ff';x.fillRect(cx-3,cy+28,4,18+tears*60);x.globalAlpha=1}
  x.strokeStyle=st.brow||'#3a2416';x.lineWidth=10;const by=cy-r*1.1-17,d={n:[0,0],up:[-9,-9],worry:[-13,5],angry:[9,-9],one:s>0?[-15,-17]:[2,0]}[brow];x.beginPath();x.moveTo(cx-s*18,by+d[0]);x.quadraticCurveTo(cx+s*3,by+(d[0]+d[1])/2-5,cx+s*20,by+d[1]);x.stroke()}
 if(st.freckle){x.fillStyle='rgba(170,80,40,.5)';for(const[a,b]of[[84,146],[96,152],[74,153],[172,146],[160,152],[182,153]]){x.beginPath();x.arc(a,b,3.4,0,7);x.fill()}}
 const my=178;x.lineWidth=7;x.strokeStyle=ink;x.lineCap=x.lineJoin='round';
 const hole=(w,h,teeth,tongue)=>{x.fillStyle=ink;x.beginPath();x.ellipse(128,my,w+4,h+4,0,0,7);x.fill();x.save();x.beginPath();x.ellipse(128,my,w,h,0,0,7);x.clip();x.fillStyle='#6d1222';x.fillRect(0,0,S,S);if(tongue){x.fillStyle='#ff6f80';x.beginPath();x.ellipse(128,my+h*.85,w*.7,h*.55,0,0,7);x.fill()}if(teeth){x.fillStyle='#fff';x.fillRect(128-w,my-h,w*2,h*.5)}x.restore()};
 switch(mouth){case'smile':x.beginPath();x.arc(128,my-26,32,.2*PI,.8*PI);x.stroke();break;case'sad':x.beginPath();x.arc(128,my+28,30,1.22*PI,1.78*PI);x.stroke();break;case'flat':x.beginPath();x.moveTo(108,my);x.lineTo(148,my);x.stroke();break;case'side':x.beginPath();x.moveTo(112,my+3);x.quadraticCurveTo(136,my+6,150,my-8);x.stroke();break;
  case'wob':x.beginPath();x.moveTo(100,my+3);for(let i=1;i<=7;i++)x.lineTo(100+i*8,my+(i%2?-5:5));x.stroke();break;case'M':x.beginPath();x.moveTo(110,my);x.quadraticCurveTo(128,my+6,146,my);x.stroke();break;
  case'A':hole(24,17,1,1);break;case'E':hole(27,10,1,0);break;case'O':hole(13,15,0,0);break;case'U':hole(9,10,0,0);break;case'yell':hole(31,30,1,1);break;case'gasp':hole(15,20,0,0);break;
  case'grin':x.fillStyle=ink;x.beginPath();x.moveTo(90,my-15);x.lineTo(166,my-15);x.quadraticCurveTo(163,my+25,128,my+25);x.quadraticCurveTo(93,my+25,90,my-15);x.fill();x.fillStyle='#fff';x.beginPath();x.moveTo(97,my-9);x.lineTo(159,my-9);x.lineTo(156,my+2);x.lineTo(100,my+2);x.fill();x.fillStyle='#ff6f80';x.beginPath();x.ellipse(128,my+15,17,7,0,0,7);x.fill();break;
  case'teeth':x.fillStyle=ink;x.beginPath();x.roundRect(94,my-15,68,29,9);x.fill();x.fillStyle='#fff';x.beginPath();x.roundRect(100,my-10,56,19,5);x.fill();x.fillStyle=ink;for(let i=1;i<4;i++)x.fillRect(99+i*14,my-10,2.5,19);x.fillRect(100,my-1.5,56,2.5);break}}

/* ---------- blocky people with real proportions: wide flat body, small round head ---------- */
const headGeo=(()=>{const r=HR,h=.8,c=.2,p=[new T.Vector2(0,0)];for(let i=0;i<=6;i++){const a=-PI/2+i/6*PI/2;p.push(new T.Vector2(r-c+Math.cos(a)*c,c+Math.sin(a)*c))}for(let i=0;i<=6;i++){const a=i/6*PI/2;p.push(new T.Vector2(r-c+Math.cos(a)*c,h-c+Math.sin(a)*c))}p.push(new T.Vector2(0,h));return new T.LatheGeometry(p,36)})();
const faceGeo=new T.CylinderGeometry(HR+.004,HR+.004,.74,18,1,true,-.95,1.9);
const legGeo=rbox(.53,1.08,.55,.05,2),armGeo=rbox(.49,1.08,.53,.05,2),torGeo=rbox(1.08,1.08,.56,.05,2);
export function person(o){const root=reg(new T.Group()),piv=new T.Group(),inn=new T.Group();root.add(piv);piv.position.y=1.5;piv.add(inn);inn.position.y=-1.5;piv.rotation.order='YXZ';const c={root,piv,inn,o,s:o.s||1};const skin=mat(o.skin,{roughness:.62});
 const grp=(x,y,z,p=inn)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
 const leg=s=>{const g=grp(s*.27,1.08,0);const m=new T.Mesh(legGeo,o.pants);m.position.y=-.54;m.castShadow=m.receiveShadow=true;g.add(m);if(o.shorts)B(g,0,-.79,0,.5,.58,.52,skin,.05);if(o.shoe){B(g,0,-1.0,.05,.57,.2,.68,o.shoe,.07);B(g,0,-1.075,.05,.59,.06,.71,'#f4f4f4',.03)}return g};
 c.ll=leg(1);c.lr=leg(-1);const t=new T.Mesh(torGeo,Array.isArray(o.top)?[o.top[1],o.top[1],o.top[1],o.top[1],o.top[0],o.top[1]]:o.top);t.position.y=1.62;t.castShadow=t.receiveShadow=true;inn.add(t);
 const arm=s=>{const g=grp(s*.79,2.05,0);const m=new T.Mesh(armGeo,o.sleeve);m.position.y=-.43;m.castShadow=m.receiveShadow=true;g.add(m);if(o.short)B(g,0,-.66,0,.455,.66,.495,skin,.05);else if(!o.glove)B(g,0,-.93,0,.45,.12,.49,skin,.05);else B(g,0,-.88,0,.52,.24,.56,o.glove,.08);const h=new T.Object3D();h.position.set(0,-.95,0);g.add(h);g.hand=h;return g};c.al=arm(1);c.ar=arm(-1);
 const hd=c.head=grp(0,2.17,0);mesh(hd,headGeo,skin);
 const fc=canvas(S,S,()=>{}),ft=tex(fc),fm=new T.Mesh(faceGeo,new T.MeshStandardMaterial({map:ft,transparent:true,roughness:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));fm.position.y=.4;hd.add(fm);const fs={skin:o.skin,...o.fs};let key='';c.face=f=>{const k=JSON.stringify(f);if(k===key)return;key=k;drawFace(fc.getContext('2d'),f,fs);ft.needsUpdate=true};
 if(o.noface)fm.visible=false;if(o.hair){const m=new T.Mesh(o.hair,new T.MeshStandardMaterial({vertexColors:true,roughness:.5}));m.castShadow=m.receiveShadow=true;hd.add(m);c.hair=m}
 o.extra&&o.extra(c);return c}
export function pose(c,q={}){const{p=[0,0,0],r=[0,0,0],head=[0,0,0],L=[0,.03],R=[0,.03],l=[0,0],rr=[0,0],sq=1,face}=q,s=c.s;c.root.visible=true;c.root.position.set(...p);c.root.scale.set(s/Math.sqrt(sq),s*sq,s/Math.sqrt(sq));c.piv.rotation.set(...r);c.head.rotation.set(...head);c.al.rotation.set(L[0],0,L[1]);c.ar.rotation.set(R[0],0,-R[1]);c.ll.rotation.set(l[0],0,l[1]);c.lr.rotation.set(rr[0],0,-rr[1]);c.face(face||{});c.root.updateMatrixWorld(true);return c}

/* ---------- walkie-talkies ---------- */
export function makeRadio(col,o={}){const g=reg(new T.Group());B(g,0,0,0,.36,.62,.2,col,.06,3);B(g,0,-.15,.1,.28,.26,.04,shade(col,.55),.03);for(let i=0;i<4;i++)B(g,0,-.07-i*.055,.123,.2,.02,.01,'#15151c',.004,1);B(g,0,.14,.1,.25,.14,.03,'#15151c',.02);g.scr=B(g,0,.14,.117,.21,.1,.01,new T.MeshBasicMaterial({color:'#2a3a34'}),.005,1);
 mesh(g,new T.CylinderGeometry(.032,.04,.5,12),'#1d1d26',-.11,.52,0);mesh(g,new T.SphereGeometry(.05,12,8),'#1d1d26',-.11,.78,0);mesh(g,new T.CylinderGeometry(.045,.045,.09,12),'#1d1d26',.1,.34,0);
 g.btn=B(g,.2,.06,0,.07,.22,.12,o.broken?'#2a2a33':'#ff3b4e',.025);if(o.broken){g.btn.rotation.z=-.7;g.btn.position.set(.3,.0,.06);mesh(g,new T.TorusGeometry(.035,.01,6,12),'#c9ccd6',.215,.06,0).rotation.y=PI/2;mesh(g,new T.TorusGeometry(.035,.01,6,12),'#c9ccd6',.245,.045,.01).rotation.y=PI/2;const a=B(g,0,-.0,.0,.385,.1,.225,'#cfd3dc',.02);a.rotation.z=.35;B(g,0,.27,0,.38,.07,.215,'#cfd3dc',.02).rotation.z=-.22}
 g.led=mesh(g,new T.SphereGeometry(.035,12,8),new T.MeshBasicMaterial({color:'#3a0d10'}),.1,.255,.1);g.led.castShadow=false;
 g.state=s=>{g.led.material.color.set({off:'#3a0d10',red:'#ff2b3d',green:'#4dff88'}[s]);if(s!=='off')g.led.material.color.multiplyScalar(2.2);g.scr.material.color.set({off:'#22302b',red:'#4a2a2a',green:'#9dffc0'}[s])};g.state('off');return g}
export function hold(rad,c,side='R',{up=.16,fw=.1,tilt=0,yaw=0,roll=0,state='off',s=1,press=0}={}){const h=wpos((side==='R'?c.ar:c.al).hand);const ry=c.piv.rotation.y+c.root.rotation.y+yaw;show(rad,h.x+Math.sin(ry)*fw,h.y+up*s,h.z+Math.cos(ry)*fw,ry,tilt,roll,s);rad.state(state);return rad}

/* ---------- chunky particles ---------- */
const PN=420,parts=reg(new T.InstancedMesh(rbox(1,1,1,.12,1),new T.MeshStandardMaterial({roughness:.6}),PN));parts.frustumCulled=false;parts.castShadow=true;
const puffs=reg(new T.InstancedMesh(new T.IcosahedronGeometry(.5,2),new T.MeshStandardMaterial({color:'#ffffff',roughness:1,emissive:'#ffffff',emissiveIntensity:.15}),80));puffs.frustumCulled=false;let pc=0,uc=0;const Z0=new T.Matrix4().makeScale(0,0,0);
export function resetParts(){pc=uc=0;for(let i=0;i<PN;i++){parts.setMatrixAt(i,Z0);parts.setColorAt(i,new T.Color('#fff'))}for(let i=0;i<80;i++)puffs.setMatrixAt(i,Z0)}
export function burst(sd,pos,dt,{n=16,c=['#fff'],sp=4,up=3,g=9,life=.8,size=.25,flat=.3,drag=0,floor=.04,spread=0}={}){if(dt<0||dt>life)return;parts.visible=true;const q=new T.Quaternion(),e=new T.Euler();
 for(let i=0;i<n&&pc<PN;i++){const a=hash(sd+i)*PI*2,r=(.3+hash(sd+i+.2)*.7)*sp,vy=(.3+.9*hash(sd+i+.4))*up,T_=drag?(1-Math.exp(-drag*dt))/drag:dt;const s=size*(.55+hash(sd+i+.6)*.9)*(1-Math.pow(dt/life,4));
  const P=v3(pos.x+Math.cos(a)*r*T_+(hash(sd+i+.8)-.5)*spread,Math.max(pos.y+vy*T_-.5*g*dt*dt,floor),pos.z+Math.sin(a)*r*T_);e.set(dt*9*hash(i)+i,dt*8*hash(i+3),i);q.setFromEuler(e);parts.setMatrixAt(pc,new T.Matrix4().compose(P,q,v3(s,s*.9,s*flat)));parts.setColorAt(pc,new T.Color(c[i%c.length]));pc++}}
export function puff(sd,pos,dt,{n=7,sp=1.6,size=.42,life=.55}={}){if(dt<0||dt>life)return;puffs.visible=true;const k=dt/life;for(let i=0;i<n&&uc<80;i++){const a=(i+hash(sd+i))*PI*2/n,r=sp*(1-Math.pow(1-k,2))*(.6+.5*hash(sd+i+.5)),s=size*(.6+.6*hash(sd+i+.2))*Math.sin(PI*Math.pow(k,.55));puffs.setMatrixAt(uc++,new T.Matrix4().compose(v3(pos.x+Math.cos(a)*r,pos.y+s*.35+k*.15,pos.z+Math.sin(a)*r),new T.Quaternion(),v3(s,s,s)))}}
export function flushParts(){parts.instanceMatrix.needsUpdate=true;if(parts.instanceColor)parts.instanceColor.needsUpdate=true;puffs.instanceMatrix.needsUpdate=true}
