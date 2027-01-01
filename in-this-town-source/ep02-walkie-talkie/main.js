import * as T from 'three';
await document.fonts.load('700 100px Fredoka');
const K=await import('./kit.js'),S=await import('./shots.js'),{makePost}=await import('./post.js');
const [words,lip,meta]=await Promise.all(['w','lip','meta'].map(f=>fetch(`audio/${f}.json`).then(r=>r.json())));S.setData(words,lip,meta);const END=S.build();
const k=+(new URLSearchParams(location.search).get('k')||1),W=Math.round(1080*k),H=Math.round(1920*k);
const gl=document.createElement('canvas');const r=new T.WebGLRenderer({canvas:gl,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(W,H,false);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;const P=makePost(r,W,H);
const env=new T.Scene();env.add(new T.Mesh(new T.SphereGeometry(10,16,12),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){float h=normalize(p).y;gl_FragColor=vec4(mix(mix(vec3(.55,.52,.5),vec3(.8,.9,1.05),smoothstep(-.3,.2,h)),vec3(.75,.95,1.3),smoothstep(.1,1.,h)),1.);}'})));K.scene.environment=new T.PMREMGenerator(r).fromScene(env,.02).texture;
const out=document.createElement('canvas');out.width=W;out.height=H;const x=out.getContext('2d');
/* captions: one or two words in natural case, never across a pause */
const YEL=new Set('tenth walkie-talkie nobody astronaut three pirate forty cried ten hello nothing static roof rain bathtub broken hospital weird backpack fixed never'.split(' '));
const norm=s=>s.toLowerCase().replace(/[^\w'-]/g,''),caps=[];
for(let i=0;i<words.length;){const a=words[i];let s=a.w,e=a.e,j=i+1;const q=YEL.has(norm(a.w));if(!/[.,!?"]$/.test(a.w)&&j<words.length&&!q){const b=words[j];if((s+b.w).length<=10&&b.e-a.s<.62&&!YEL.has(norm(b.w))){s+=' '+b.w;e=b.e;j++}}caps.push({t:s.replace(/[".,]/g,''),s:a.s,e,y:q});i=j}
for(const[i,n]of[[199,2],[201,1]]){const o=meta.reply+.03-words[199].s;caps.push({t:n===2?'Good night':'nobody',s:words[i].s+o,e:words[i+n-1].e+o,g:1})}caps.sort((a,b)=>a.s-b.s);
caps.forEach((c,i)=>{const n=caps[i+1];c.x=n?Math.min(n.s,c.e+.3):c.e+.35});
function txt(s,px,py,size,fill,lw,rot=0,sc=1){x.save();x.translate(px,py);x.rotate(rot);x.scale(sc,sc);x.font=`700 ${size}px Fredoka`;x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.strokeStyle='#100c18';x.lineWidth=lw;x.strokeText(s,0,lw*.14);x.strokeText(s,0,0);x.fillStyle=fill;x.fillText(s,0,0);x.restore()}
function overlay(t){for(const o of S.ov){x.save();x.lineCap=x.lineJoin='round';switch(o.T){
 case'dim':x.fillStyle=`rgba(6,6,30,${o.a})`;x.fillRect(0,0,1080,1920);break;
 case'blue':x.fillStyle=`rgba(40,90,190,${o.a})`;x.fillRect(0,0,1080,1920);break;
 case'noise':x.globalAlpha=o.a;for(let i=0;i<90;i++){const s=Math.floor(t*24)*97+i;x.fillStyle=i%2?'#fff':'#000';x.fillRect(0,K.hash(s)*1920,1080,2+K.hash(s+.5)*9)}break;
 case'q':if(o.s>1)txt('?',o.p[0],o.p[1],o.s,o.c,o.s*.14);break;
 case'word':if(o.k>.02)txt(o.txt,o.x,o.y,o.s,o.c,o.s*.17,o.rot,o.k);break;
 case'ring':{if(o.k<=0||o.k>=1)break;x.globalAlpha=1-o.k;x.strokeStyle='#fff';x.lineWidth=22*(1-o.k)+4;x.beginPath();x.arc(...o.p,50+230*o.k,0,7);x.stroke();break}
 case'x':{x.translate(...o.p);x.scale(o.k*o.s,o.k*o.s);for(const[c,w]of[['#100c18',80],['#ff3b4e',52]]){x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(-150,-150);x.lineTo(150,150);x.moveTo(150,-150);x.lineTo(-150,150);x.stroke()}break}
 case'waves':{const B=o.big?1.9:1;for(let i=0;i<3;i++){const u=(t*1.7+i/3)%1,rad=(95+u*150)*B,a=Math.sin(Math.PI*u);for(const s of o.sides||[-1,1])for(const[c,w]of[['rgba(16,12,24,.85)',24],[o.c,13]]){x.globalAlpha=a;x.strokeStyle=c;x.lineWidth=w*(o.big?1.3:1);x.beginPath();if(o.zig){for(let q=0;q<=10;q++){const g=(q/10-.5)*1.2+(s<0?Math.PI:0),rr=rad+(q%2?15:-15);x.lineTo(o.p[0]+Math.cos(g)*rr,o.p[1]+Math.sin(g)*rr)}}else x.arc(o.p[0],o.p[1],rad,(s<0?Math.PI:0)-.55,(s<0?Math.PI:0)+.55);x.stroke()}}break}
 }x.restore()}}
window.frame=(t,o={})=>{x.setTransform(1,0,0,1,0,0);let s=S.setup(t,0);P.render(K.scene,S.cam,S.post);
 if(s.split){const half=()=>{x.setTransform(k,0,0,k,0,0);overlay(t)};
  const grab=(pass)=>{x.setTransform(1,0,0,1,0,0);x.save();x.beginPath();x.rect(0,pass?H/2:0,W,H/2);x.clip();x.drawImage(gl,0,pass?H*.25:-H*.25);x.setTransform(k,0,0,k,0,(pass?.25:-.25)*H);overlay(t);x.restore()};
  grab(0);S.setup(t,1);P.render(K.scene,S.cam,S.post);grab(1);x.setTransform(k,0,0,k,0,0);x.fillStyle='#fff';x.fillRect(0,953,1080,14)}
 else{x.drawImage(gl,0,0);x.setTransform(k,0,0,k,0,0);overlay(t)}
 x.setTransform(k,0,0,k,0,0);const c=caps.find(c=>t>=c.s-.02&&t<c.x-.02);if(c){const d=t-c.s+.02,q=.8+.2*Math.min(1.06,K.spring(d,30,13));txt(c.t,540,s.split?960:1270,c.t.length>11?100:116,c.g?'#8dffb5':c.y?'#ffd23f':'#ffffff',20,0,q)}
 return out.toDataURL('image/jpeg',o.q||.95)};
window.END=END;window.shotList=S.shots.map(s=>[s.a,s.b]);window.ready=1;
