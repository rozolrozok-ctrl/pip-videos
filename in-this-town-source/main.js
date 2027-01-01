import * as T from 'three';
await document.fonts.load('900 100px Montserrat');
const X=await import('./world.js'),S=await import('./shots.js');
const [words,al]=await Promise.all(['audio/words.json','audio/align.json'].map(f=>fetch(f).then(r=>r.json())));S.setData(words,al);const END=S.build();
const K=+(new URLSearchParams(location.search).get('k')||1);
const gl=document.createElement('canvas');const r=new T.WebGLRenderer({canvas:gl,antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(1080*K,1920*K,false);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.15;
const out=document.createElement('canvas');out.width=Math.round(1080*K);out.height=Math.round(1920*K);const x=out.getContext('2d');
/* captions: one or two words, never past a pause */
const KEY=new Set(['gravity','off','nine','loose','fine','up','rope','eight','fifty-nine','sister','skip','down','half','higher','fall','jumped','tight','three','short','nothing','backpack','throw','sky','hard','pushed','slowly','arms','hand','ten','five','grass','one','back','roof','still','night','mayor\'s']);
const NUM={'nine':'NINE'};const caps=[];
{let i=0;while(i<words.length){const a=words[i];let txt=a.w,e=a.e,j=i+1;const end=/[.,!?"]$/.test(a.w);if(!end&&j<words.length){const b=words[j];if((txt+b.w).replace(/\W/g,'').length<=7&&(b.e-a.s)<.55&&!KEY.has(a.w.toLowerCase())&&!KEY.has(b.w.replace(/[^\w'-]/g,'').toLowerCase())){txt+=' '+b.w;e=b.e;j++}}caps.push({t:txt.replace(/[".,]/g,'').toUpperCase(),s:a.s,e,key:KEY.has(a.w.replace(/[^\w'-]/g,'').toLowerCase())});i=j}
 for(let k=0;k<caps.length;k++){const n=caps[k+1];caps[k].x=n?Math.min(n.s,caps[k].e+.35):caps[k].e+.35}}
function txt(s,px,py,size,fill,lw,rot=0){x.save();x.translate(px,py);x.rotate(rot);x.font=`900 ${size}px Montserrat`;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.strokeStyle='#140d22';x.lineWidth=lw;x.strokeText(s,0,lw*.16);x.strokeText(s,0,0);x.fillStyle=fill;x.fillText(s,0,0);x.restore()}
const pop=(k)=>Math.max(.001,k);
function overlay(t){for(const o of S.ov){x.save();switch(o.T){
 case'flash':x.fillStyle=`rgba(255,255,255,${Math.max(0,o.a)})`;x.fillRect(0,0,1080,1920);break;
 case'dim':x.fillStyle=`rgba(12,8,40,${o.a})`;x.fillRect(0,0,1080,1920);break;
 case'card':{x.translate(540,290);x.scale(pop(o.k),pop(o.k));x.rotate(-.03);x.fillStyle='#140d22';x.beginPath();x.roundRect(-300,-92,600,184,44);x.fill();x.fillStyle='#ffd23f';x.beginPath();x.roundRect(-284,-76,568,152,32);x.fill();x.fillStyle='#140d22';x.font='900 112px Montserrat';x.textAlign='center';x.textBaseline='middle';x.fillText(o.txt,0,7);break}
 case'timer':{const v=Math.max(0,o.v),s='0:'+String(Math.ceil(v-.001)).padStart(2,'0');let sc=S_(o.t0);if(o.p1>0)sc*=1+.5*Math.exp(-7*o.p1);if(o.p2>0)sc*=1+.6*Math.exp(-7*o.p2);if(o.big)sc*=1.25;sc*=.86;x.translate(540,215);x.scale(sc,sc);x.fillStyle='#140d22';x.beginPath();x.roundRect(-190,-86,380,172,86);x.fill();x.fillStyle=o.hot?'#ff3b4e':'#ffffff';x.beginPath();x.roundRect(-176,-72,352,144,72);x.fill();x.fillStyle=o.hot?'#ffffff':'#140d22';x.font='900 108px Montserrat';x.textAlign='center';x.textBaseline='middle';x.fillText(s,0,7);break}
 case'x':{x.translate(540,800);x.scale(pop(o.k),pop(o.k));x.lineCap='round';for(const[c,w]of[['#140d22',112],['#ff3b4e',76]]){x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(-230,-230);x.lineTo(230,230);x.moveTo(230,-230);x.lineTo(-230,230);x.stroke()}break}
 case'circle':{x.lineCap='round';x.translate(...o.p);x.rotate(-.5);for(const[c,w]of[['#140d22',40],['#ff3b4e',24]]){x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.ellipse(0,0,o.r*1.2,o.r*.86,0,0,Math.PI*2*o.k);x.stroke()}break}
 case'ring2':{const q=.5+.5*Math.sin(t*12);x.strokeStyle='#ffd23f';x.lineWidth=14;x.beginPath();x.arc(...o.p,(150+10*q)*(2-o.k),0,7);x.globalAlpha=o.k;x.stroke();break}
 case'ring':{if(o.k<=0||o.k>=1)break;x.globalAlpha=1-o.k;x.strokeStyle='#fff';x.lineWidth=26*(1-o.k)+4;x.beginPath();x.arc(...o.p,80+420*o.k,0,7);x.stroke();break}
 case'wave':{if(o.k<=0||o.k>=1)break;x.globalAlpha=(1-o.k)*.9;x.strokeStyle='#ffe08a';x.lineWidth=16;x.beginPath();x.arc(...o.p,80+560*o.k,0,7);x.stroke();break}
 case'glint':{if(o.k<=0||o.k>=1)break;const r=170*Math.sin(Math.PI*o.k);x.translate(o.p[0]+110,o.p[1]-120);x.rotate(o.k*1.2);x.fillStyle='#fff';x.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,q=i%2?r*.16:r;x.lineTo(Math.cos(a)*q,Math.sin(a)*q)}x.fill();break}
 case'speed':{x.globalAlpha=o.a*.55;x.fillStyle='#fff';const f=Math.floor(t*15);for(let i=0;i<22;i++){const a=(i+X.hash(f*31+i))*Math.PI*2/22,r0=820+X.hash(f*7+i)*240,l=500;x.save();x.translate(540,960);x.rotate(a);x.beginPath();x.moveTo(r0,0);x.lineTo(r0+l,-9);x.lineTo(r0+l,9);x.fill();x.restore()}break}
 case'measure':{const[a,b]=[o.a,o.b],e=[X.lerp(a[0],b[0],o.k),X.lerp(a[1],b[1],o.k)];x.lineCap='round';for(const[c,w]of[['#140d22',26],['#ffd23f',13]]){x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(...a);x.lineTo(...e);for(const p of[a,e]){x.moveTo(p[0]-34,p[1]);x.lineTo(p[0]+34,p[1])}x.stroke()}if(o.k>.6)txt(o.txt,a[0]+150,(a[1]+b[1])/2,110,'#ffd23f',26);break}
 case'arrow':{if(!o.on)break;x.translate(o.x,o.y);x.scale(pop(o.k),pop(o.k)*(o.dir<0?1:-1));const p=new Path2D('M0 -150 L95 -40 L42 -40 L42 140 L-42 140 L-42 -40 L-95 -40 Z');x.lineJoin='round';x.strokeStyle='#140d22';x.lineWidth=34;x.stroke(p);x.fillStyle=o.c;x.fill(p);break}
 }x.restore()}}
const S_=d=>d<=0?.01:X.spring(d,20,8);
const vg=x.createRadialGradient(540,900,620,540,960,1250);vg.addColorStop(0,'rgba(10,5,40,0)');vg.addColorStop(1,'rgba(10,5,40,.5)');
window.frame=(t,o={})=>{const s=S.setup(t);r.render(X.scene,S.cam);x.setTransform(1,0,0,1,0,0);x.drawImage(gl,0,0);x.setTransform(K,0,0,K,0,0);x.fillStyle=vg;x.fillRect(0,0,1080,1920);overlay(t);
 const c=caps.find(c=>t>=c.s-.02&&t<c.x-.02);if(c){const d=t-c.s+.02,sc=.72+.28*Math.min(1,X.spring(d,26,11)*1.0);let size=c.t.length>9?118:138;x.save();x.translate(540,1390);x.scale(sc,sc);txt(c.t,0,0,size,c.key?'#ffd23f':'#ffffff',30);x.restore()}
 return out.toDataURL('image/jpeg',o.q||.95)};
window.END=END;window.shotList=S.shots.map(s=>[s.a,s.b]);window.ready=1;
