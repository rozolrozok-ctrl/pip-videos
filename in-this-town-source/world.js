import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const scene=new T.Scene();
scene.fog=new T.Fog('#5a4fb0',45,150);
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

/* ---------- static geometry collector ---------- */
let M=new T.Matrix4();const solid=[],glow=[];
const paint=(g,c)=>{const col=new T.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=col.r;a[i*3+1]=col.g;a[i*3+2]=col.b}g.setAttribute('color',new T.BufferAttribute(a,3));return g};
function add(g,c,list=solid){if(g.index)g=g.toNonIndexed();paint(g,c);g.applyMatrix4(M);list.push(g)}
function box(x,y,z,w,h,d,c,o={}){const g=o.flat?new T.BoxGeometry(w,h,d):new RoundedBoxGeometry(w,h,d,o.seg||1,Math.min(o.r??.07,w/2.1,h/2.1,d/2.1));
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(o.rx||0,o.ry||0,o.rz||0));m.setPosition(x,y,z);g.applyMatrix4(m);add(g,c,o.glow?glow:solid)}
const at=(x,y,z,ry,fn)=>{const old=M.clone();M=M.clone().multiply(new T.Matrix4().makeTranslation(x,y,z)).multiply(new T.Matrix4().makeRotationY(ry));fn();M=old};

/* ---------- textures ---------- */
export const canvas=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c};
export const tex=(c)=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
function studs(base,hi,lo){return tex(canvas(128,128,(x,w)=>{x.fillStyle=base;x.fillRect(0,0,w,w);
  x.fillStyle=lo;x.beginPath();x.arc(67,68,37,0,7);x.fill();x.fillStyle=hi;x.beginPath();x.arc(62,61,36,0,7);x.fill();x.fillStyle=base;x.beginPath();x.arc(64,64,33,0,7);x.fill()}))}

/* ---------- lights and sky ---------- */
export const sun=new T.DirectionalLight('#dfe4ff',2.7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;sun.shadow.radius=3;
Object.assign(sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:1,far:90});scene.add(sun,sun.target);
scene.add(new T.HemisphereLight('#9fb0ff','#8f8fae',1.8));
export const fill=new T.DirectionalLight('#ffd9b8',1.0);scene.add(fill,fill.target);
export const lampA=new T.PointLight('#ffb45e',60,16,1.8),lampB=new T.PointLight('#ffb45e',60,16,1.8);lampA.position.set(-4.7,5,7);lampB.position.set(4.7,5,-6);scene.add(lampA,lampB);

const sky=new T.Mesh(new T.SphereGeometry(190,32,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 p;void main(){float h=normalize(p).y;vec3 a=vec3(.86,.45,.62),b=vec3(.36,.29,.72),c=vec3(.10,.12,.42),d=vec3(.04,.05,.22);
  vec3 k=mix(a,b,smoothstep(-.05,.16,h));k=mix(k,c,smoothstep(.12,.45,h));k=mix(k,d,smoothstep(.4,1.,h));gl_FragColor=vec4(k,1.);}`}));
sky.renderOrder=-10;export const skyG=new T.Group();skyG.add(sky);scene.add(skyG);
{const pos=[],col=[];for(let i=0;i<900;i++){const a=hash(i)*PI*2,y=.06+hash(i+.5)*.94,r=Math.sqrt(1-y*y);pos.push(Math.cos(a)*r*180,y*180,Math.sin(a)*r*180);const b=.5+hash(i+.3)*.5;col.push(b,b,b)}
 const mk=(f,s)=>{const g=new T.BufferGeometry();const p=[],c=[];for(let i=0;i<900;i++)if((i%7===0)===f){p.push(...pos.slice(i*3,i*3+3));c.push(...col.slice(i*3,i*3+3))}
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
 const dot=tex(canvas(32,32,(x)=>{const q=x.createRadialGradient(16,16,2,16,16,15);q.addColorStop(0,'#fff');q.addColorStop(.4,'#fff');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,32,32)}));
 skyG.add(new T.Points(g,new T.PointsMaterial({size:s,map:dot,vertexColors:true,transparent:true,depthWrite:false,fog:false})))};mk(false,1.3);mk(true,2.6)}
const halo=tex(canvas(256,256,(x)=>{const q=x.createRadialGradient(128,128,10,128,128,128);q.addColorStop(0,'rgba(255,255,255,.9)');q.addColorStop(.25,'rgba(255,255,255,.35)');q.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=q;x.fillRect(0,0,256,256)}));
const sprite=(map,color,s,op=1,add=true)=>{const m=new T.Sprite(new T.SpriteMaterial({map,color,transparent:true,opacity:op,depthWrite:false,fog:false,blending:add?T.AdditiveBlending:T.NormalBlending}));m.scale.set(s,s,1);return m};
export const MOON=v3(30,72,-150);
{const c=tex(canvas(512,512,(x)=>{x.fillStyle='#fff6d8';x.beginPath();x.arc(256,256,250,0,7);x.fill();x.fillStyle='#f1dfae';for(const[a,b,r]of[[170,170,52],[330,140,34],[300,310,70],[150,340,38],[400,250,26],[230,430,28],[90,240,22]]){x.beginPath();x.arc(a,b,r,0,7);x.fill()}}));
 const h=sprite(halo,'#ffe9b0',105,.6);h.position.copy(MOON);const m=sprite(c,'#ffffff',36,1,false);m.position.copy(MOON);skyG.add(h,m)}
{const g=[];const cl=(x,y,z,s)=>{for(const[a,b,w,h]of[[0,0,9,2.4],[-3,1.6,4,2.2],[1.5,2,4.6,2.8],[4.5,.7,3.4,1.8]]){const q=new RoundedBoxGeometry(w*s,h*s,3*s,1,.3);q.translate(x+a*s,y+b*s,z);g.push(q)}};
 cl(-45,38,-110,1.5);cl(40,30,-120,1.2);cl(-15,58,-130,1.3);cl(70,50,-60,1.6);cl(-80,45,-30,1.7);cl(0,45,120,1.6);cl(-95,30,-80,1.5);cl(95,32,20,1.5);
 skyG.add(new T.Mesh(mergeGeometries(g),new T.MeshBasicMaterial({color:'#8f83d8',fog:false,transparent:true,opacity:.75})))}

/* ---------- ground ---------- */
{const t=studs('#4fae55','#5cbf62','#419a48');t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(300,300);
 const g=new T.Mesh(new T.PlaneGeometry(300,300),new T.MeshStandardMaterial({map:t,roughness:.75}));g.rotation.x=-PI/2;g.receiveShadow=true;scene.add(g)}
box(0,.03,-20,8,.1,130,'#3f4358',{flat:1});
for(const s of[-1,1]){for(let i=0;i<32;i++)box(s*4.75,.1,42-i*4,1.5,.24,3.94,i%2?'#a9adc2':'#b6bacd',{r:.04})}
for(let i=0;i<30;i++)box(0,.09,42-i*4,.28,.02,2,'#f5e6a8',{flat:1});

/* ---------- houses ---------- */
const WARM='#ffcf70';
function windowAt(x,y,z,w=1.6,h=1.7,lit=true){box(x,y,z,w+.34,h+.34,.16,'#ffffff');box(x,y,z+.07,w,h,.1,lit?WARM:'#3a4a86',{glow:lit,flat:1});box(x,y,z+.13,.1,h,.06,'#fff',{flat:1});box(x,y,z+.13,w,.1,.06,'#fff',{flat:1});box(x,y-h/2-.25,z+.12,w+.5,.16,.35,'#fff')}
function door(x,z,c){box(x,1.65,z,1.95,3.3,.2,'#ffffff');box(x,1.6,z+.08,1.55,3,.16,c);box(x+.52,1.5,z+.2,.16,.16,.14,'#ffd34d');box(x,2.35,z+.15,.8,.7,.06,WARM,{glow:1,flat:1});box(x,.12,z+.75,2.6,.24,1.4,'#c9c3b8')}
function gable(w,rise,d,c){const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,rise);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);return g}
function house(c,roof,dr,i){const w=9,h=5.6,d=8,rise=3.1;box(0,h/2,0,w,h,d,c,{r:.05});box(0,.25,0,w+.2,.5,d+.2,'#8d8ba3');
 for(const s of[-1,1])box(s*w/2,h/2,d/2,.3,h,.3,'#fff');
 const g=gable(w,rise,d,c);g.translate(0,h,0);add(g,c);const a=Math.atan2(rise,w/2),L=Math.hypot(rise,w/2)+.9;
 for(const s of[-1,1]){box(s*(w/4+.22),h+rise/2-.06,0,L,.34,d+1.2,roof,{rz:-s*a});for(let k=0;k<4;k++){const q=(k+.5)/4;box(s*q*(w/2+.5),h+rise-(q*(w/2+.5))*Math.tan(a)+.2,0,.16,.14,d+1.24,new T.Color(roof).multiplyScalar(.78).getStyle(),{rz:-s*a})}}
 box(2.4,h+rise-.2,-1.5,1,2.2,1,'#a85a48');box(2.4,h+rise+.95,-1.5,1.25,.25,1.25,'#8a4638');
 door(0,d/2,dr);windowAt(-2.9,2.5,d/2+.02,1.6,1.7,i%3!==1);windowAt(2.9,2.5,d/2+.02,1.6,1.7,true);windowAt(0,h+.75,d/2+.02,1.1,1.1,i%2===0);
 box(-3,.35,d/2+.8,2.6,.7,.9,'#2f8a4a',{r:.2});box(3,.35,d/2+.8,2.6,.7,.9,'#2f8a4a',{r:.2});
 for(let k=0;k<6;k++)box((k<3?-3.8+k*.8:2.2+(k-3)*.8),.78,d/2+.95,.24,.24,.24,['#ff6f91','#ffd34d','#ffffff'][k%3],{r:.06})}
const pal=[['#ffd166','#d9483b','#2f7fd6'],['#8ed1fc','#4b57c4','#e0584a'],['#f7a6b8','#8c4a8f','#3aa889'],['#a8e0a0','#3a6ea5','#d98a2b'],['#ffb27a','#7a4ab0','#3f9bd1'],['#d5c6ff','#c4485f','#2f8f6a']];
const Z=[26,13,0,-13,-26,-39];
Z.forEach((z,i)=>{at(-15,0,z,PI/2,()=>{const p=pal[[3,1,0,2,4,5][i]];house(p[0],p[1],p[2],i*2)});if(i!==2)at(15,0,z,-PI/2,()=>{const p=pal[[4,5,0,1,2,3][i]];house(p[0],p[1],p[2],i+1)})});
/* mayor's house (right, z=0): wide, columns, tiled roof that can break */
export const MY={x:15.5,w:11,d:9,h:6.4,rise:3.3};
at(MY.x,0,0,-PI/2,()=>{const{w,d,h,rise}=MY;box(0,h/2,0,w,h,d,'#fff3e0',{r:.05});box(0,.3,0,w+.3,.6,d+.3,'#9a97ae');
 for(const x of[-3.7,-1.6,1.6,3.7]){box(x,2.6,d/2+1.3,.5,4.6,.5,'#ffffff',{r:.12});box(x,.3,d/2+1.3,.8,.5,.8,'#e6dfd2')}
 box(0,5.1,d/2+.9,8.8,.5,2,'#ffffff');box(0,.12,d/2+1,9,.24,2.4,'#cfc8ba');door(0,d/2,'#8a2f3c');windowAt(-3.2,2.6,d/2+.02,1.6,2);windowAt(3.2,2.6,d/2+.02,1.6,2);
 // dark attic so the hole reads as a hole
 const s=new T.Shape();s.moveTo(-d/2+.3,0);s.lineTo(d/2-.3,0);s.lineTo(0,rise-.35);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:w-.5,bevelEnabled:false});g.translate(0,h,-(w-.5)/2);g.rotateY(PI/2);add(g,'#241a33');
 for(const q of[-1,1]){const s2=new T.Shape();s2.moveTo(-d/2,0);s2.lineTo(d/2,0);s2.lineTo(0,rise);s2.closePath();const e=new T.ExtrudeGeometry(s2,{depth:.25,bevelEnabled:false});e.translate(0,h,-.125);e.rotateY(PI/2);e.translate(q*(w/2-.12),0,0);add(e,'#fff3e0')}
 box(5.6,4.6,d/2+1.4,.14,9,.14,'#dfe3f0');});
export const mayorG=new T.Group();mayorG.position.set(MY.x,0,0);mayorG.rotation.y=-PI/2;scene.add(mayorG);
{const c=tex(canvas(1024,256,(x)=>{x.fillStyle='#7a2433';x.fillRect(0,0,1024,256);x.strokeStyle='#ffd34d';x.lineWidth=18;x.strokeRect(14,14,996,228);x.fillStyle='#ffe9a8';x.font='900 170px Montserrat';x.textAlign='center';x.textBaseline='middle';x.fillText('MAYOR',512,138)}));
 const s=new T.Mesh(new T.BoxGeometry(5.2,1.3,.2),[0,0,0,0,1,0].map(k=>new T.MeshStandardMaterial(k?{map:c,emissive:'#ffffff',emissiveMap:c,emissiveIntensity:.35}:{color:'#7a2433'})));s.position.set(0,5.95,MY.d/2+1.98);mayorG.add(s)}
export const tiles=[];{const{w,d,h,rise}=MY,a=Math.atan2(rise,d/2),L=Math.hypot(rise,d/2)+.7,nx=12,ny=6,tw=(w+1)/nx,th=L/ny;const geo=new RoundedBoxGeometry(tw*.97,.28,th*1.02,1,.05);
 for(const s of[1,-1])for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:(i+j)%2?'#3f6fb5':'#4a7cc4',roughness:.55}));const q=(j+.5)*th;
  m.position.set(-(w+1)/2+(i+.5)*tw,h+rise+.08-q*Math.sin(a),s*q*Math.cos(a));m.rotation.x=s*a;m.castShadow=m.receiveShadow=true;m.userData={p:m.position.clone(),rx:m.rotation.x,s,i,j};mayorG.add(m);tiles.push(m)}}
export const HOLE=v3(1.2,MY.h+MY.rise*.5+.1,MY.d/4+.1);

/* ---------- street furniture ---------- */
function tree(x,z,s=1){box(x,1.4*s,z,.7*s,2.8*s,.7*s,'#8a5a3c');box(x,3.9*s,z,3.2*s,2.2*s,3.2*s,'#3aa257',{r:.25});box(x+.3*s,5.5*s,z-.1,2.2*s,1.6*s,2.2*s,'#49b866',{r:.25});box(x-1.2*s,3.4*s,z+1*s,1.4*s,1.3*s,1.4*s,'#31914c',{r:.2})}
[[-8.5,20],[-8.6,6.7],[-8.6,-6.6],[-8.5,-19.5],[-8.5,-32.5],[8.6,19.5],[8.4,7.4],[8.4,-7.6],[8.5,-20],[8.5,-33]].forEach(([x,z],i)=>tree(x,z,.9+hash(i)*.3));
const lamps=[];for(const z of[20,7,-6,-19,-32])for(const s of[-1,1]){const x=s*4.3;box(x,2.6,z,.2,5.2,.2,'#2e3350');box(x,.35,z,.45,.5,.45,'#2e3350');box(x,5.35,z,.75,.16,.75,'#2e3350');box(x,4.95,z,.55,.65,.55,'#ffe2a0',{glow:1});lamps.push([x,4.95,z])}
for(const[x,y,z]of lamps){const h=sprite(halo,'#ffb45e',4.2,.55);h.material.fog=true;h.position.set(x,y,z);scene.add(h)}
for(const[sx,z0]of[[-1,13],[1,13],[1,-13],[-1,-26],[1,-26]])for(let i=0;i<7;i++){const z=z0-3.9+i*1.3;box(sx*6,.55,z,.16,1.1,.3,'#ffffff');if(i<6){box(sx*6,.75,z+.65,.1,.16,1.3,'#eef');box(sx*6,.38,z+.65,.1,.16,1.3,'#eef')}}
/* clock tower */
export const TW={z:-50,y:17,f:-46.4};
box(0,11,TW.z,7,22,7,'#c9a27e',{r:.1});for(let i=0;i<9;i++)for(const s of[-1,1])box(s*3.3,1.3+i*2.4,TW.z+3.3,1,1.1,.7,'#ece0cf');
box(0,13,TW.z,7.6,.5,7.6,'#ece0cf');box(0,21.6,TW.z,8.2,.9,8.2,'#ece0cf');for(const a of[-1,1])for(const b of[-1,1])box(a*3,24,TW.z+b*3,.8,4.4,.8,'#ece0cf');box(0,26.4,TW.z,8,.6,8,'#ece0cf');
{const g=new T.ConeGeometry(6,6,4);g.rotateY(PI/4);g.translate(0,29.6,TW.z);add(g,'#5b4bc0')}box(0,33.2,TW.z,.25,2,.25,'#ffd34d');
box(0,2.2,TW.z+3.5,2.6,4.4,.3,'#6b4630');
for(const[x,z]of[[-13,-55],[13,-56],[-24,-60],[24,-62],[-36,-52],[36,-50]])tree(x,z,1.9);
const clockC=canvas(512,512,()=>{}),clockT=tex(clockC);
{const ring=new T.Mesh(new T.CylinderGeometry(3.05,3.05,.4,40),new T.MeshStandardMaterial({color:'#4a3a8c',roughness:.4}));ring.rotation.x=PI/2;ring.position.set(0,TW.y,TW.f);scene.add(ring);
 const f=new T.Mesh(new T.CircleGeometry(2.75,48),new T.MeshBasicMaterial({map:clockT,fog:false}));f.position.set(0,TW.y,TW.f+.22);scene.add(f);const h=sprite(halo,'#ffe2a0',13,.4);h.position.set(0,TW.y,TW.f+.6);scene.add(h)}
let ck='';export function clock(min){ // minutes after 9:00
 const k=min.toFixed(3);if(k===ck)return;ck=k;const x=clockC.getContext('2d');x.fillStyle='#fff4d2';x.fillRect(0,0,512,512);x.save();x.translate(256,256);
 x.textAlign='center';x.textBaseline='middle';x.fillStyle='#2b2350';x.font='900 62px Montserrat';for(let i=1;i<=12;i++){const a=i*PI/6;x.fillText(i,Math.sin(a)*188,-Math.cos(a)*188)}
 for(let i=0;i<60;i++){const a=i*PI/30;x.save();x.rotate(a);x.fillRect(-(i%5?2:5),-250,i%5?4:10,i%5?12:22);x.restore()}
 const hand=(a,l,w,c)=>{x.save();x.rotate(a);x.fillStyle=c;x.beginPath();x.roundRect(-w/2,-l,w,l+26,w/2);x.fill();x.restore()};
 hand((9+min/60)*PI/6,112,26,'#2b2350');hand(min*PI/30,168,16,'#e5383b');x.fillStyle='#2b2350';x.beginPath();x.arc(0,0,18,0,7);x.fill();x.restore();clockT.needsUpdate=true}
export const bell=new T.Group();{const m=new T.MeshStandardMaterial({color:'#ffcb3d',roughness:.3,metalness:.3});const a=new T.Mesh(new T.CylinderGeometry(.7,1.5,2,16),m);a.position.y=-1.2;const b=new T.Mesh(new T.CylinderGeometry(1.65,1.65,.3,16),m);b.position.y=-2.2;bell.add(a,b);bell.position.set(0,26,TW.z+1);scene.add(bell)}

/* ---------- finish static ---------- */
{const m=new T.Mesh(mergeGeometries(solid),new T.MeshStandardMaterial({vertexColors:true,roughness:.6}));m.castShadow=m.receiveShadow=true;scene.add(m);
 scene.add(new T.Mesh(mergeGeometries(glow),new T.MeshBasicMaterial({vertexColors:true})))}

/* ---------- dynamic helpers ---------- */
export const dyn=[];
const reg=o=>{o.visible=false;scene.add(o);dyn.push(o);return o};
const mat=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.5,...o});
const B=(p,x,y,z,w,h,d,c,r=.07,seg=2)=>{const m=new T.Mesh(new RoundedBoxGeometry(w,h,d,seg,Math.min(r,w/2.1,h/2.1,d/2.1)),c.isMaterial?c:mat(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m};

/* ---------- faces ---------- */
function drawFace(x,f,st){x.clearRect(0,0,256,256);const{look=[0,0],open=1,wide=1,brow='n',mouth='smile'}=f;
 const ink='#22192e';
 for(const s of[-1,1]){const cx=128+s*52,cy=104,w=27*wide,h=35*wide*open;
  if(open<.15){x.strokeStyle=ink;x.lineWidth=10;x.lineCap='round';x.beginPath();x.arc(cx,cy-6,22,.15*PI,.85*PI);x.stroke()}
  else{x.fillStyle=ink;x.beginPath();x.ellipse(cx,cy,w+5,h+5,0,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.ellipse(cx,cy,w,h,0,0,7);x.fill();
   x.save();x.beginPath();x.ellipse(cx,cy,w,h,0,0,7);x.clip();const pr=wide>1.15?13:18,px=cx+look[0]*12-s*3,py=cy+look[1]*16;x.fillStyle=st.iris||'#3b2413';x.beginPath();x.arc(px,py,pr+3,0,7);x.fill();x.fillStyle='#120b18';x.beginPath();x.arc(px,py,pr-3,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(px+6,py-7,6,0,7);x.fill();x.restore()}
  if(st.lash){x.strokeStyle=ink;x.lineWidth=7;x.lineCap='round';for(const k of[0,1]){x.beginPath();x.moveTo(cx+s*(w-2),cy-h*.55+k*13);x.lineTo(cx+s*(w+15),cy-h*.55-9+k*13);x.stroke()}}
  x.strokeStyle=st.brow||'#4a2a18';x.lineWidth=13;x.lineCap='round';const by=cy-h-20;const d={n:[0,0],up:[-12,-12],worry:[-16,4],angry:[10,-10]}[brow];
  x.beginPath();x.moveTo(cx-s*24,by+d[0]);x.lineTo(cx+s*24,by+d[1]);x.stroke();
  if(st.blush){x.fillStyle='rgba(255,90,110,.35)';x.beginPath();x.ellipse(cx+s*20,160,18,11,0,0,7);x.fill()}}
 const my=186;x.lineWidth=11;x.strokeStyle=ink;x.lineCap='round';x.lineJoin='round';
 const hole=(w,h,tongue=true,teeth=false)=>{x.fillStyle=ink;x.beginPath();x.ellipse(128,my,w+5,h+5,0,0,7);x.fill();x.save();x.beginPath();x.ellipse(128,my,w,h,0,0,7);x.clip();x.fillStyle='#6b1524';x.fillRect(0,0,256,256);if(tongue){x.fillStyle='#ff6b7d';x.beginPath();x.ellipse(128,my+h*.8,w*.7,h*.55,0,0,7);x.fill()}if(teeth){x.fillStyle='#fff';x.fillRect(128-w,my-h,w*2,h*.55)}x.restore()};
 switch(mouth){
  case'smile':x.beginPath();x.arc(128,my-34,44,.2*PI,.8*PI);x.stroke();break;
  case'sad':x.beginPath();x.arc(128,my+38,42,1.22*PI,1.78*PI);x.stroke();break;
  case'flat':x.beginPath();x.moveTo(98,my);x.lineTo(158,my);x.stroke();break;
  case'wob':x.beginPath();x.moveTo(88,my+4);for(let i=0;i<=8;i++)x.lineTo(88+i*10,my+(i%2?-7:7));x.stroke();break;
  case'M':x.beginPath();x.moveTo(102,my-2);x.quadraticCurveTo(128,my+8,154,my-2);x.stroke();break;
  case'A':hole(33,24,true,true);break;case'E':hole(37,14,false,true);break;case'O':hole(18,21,false);break;case'U':hole(13,13,false);break;
  case'yell':hole(42,40,true,true);break;case'gasp':hole(21,27,false);break;
  case'grin':x.fillStyle=ink;x.beginPath();x.moveTo(78,my-20);x.lineTo(178,my-20);x.quadraticCurveTo(172,my+32,128,my+32);x.quadraticCurveTo(84,my+32,78,my-20);x.fill();x.fillStyle='#fff';x.beginPath();x.moveTo(88,my-12);x.lineTo(168,my-12);x.lineTo(164,my+4);x.lineTo(92,my+4);x.fill();x.fillStyle='#ff6b7d';x.beginPath();x.ellipse(128,my+18,22,9,0,0,7);x.fill();break;
  case'teeth':x.fillStyle=ink;x.beginPath();x.roundRect(82,my-20,92,38,12);x.fill();x.fillStyle='#fff';x.beginPath();x.roundRect(90,my-13,76,24,6);x.fill();x.fillStyle=ink;for(let i=1;i<4;i++)x.fillRect(88+i*19,my-13,3,24);x.fillRect(90,my-2,76,3);break}}

/* ---------- blocky people ---------- */
const H={hw:1.08,hh:.96,hd:.98};
export function person(o){const root=reg(new T.Group()),piv=new T.Group(),inn=new T.Group();root.add(piv);piv.position.y=1.4;piv.add(inn);inn.position.y=-1.4;piv.rotation.order='YXZ';
 const skin=mat(o.skin),c={root,piv,inn,o,s:o.s||1};
 const limb=(x,y,top,bottom,bh,w=.48)=>{const g=new T.Group();g.position.set(x,y,0);B(g,0,-.5+bh/2,0,w,1-bh,w+.02,top,.06);B(g,0,-1+bh/2,0,w*(bottom.shoe?1.05:.98),bh,w*(bottom.shoe?1.22:.98),bottom.c,.06).position.z=bottom.shoe?.05:0;inn.add(g);return g};
 c.ll=limb(.255,1,o.pants,{c:o.shoe||'#ffffff',shoe:1},.24);c.lr=limb(-.255,1,o.pants,{c:o.shoe||'#ffffff',shoe:1},.24);
 c.torso=B(inn,0,1.5,0,1.02,1,.54,o.shirt,.07);if(o.skirt)B(inn,0,1.02,0,1.16,.36,.72,o.skirt,.08);
 c.al=limb(.76,1.95,o.sleeve||o.shirt,{c:skin},o.short?.62:.24,.46);c.ar=limb(-.76,1.95,o.sleeve||o.shirt,{c:skin},o.short?.62:.24,.46);
 c.belt=new T.Group();c.belt.position.set(0,1.12,0);inn.add(c.belt);B(c.belt,0,0,0,1.1,.2,.62,'#ff8a1f',.05);B(c.belt,0,0,.33,.26,.26,.1,'#ffe08a',.04);c.hook=new T.Object3D();c.hook.position.set(0,0,.36);c.belt.add(c.hook);
 const hd=c.head=new T.Group();hd.position.set(0,2.02,0);inn.add(hd);B(hd,0,H.hh/2,0,H.hw,H.hh,H.hd,skin,.2,4);
 const fc=canvas(256,256,()=>{}),ft=tex(fc);const fp=new T.Mesh(new T.PlaneGeometry(.94,.9),new T.MeshStandardMaterial({map:ft,transparent:true,roughness:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));fp.position.set(0,H.hh/2-.01,H.hd/2+.004);hd.add(fp);
 let key='';c.face=f=>{const k=JSON.stringify(f);if(k===key)return;key=k;drawFace(fc.getContext('2d'),f,o.fs||{});ft.needsUpdate=true};
 if(o.logo){const t=tex(canvas(256,256,o.logo));const p=new T.Mesh(new T.PlaneGeometry(.96,.94),new T.MeshStandardMaterial({map:t,transparent:true,roughness:.6,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));p.position.set(0,1.5,.274);inn.add(p)}
 o.extra&&o.extra(c,(p,...a)=>B(p,...a));return c}
export function pose(c,q={}){const{p=[0,0,0],r=[0,0,0],head=[0,0,0],L=[0,.06],R=[0,.06],l=[0,0],rr=[0,0],sq=1,face,belt=true}=q;c.root.visible=true;c.root.position.set(...p);const s=c.s;c.root.scale.set(s/Math.sqrt(sq),s*sq,s/Math.sqrt(sq));c.piv.rotation.set(r[0],r[1],r[2]);
 c.head.rotation.set(...head);c.al.rotation.set(L[0],0,L[1]);c.ar.rotation.set(R[0],0,-R[1]);c.ll.rotation.set(l[0],0,l[1]);c.lr.rotation.set(rr[0],0,-rr[1]);c.belt.visible=belt;c.face(face||{});c.root.updateMatrixWorld(true);return c}
export const wpos=(o)=>o.getWorldPosition(v3());

const hairBrown='#6b3f22';
export const N=person({s:.9,skin:'#f3bd92',shirt:'#f2672a',pants:'#2f4fa8',shoe:'#ffffff',logo:(x)=>{x.strokeStyle='#fff3e0';x.lineWidth=8;x.lineCap='round';x.beginPath();x.moveTo(100,0);x.lineTo(100,70);x.moveTo(156,0);x.lineTo(156,70);x.stroke();x.strokeStyle='#b9430f';x.lineWidth=7;x.beginPath();x.moveTo(60,240);x.lineTo(85,165);x.lineTo(171,165);x.lineTo(196,240);x.stroke()},
 extra:(c,b)=>{const h=c.head,k=hairBrown,k2='#7d4b2a';b(h,0,.98,-.04,1.18,.3,1.12,k,.1);b(h,0,.6,-.46,1.18,.85,.28,k,.1);b(h,.53,.74,-.14,.18,.5,.75,k,.07);b(h,-.53,.74,-.14,.18,.5,.75,k,.07);b(h,-.3,.9,.5,.5,.3,.2,k2,.08).rotation.z=.25;b(h,.24,.95,.5,.55,.26,.2,k,.08).rotation.z=-.2;b(h,.15,1.2,.1,.36,.3,.5,k2,.08).rotation.z=-.35;b(h,-.25,1.19,-.15,.4,.28,.5,k,.08).rotation.z=.3;b(c.inn,0,1.96,-.22,.9,.3,.35,'#d9551c',.1)}});
export const SIS=person({s:.76,skin:'#f3bd92',shirt:'#ffd23f',pants:'#fff3e0',shoe:'#ff5d8f',skirt:'#ff5d8f',short:true,fs:{lash:1,blush:1},logo:(x)=>{x.fillStyle='#ff8a1f';x.beginPath();for(let i=0;i<10;i++){const a=-PI/2+i*PI/5,r=i%2?28:64;x.lineTo(128+Math.cos(a)*r,122+Math.sin(a)*r)}x.fill()},
 extra:(c,b)=>{const h=c.head,k=hairBrown;b(h,0,.98,-.04,1.18,.28,1.12,k,.1);b(h,0,.66,-.48,1.18,.75,.26,k,.1);b(h,0,.88,.5,1.06,.2,.16,k,.07);b(h,.53,.78,-.1,.16,.42,.8,k,.07);b(h,-.53,.78,-.1,.16,.42,.8,k,.07);
  c.pig=[];for(const s of[-1,1]){b(h,s*.66,.72,-.25,.22,.26,.26,'#ff5d8f',.07);const g=new T.Group();g.position.set(s*.72,.72,-.25);h.add(g);b(g,s*.1,-.34,0,.34,.66,.36,k,.12);b(g,s*.1,-.72,0,.24,.24,.26,k,.09);c.pig.push(g)}}});
function bagGeo(g){B(g,0,0,0,.95,1.05,.5,'#19c2b0',.16,3);B(g,0,-.2,.28,.7,.5,.2,'#12a594',.1);B(g,0,.28,.27,.74,.12,.06,'#ffe08a',.03);B(g,0,.6,0,.34,.16,.12,'#0e8c7e',.05);B(g,.0,-.18,.4,.2,.2,.05,'#ffd23f',.03)}
export const bagOn=new T.Group();bagGeo(bagOn);bagOn.position.set(0,1.5,-.54);bagOn.rotation.y=PI;SIS.inn.add(bagOn);for(const s of[-1,1])B(bagOn,s*.32,.02,-.57-.27,.14,.95,.06,'#0e8c7e',.03);
export const bag=reg(new T.Group());bagGeo(bag);bag.scale.setScalar(.8);
export const MAYOR=person({s:1,skin:'#f0b08a',shirt:'#3b3f63',pants:'#2c2f4a',shoe:'#1c1d30',fs:{brow:'#e8e8f0'},logo:(x)=>{x.fillStyle='#fff';x.beginPath();x.moveTo(90,0);x.lineTo(166,0);x.lineTo(128,130);x.fill();x.fillStyle='#e5383b';x.fillRect(118,10,20,90);x.fillStyle='#ffd23f';x.beginPath();x.moveTo(0,10);x.lineTo(0,70);x.lineTo(256,250);x.lineTo(256,190);x.fill()},
 extra:(c,b)=>{const h=c.head;b(h,0,.33,.53,.62,.17,.14,'#f2f2f8',.06);b(h,.36,.28,.5,.2,.14,.12,'#f2f2f8',.05);b(h,-.36,.28,.5,.2,.14,.12,'#f2f2f8',.05);b(h,.55,.5,-.1,.14,.5,.6,'#e8e8f0',.06);b(h,-.55,.5,-.1,.14,.5,.6,'#e8e8f0',.06);c.hat=new T.Group();h.add(c.hat);c.hat.position.y=.95;b(c.hat,0,.06,0,1.6,.14,1.5,'#23243a',.05);b(c.hat,0,.55,0,1.02,.9,1,'#23243a',.07);b(c.hat,0,.25,0,1.06,.2,1.04,'#e5383b',.04)}});
export const COFFEE=person({skin:'#8d5a3b',shirt:'#3aa889',pants:'#55483f',shoe:'#3a2c24',fs:{brow:'#1f130c'},extra:(c,b)=>{const h=c.head;b(h,0,.95,-.02,1.17,.42,1.1,'#e5383b',.14);b(h,0,.76,.02,1.2,.16,1.12,'#b82a2d',.05);b(h,0,1.24,0,.3,.26,.3,'#fff',.1);b(h,0,.12,.3,1.12,.26,.5,'#2b1a10',.1);c.mug=new T.Group();c.mug.position.set(0,-1.04,.16);c.mug.rotation.x=PI/2;c.al.add(c.mug);b(c.mug,0,.1,.0,.42,.46,.42,'#ffffff',.07);b(c.mug,.28,.1,0,.14,.26,.12,'#ffffff',.04);c.mugTop=new T.Object3D();c.mugTop.position.set(0,.36,0);c.mug.add(c.mugTop)}});
export const TRAMP=person({skin:'#ffd0a8',shirt:'#3f7bff',pants:'#3f7bff',shoe:'#fff',short:false,fs:{brow:'#c98a2a'},logo:(x)=>{x.fillStyle='#fff';x.fillRect(0,110,256,22);x.fillRect(0,146,256,22)},extra:(c,b)=>{const h=c.head;b(h,0,1.02,-.06,1.16,.3,1.06,'#f0b43c',.12);b(h,0,.84,0,1.14,.15,1.05,'#ff5d5d',.04);b(h,0,.6,-.48,1.1,.7,.2,'#f0b43c',.08)}});
export const GRAN=person({s:.88,skin:'#f0c3a2',shirt:'#9b6bd3',pants:'#7a8cc0',shoe:'#6b4630',skirt:'#7d4fb5',fs:{brow:'#cfcfdc'},extra:(c,b)=>{const h=c.head;b(h,0,1,-.05,1.16,.3,1.1,'#dcdce8',.14);b(h,0,.62,-.48,1.14,.75,.22,'#dcdce8',.1);b(h,0,1.3,-.2,.55,.45,.5,'#dcdce8',.16)}});
const gen=(s,sh,pa,ha,sk)=>person({s,skin:sk,shirt:sh,pants:pa,fs:{brow:ha},extra:(c,b)=>{const h=c.head;b(h,0,1,-.05,1.16,.32,1.1,ha,.12);b(h,0,.66,-.48,1.14,.7,.22,ha,.1)}});
export const EX=[gen(.95,'#e5383b','#333a63','#1d1410','#6e442c'),gen(.9,'#ffd23f','#3a7a5a','#d9772b','#ffd9bd'),gen(1,'#2fb7d6','#4a3a6a','#2a1a12','#c98d62')];

/* ---------- props ---------- */
export const dog=reg(new T.Group());{const c='#d99a55';B(dog,0,.72,0,.55,.52,1.05,c,.12);B(dog,0,1.12,.6,.6,.56,.56,c,.12);B(dog,0,1.02,.95,.3,.24,.26,'#f3d3a8',.07);B(dog,0,1.1,1.09,.14,.11,.06,'#22192e',.03);for(const s of[-1,1]){B(dog,s*.3,1.3,.5,.14,.42,.26,'#9c6430',.05);B(dog,s*.16,1.24,.885,.1,.13,.02,'#22192e',.009);for(const z of[-.36,.36])B(dog,s*.17,.24,z,.17,.48,.18,c,.05)}B(dog,0,1,-.58,.13,.45,.13,'#9c6430',.05).rotation.x=-.5}
export const car=reg(new T.Group());{const c='#e5383b';B(car,0,.85,0,2.2,.8,4.6,c,.18,3);B(car,0,1.55,-.2,1.9,.85,2.4,c,.2,3);B(car,0,1.58,-.2,1.94,.55,1.9,'#8fb6ff',.08);B(car,0,1.58,-.2,1.6,.55,2.46,'#8fb6ff',.08);for(const s of[-1,1]){const g=new T.MeshBasicMaterial({color:'#fff2b8'});const m=B(car,s*.75,.95,2.3,.42,.28,.08,g,.05);m.castShadow=false;B(car,s*.75,.95,-2.3,.42,.22,.08,'#ff8a8a',.05);for(const z of[-1.45,1.45]){const w=new T.Mesh(new T.CylinderGeometry(.48,.48,.4,16),mat('#23243a'));w.rotation.z=PI/2;w.position.set(s*1,.48,z);w.castShadow=true;car.add(w);const u=new T.Mesh(new T.CylinderGeometry(.22,.22,.42,12),mat('#dfe3f0'));u.rotation.z=PI/2;u.position.copy(w.position);car.add(u)}}B(car,0,.55,2.3,2.1,.22,.2,'#dfe3f0',.06)}
export const bin=reg(new T.Group());B(bin,0,.65,0,.95,1.25,.95,'#3f9b57',.1);B(bin,0,1.34,0,1.1,.18,1.1,'#2f7a43',.06);
export const ball=reg(new T.Group());{const m=new T.Mesh(new T.IcosahedronGeometry(.38,3),mat('#ffffff'));m.castShadow=true;ball.add(m);for(let i=0;i<6;i++){const q=new T.Mesh(new T.CircleGeometry(.15,5),mat('#23243a'));const d=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]][i];q.position.set(...d.map(a=>a*.381));q.lookAt(...d.map(a=>a*2));ball.add(q)}}
export const bench=reg(new T.Group());B(bench,0,.6,0,2.4,.14,.7,'#b9763e',.05);B(bench,0,1.1,-.34,2.4,.6,.12,'#b9763e',.05);for(const s of[-1,1])B(bench,s*.95,.3,0,.16,.6,.6,'#2e3350',.04);
export const tramp=reg(new T.Group());{const r=new T.Mesh(new T.TorusGeometry(1.9,.14,10,32),mat('#ff5d8f'));r.rotation.x=PI/2;r.position.y=.95;r.castShadow=true;tramp.add(r);tramp.mat=new T.Mesh(new T.CylinderGeometry(1.8,1.8,.06,32),mat('#23243a'));tramp.mat.position.y=.93;tramp.add(tramp.mat);for(let i=0;i<6;i++){const a=i*PI/3;B(tramp,Math.cos(a)*1.85,.47,Math.sin(a)*1.85,.14,.95,.14,'#dfe3f0',.05)}}
export const blob=reg(new T.Mesh(new T.IcosahedronGeometry(.2,4),mat('#5a3018',{roughness:.15})));blob.castShadow=true;
export const splat=new T.Group();COFFEE.head.add(splat);{for(const[x,y,s]of[[0,.5,.3],[-.25,.62,.18],[.28,.55,.2],[.1,.72,.16],[-.16,.32,.17],[.2,.3,.12]]){const m=new T.Mesh(new T.SphereGeometry(s,12,8),mat('#5a3018',{roughness:.2}));m.scale.z=.18;m.position.set(x,y,.5);splat.add(m)}}
const pegG=[];export function peg(i,x,z){if(!pegG[i]){const g=reg(new T.Group());B(g,0,.2,0,.22,.5,.22,'#6b4630',.05);const r=new T.Mesh(new T.TorusGeometry(.15,.045,8,16),mat('#dfe3f0'));r.position.y=.45;g.add(r);pegG[i]=g}pegG[i].visible=true;pegG[i].position.set(x,0,z)}
const ropes=[];const ropeM=mat('#ffb52e',{roughness:.7,emissive:'#ff8a1f',emissiveIntensity:.25});
export function rope(i,a,b,slack=0,t=0,sag=0,rad=.06){if(!ropes[i]){ropes[i]=reg(new T.Mesh(new T.BufferGeometry(),ropeM));ropes[i].castShadow=true;ropes[i].frustumCulled=false}
 const pts=[];for(let k=0;k<=18;k++){const u=k/18,p=a.clone().lerp(b,u),e=Math.sin(PI*u);p.x+=slack*e*Math.sin(u*8+t*1.4);p.z+=slack*e*Math.cos(u*6.5+t*1.1);p.y+=slack*e*.5*Math.sin(u*10-t);p.y-=sag*e;p.y=Math.max(p.y,.07);pts.push(p)}
 ropes[i].geometry.dispose();ropes[i].geometry=new T.TubeGeometry(new T.CatmullRomCurve3(pts),40,rad,7);ropes[i].visible=true}
export function tie(i,c,x,z,slack,t,sag=0){peg(i,x,z);rope(i,v3(x,.45,z),wpos(c.hook),slack,t,sag)}
/* chunky particles */
const PN=260;const parts=reg(new T.InstancedMesh(new RoundedBoxGeometry(1,1,1,1,.12),mat('#fff'),PN));parts.frustumCulled=false;parts.castShadow=true;let pc=0;
export function resetParts(){pc=0;const z=new T.Matrix4().makeScale(0,0,0);for(let i=0;i<PN;i++)parts.setMatrixAt(i,z);for(let i=0;i<PN;i++)parts.setColorAt(i,new T.Color('#fff'))}
export function burst(seed,pos,dt,{n=16,c=['#fff'],sp=4,up=3,g=9,life=.8,size=.25,flat=1}={}){if(dt<0||dt>life)return;parts.visible=true;const q=new T.Quaternion(),e=new T.Euler();
 for(let i=0;i<n&&pc<PN;i++){const a=hash(seed+i)*PI*2,r=(.35+hash(seed+i+.2)*.65)*sp,vy=(.2+hash(seed+i+.4))*up;const s=size*(.5+hash(seed+i+.6))*(1-Math.pow(dt/life,2));
  const p=v3(pos.x+Math.cos(a)*r*dt,Math.max(pos.y+vy*dt-.5*g*dt*dt,.05),pos.z+Math.sin(a)*r*dt*flat);e.set(dt*6*hash(i),dt*7*hash(i+3),0);q.setFromEuler(e);parts.setMatrixAt(pc,new T.Matrix4().compose(p,q,v3(s,s,s)));parts.setColorAt(pc,new T.Color(c[i%c.length]));pc++}}
export function flushParts(){parts.instanceMatrix.needsUpdate=true;if(parts.instanceColor)parts.instanceColor.needsUpdate=true}
