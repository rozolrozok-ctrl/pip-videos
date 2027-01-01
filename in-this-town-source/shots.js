import * as T from 'three';
import * as X from './world.js';
const {PI,clamp,lerp,lin,ss,eo,ei,spring,hash,wob,v3,pose,N,SIS,MAYOR,COFFEE,TRAMP,GRAN,EX,dog,car,bin,ball,bench,tramp,blob,splat,bag,bagOn,clock,bell,tiles,HOLE,MY,TW,tie,rope,peg,burst,wpos}=X;
export let W=[],AL=null;export const setData=(w,a)=>{W=w;AL=a};
const w=i=>W[i].s;
export const cam=new T.PerspectiveCamera(45,1080/1920,.05,400);
let shake=0;export const ov=[]; // overlay draw calls
function C(p,l,fov=45,roll=0,focus){cam.position.set(...p);cam.fov=fov;cam.up.set(0,1,0);cam.lookAt(...l);cam.rotateZ(roll);const f=focus||l;X.sun.target.position.set(...f);X.sun.position.set(f[0]+14,f[1]+30,f[2]+20);X.fill.position.set(...p);X.fill.target.position.set(...l)}
const show=(o,x,y,z,ry=0,rx=0,rz=0,s=1)=>{o.visible=true;o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.scale.setScalar(s);o.updateMatrixWorld(true);return o};

/* ---------- lip sync ---------- */
const VIS={a:'A',e:'E',i:'E',o:'O',u:'U',w:'U',y:'E',m:'M',b:'M',p:'M',f:'E',v:'E',l:'A',r:'U',t:'E',d:'E',s:'E',n:'E',g:'E',k:'A',c:'E',h:'A',j:'U',x:'E',z:'E',q:'U'};
function talk(t,rest='smile'){const s=AL.character_start_times_seconds,e=AL.character_end_times_seconds,T0=t*1.3+.03;let lo=0,hi=s.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(s[m]<=T0)lo=m;else hi=m-1}
 const q=Math.floor(T0*11)/11;const c=AL.characters[lo].toLowerCase();if(T0>e[lo]+.02||!VIS[c]){if(c===' '&&T0<e[lo]+.02)return'M';return rest}return VIS[c]}
const blink=(t,s=0)=>{const q=(t+s)%2.7;return q<.1?.08:1};

/* ---------- crowd that comes loose ---------- */
const soft=(y,max)=>max*(1-Math.exp(-y/max));
function crowd(t,g,{fall=-1,ropes=true,skip=[]}={}){ // g seconds since gravity went off, fall seconds since it came back
 const ht=(v,max,h0=0)=>{let y=g<=0?0:soft(v*g,max);if(fall>=0){y=Math.max(0,y-13*fall*fall)}return y};
 const land=(y)=>fall>=0&&y<=0?1-.22*Math.max(0,1-(fall-.5)*4)*Math.cos((fall-.5)*22):1;
 const P=[[COFFEE,2.6,-5,-.35,.25,.5,0,{L:[-1.2,.05]}],[GRAN,-3,-8,.3,1.7,3.2,1,{}],[EX[0],-2.4,-15,.2,2.5,6,2,{}],[EX[1],3,-13,-.3,3.1,8,3,{}],[EX[2],.3,-21,0,3.6,10.5,4,{}]];
 P.forEach(([c,x,z,ry,v,mx,i,q])=>{if(skip.includes(c))return;const y=ht(v,mx),k=y>0?clamp(y/.8):0;
  pose(c,{p:[x+wob(t*.5,i)*.25*k,y,z],r:[wob(t*.8,i)*.35*k,ry+k*wob(t*.4,i+4)*.6,wob(t*.7,i+2)*.3*k],L:q.L||[-k*(.6+wob(t*2,i)*.5),.1+k*1.5],R:[-k*(.4+wob(t*2.3,i+1)*.5),.1+k*1.6],l:[k*wob(t*2,i+5)*.5,.1*k],rr:[-k*wob(t*2,i+6)*.5,.1*k],sq:y<=0?land(y):1,face:{mouth:k>.3?(i===0?'flat':i===2?'grin':'O'):'smile',open:blink(t,i),brow:k>.3?'up':'n'}});
  if(ropes)tie(i,c,x+(x>0?1.2:-1.2),z+.7,.12+.22*k*(1-y/mx),t,y<=0?.55:0)});
 {const y=ht(1.5,2.6);show(dog,-1.6,y,-7.2,.5+y*.3,y*.35,y*.2)}
 {const y=ht(1.15,3.4);show(car,2.2,y+(0),-10.5,.06*y,y*-.06,y*.05)}
 {const y=ht(2.1,4.5);show(bin,-3.6,y,-4.2,y*.5,y*.3,y*.35)}
 {const y=ht(2.9,7);show(ball,1,y+.38,-3.4,y,y*1.3,0)}
 {const y=ht(1.3,2.7);show(bench,4.7,y+.2,-7.6,-PI/2,y*.12,y*.1)}
}
/* narrator rope home */
const PEG=[-7.6,1.6];
const nrope=(t,slack=.3,sag=0)=>tie(9,N,PEG[0],PEG[1],slack,t,sag);
/* overlays */
const O=(T,o)=>ov.push({...o,T});
const scr=p=>{cam.updateProjectionMatrix();cam.updateMatrixWorld(true);const q=p.clone().project(cam);return[(q.x*.5+.5)*1080,(.5-q.y*.5)*1920]};

export const shots=[];const S=(a,b,f)=>shots.push({a,b,f});
export function build(){const END=54.9;
const G0=w(5)-.03;
// 1 hook: town street, narrator to camera
S(0,G0,(t,u)=>{crowd(t,0);pose(N,{p:[-.35,0,2.2],r:[0,.1,0],head:[0,-.05,.05*Math.sin(t*5)],L:[-.9-.25*Math.sin(t*7),.45],R:[-.35,.35],face:{mouth:talk(t),open:blink(t,.5),brow:'up'}});tie(9,N,-1.7,2.9,.1,t,.5);
 C([lerp(1.5,.6,u),lerp(3.1,2.3,u),lerp(10.5,7.4,u)],[-.1,lerp(2.3,2.05,u),0],46)});
// 2 gravity off
S(G0,w(9)-.03,(t,u)=>{const g=t-G0+.12;crowd(t,g*1.5);const y=soft(g*1.3,1.3);pose(N,{p:[-.35,y,2.2],r:[-.15*u,.1+.25*u,.12*u],head:[-.15,0,0],L:[-.9*u,.3+1.3*u],R:[-.7*u,.3+1.4*u],l:[-.4*u,.1],rr:[.3*u,.1],face:{mouth:talk(t,'grin'),wide:1.1,brow:'up'}});tie(9,N,-1.7,2.9,.25,t,0);
 burst(5,v3(0,.1,0),t-G0,{n:60,c:['#cfd6ff','#ffffff','#ffe08a'],sp:7,up:5,g:0,life:1,size:.17});
 C([.5,lerp(1.3,1.0,u),lerp(8.4,9.6,eo(t,G0,G0+.8))],[-.1,lerp(2.1,3.9,u),-2],lerp(50,56,u),.03*Math.sin(u*3));shake=.12*(1-lin(t,G0,G0+.4));O('flash',{a:.5*(1-lin(t,G0,G0+.18))})});
// 3 every night at nine
S(w(9)-.03,w(13)-.04,(t,u)=>{const k=eo(t,w(12)-.02,w(12)+.1);clock(lerp(-1,0,k)+.25*(spring(t-w(12)-.05,40,9)-1)*(k>=1?1:0));bell.rotation.z=.5*Math.sin((t-w(12))*9)*lin(t,w(12),w(12)+.1);
 C([lerp(2.2,.5,u),lerp(14.5,16.6,u),lerp(-31,-37.5,eo(t,w(9),w(12)+.15))],[0,17.3,-46],44,lerp(-.1,0,u),[0,17,-44]);if(t>w(12))O('card',{txt:'9:00 PM',k:spring(t-w(12),22,9)})});
// 4 you don't shoot into the sky (imagined, crossed out)
S(w(13)-.04,w(19)-.03,(t,u)=>{const T0=w(15)-.02,d=t-T0,y=d<0?-.0:Math.min(26*d*d+4*d,40);const by=Math.min(y,7.5+d*2);pose(N,{p:[-.4,by,0],r:[0,.15,0],head:[-.2,0,0],L:[d<0?.1:-.1,d<0?.1:.15],R:[d<0?.1:-.1,d<0?.1:.15],sq:d<0?1-.25*lin(t,T0-.25,T0):1.18,face:{mouth:d<0?talk(t,'flat'):'yell',wide:d<0?1:1.25,brow:d<0?'n':'worry'}});
 if(d>0)for(let i=0;i<7;i++)burst(20+i*31,v3(-.4,Math.max(.2,by-i*.9),0),(d*1.3+i*.1)%.8,{n:9,c:['#ffffff','#ffd34d','#ff8a1f','#e8e8ff'],sp:1.6,up:-3,g:0,life:.8,size:.5});
 C([1.1,lerp(1.2,1.5,u)+Math.max(0,by-1.8)*.72,lerp(7,8.6,u)],[-.3,2+by*.93,0],50,-.05,[-.4,by,0]);shake=d>0?.1:0;if(t>w(18))O('x',{k:spring(t-w(18),26,10)})});
// 5 you just come loose
S(w(19)-.03,w(23)-.03,(t,u)=>{const y=.9*ss(t,w(20),w(23)+.5);pose(N,{p:[-.3,y,0],r:[.06*wob(t*2),.2+.2*u,.1*u],head:[.28*ss(t,w(20),w(21)),.0,.06],L:[-.35*u,.1+.8*u],R:[-.25*u,.1+.9*u],l:[-.3*u,.05],rr:[.25*u,.05],face:{mouth:talk(t),look:[0,ss(t,w(20),w(21))*.6],brow:'up'}});tie(9,N,1.0,.5,.3,t,.1);
 show(ball,1.2,.38+1.9*y,.3,t,t*.7);show(bin,-2.2,y*1.1,-1.6,.3+y*.3,y*.2,-y*.25);show(dog,2,y*1.5,-2.4,-.7,y*.3,.1);
 C([1.2,lerp(.9,1.3,u),lerp(6.6,5.4,u)],[0,lerp(1.45,2.1,u),0],50)});
// 6 standing still: coffee man
S(w(23)-.03,w(31)-.05,(t,u)=>{const y=.22*ss(t,w(23),w(26)),k=ss(t,w(25),w(30)-.03);const hit=t-(w(30)+.06);pose(COFFEE,{p:[0,y,0],r:[0,.15,.03*wob(t)],head:[hit>0?-.12*Math.exp(-hit*6):.1*(1-k),.05,0],L:[-1.15,.02],R:[.05,.12],l:[-.05,.03],rr:[.04,.03],face:{mouth:hit>0?'flat':(k>.35?'O':'smile'),open:hit>0?(hit<.3?.05:.62):1,look:[.25*(1-k),hit>0?0:lerp(.5,0,k)],brow:hit>0?'n':'up'}});
 tie(0,COFFEE,-1.7,.6,.25,t,.15);const a=wpos(COFFEE.mugTop),f=wpos(COFFEE.head).add(v3(.1,.5,.62));const p=a.clone().lerp(f,Math.pow(k,1.5));p.y+=.45*Math.sin(PI*k);splat.visible=hit>0;if(hit<=0){show(blob,p.x,p.y,p.z,t,t,0);const q=.25*Math.sin(t*13);blob.scale.set(1.15+q,1.15-q,1.15+q*.5)}else burst(77,f,hit,{n:22,c:['#5a3018','#7a4526'],sp:2.6,up:2,g:0,life:.9,size:.17});
 if(hit>0)blob.visible=false;show(bench,-2.8,y*.8,-2.6,.5,.1*y,0);show(ball,2.2,1.4+u,-1.8,t,t);
 C([lerp(1.3,.5,u),2.15,lerp(6.3,4.3,u)],[.05,lerp(1.85,2.15,u),0],46,.02)});
// 7 trampoline man keeps going up
S(w(31)-.05,w(43)-.05,(t,u)=>{const X0=7.6,Z0=-13,T0=w(38)+.02,per=.52;const off=t-T0;let y,ph=(((t-T0)/per)%1+1)%1;if(off<0)y=.95+1.5*4*ph*(1-ph);else y=.95+6.0*off;const contact=off<0?Math.max(0,1-Math.min(ph,1-ph)*7):Math.max(0,1-off*7);
 show(tramp,X0,0,Z0);tramp.mat.position.y=.93-.3*contact;const k=clamp(off*1.6);pose(TRAMP,{p:[X0,y-.28*contact,Z0],r:[-.25*k*Math.sin(off*2.4),-.55+.6*k*off,.3*k*Math.sin(off*3)],L:[off<0?-2.6+contact:-2.4+.9*Math.sin(t*19)*k,.5+k*.6],R:[off<0?-2.6+contact:-2.4-.9*Math.sin(t*19)*k,.5+k*.6],l:[k*.7*Math.sin(t*15),.15],rr:[-k*.7*Math.sin(t*15),.15],sq:1-.16*contact,face:{mouth:off<.25?'grin':'yell',wide:off<.25?1:1.25,brow:off<.25?'up':'worry'}});
 tie(1,TRAMP,X0-2.6,Z0+1.4,.5,t,off<0?.5:0);const fy=ss(t,T0,T0+1.5);show(dog,X0-3.6,Math.max(0,off)*.3,Z0+2.6,.9,-.35*fy,0);
 C([lerp(1.8,2.6,u),lerp(2,1.1,fy),lerp(-4.2,-5,u)],[X0-.2,lerp(2.3,0,fy)+fy*y*1.02+.6,Z0],lerp(50,54,u),.03,[X0,y*.6,Z0]);if(off>0&&off<.14)O('flash',{a:.35*(1-off/.14)})});
// 8 that's why everyone wears a rope
S(w(43)-.05,w(48)-.02,(t,u)=>{crowd(t,3+u*1.2);C([lerp(.6,-.6,u),lerp(4,7.5,u),lerp(6.5,4.5,u)],[0,lerp(4.4,5.6,u),-14],54,0,[0,3,-9])});
S(w(48)-.02,w(49)-.08,(t,u)=>{const d=t-w(48)-.06,X0=7.6,Z0=-13;const y=11+(d<0?d*6:.55*Math.exp(-4*d)*Math.sin(d*18));pose(TRAMP,{p:[X0,y,Z0],r:[d<0?0:.25*Math.exp(-2*d)*Math.sin(d*12),-.35,0],head:[d<.3?.1:-.05,0,0],L:[d<0?-2.6:-.5-.9*Math.exp(-3*d),.5+.7*lin(d,0,.3)],R:[d<0?-2.6:-.4-.9*Math.exp(-3*d),.5+.7*lin(d,0,.3)],l:[.2*Math.sin(t*3),.1],rr:[-.2*Math.sin(t*3),.1],face:{mouth:d<.35?'teeth':'smile',open:d>0&&d<.3?.05:1,brow:d<.35?'worry':'up'}});
 peg(1,X0-2.2,Z0+1);rope(1,v3(X0-2.2,.45,Z0+1),wpos(TRAMP.hook),d<0?.3:.14*Math.exp(-4*d)*Math.sin(d*50),t*3);
 const L=Math.max(0,d);C([X0-3.4,y*0+12.9,Z0+lerp(7.4,6.2,u)],[X0-.35,11.3,Z0],47,.05-.05*u,[X0,11,Z0]);shake=d>0?.16*Math.exp(-7*d):0;O('ring',{p:scr(wpos(TRAMP.belt)),k:lin(d,0,.3)})});
// 9 last night, little sister skipping
const skip=(t,x,z,ry,o={})=>{const f=t*5.4,h=Math.abs(Math.sin(f)),s=Math.sin(f)>0?1:-1;pose(SIS,{p:[x,h*.55,z],r:[.06,ry,.05*s],head:[-.05,.1*Math.sin(f),.08*s],L:[-.9*s*h,.25],R:[.9*s*h,.25],l:[s>0?-1.25*h:.35*h,0],rr:[s>0?.35*h:-1.25*h,0],sq:1-.08*(1-h),belt:false,face:{mouth:'grin',open:blink(t),brow:'up'},...o});SIS.pig.forEach((g,i)=>{g.rotation.z=(i?1:-1)*(.25+.5*h);g.rotation.x=.3*h});bagOn.position.y=1.5+.06*h};
S(w(49)-.08,w(60)-.04,(t,u)=>{const z=lerp(-17,-5.2,u),x=-2.2;clock(-1);skip(t,x,z,0);[EX[0],EX[2],COFFEE].forEach((c,i)=>{const px=[4.6,-4.9,4.8][i],pz=[-20,-24,-12][i];pose(c,{p:[px,0,pz],r:[0,[-.9,.8,-1.1][i],0],face:{}});tie(i,c,px+(px>0?1:-1),pz+.8,.05,t,.5)});show(car,2.3,0,-26);show(bin,-4.8,.2,-9.5);
 C([x+lerp(1.9,1.2,u),lerp(1.6,1.75,u),z+lerp(7.6,5.6,u)],[x+.15,lerp(1.9,1.5,u),z],48,.02*Math.sin(t*2));if(t>w(52))O('card',{txt:'8:59 PM',k:spring(t-w(52),22,9)})});
// 10 no rope
S(w(60)-.04,w(62)-.05,(t,u)=>{const z=-4.9+.9*u,x=-2.2;skip(t,x,z,.0);const q=eo(t,w(60)-.04,w(60)+.28);C([x+lerp(1.9,.9,q),lerp(1.8,1.15,q),z+lerp(5,2.9,q)],[x+.02,lerp(1.5,1.15,q),z],46,-.05*q);O('circle',{p:scr(wpos(SIS.belt)),r:215,k:eo(t,w(60)+.06,w(61)+.12)})});
// 11 nine o'clock exactly
S(w(62)-.05,w(67)-.05,(t,u)=>{const T1=w(64),k=eo(t,T1,T1+.12);clock(lerp(-1,0,k)+.2*(k>=1?spring(t-T1-.1,40,9)-1:0));bell.rotation.z=.6*Math.sin((t-T1)*8)*lin(t,T1,T1+.15);C([lerp(-2.6,-1.2,u),lerp(20.5,18.8,u),lerp(-33,-37.5,u)],[0,lerp(18.6,18,u),-46],50,.07-.05*u,[0,18,-44]);if(t>T1)for(let i=0;i<3;i++)O('wave',{p:scr(v3(0,24,-48)),k:lin(t,T1+i*.22,T1+i*.22+.6)})});
// 12 in the middle of a skip (slow motion)
S(w(67)-.05,w(75)-.06,(t,u)=>{const y=lerp(.12,.95,Math.pow(u,.8));pose(SIS,{p:[-6.5,y,2],r:[.05,PI/2-.5,.04],head:[-.1,-.15,.05],L:[-1.2+.2*u,.3],R:[.9-.2*u,.3],l:[.45,0],rr:[-1.35+.15*u,0],belt:false,face:{mouth:'grin',brow:'up',open:1}});SIS.pig.forEach((g,i)=>{g.rotation.z=(i?1:-1)*(.3+.7*u);g.rotation.x=.3});burst(300,v3(-6.6,.05,2),(t-w(67))*.45,{n:16,c:['#5cbf62','#49b866','#ffffff'],sp:1.6,up:2.4,g:1.5,life:.9,size:.16});
 const a=lerp(.15,.75,u);C([-6.5+Math.sin(a)*4.7,lerp(.55,.9,u),2+Math.cos(a)*4.7],[-6.5,lerp(1.25,1.9,u),2],46,-.03);O('speed',{a:.5})});
// 13 she didn't come down
S(w(75)-.06,w(79)-.05,(t,u)=>{const d=t-w(75),y=.95+1.05*d+.9*d*d;const k=ss(t,w(76),w(78)+.1);pose(SIS,{p:[-6.5,y,2],r:[.05,.35-.2*u,.06*Math.sin(t*3)],head:[.45*k,0,0],L:[-.9+.5*k,.3+.9*k],R:[.5-.6*k,.3+1*k],l:[.45-.5*k,.05],rr:[-1.2+.9*k,.05],belt:false,face:{mouth:k>.5?'gasp':'grin',wide:1+.18*k,look:[0,k*.8],brow:k>.5?'worry':'up'}});SIS.pig.forEach((g,i)=>{g.rotation.z=(i?1:-1)*(1+.3*Math.sin(t*3))});
 C([-5.4,.45,lerp(7.1,6.6,u)],[-6.4,lerp(1.6,3.1,u),2],50,.03)});
// 14 narrator sees her
const timer=(t)=>{const K=[[w(85),30],[w(119),24],[w(133),21],[w(146),18],[w(168),14],[w(182),10],[w(184),5.01],[w(187),2],[w(190)-.05,0]];if(t<K[0][0])return null;for(let i=1;i<K.length;i++)if(t<K[i][0])return lerp(K[i-1][1],K[i][1],lin(t,K[i-1][0],K[i][0]));return 0};
const sec=t=>{const v=timer(t);if(v!==null)O('timer',{v,t0:t-w(85),hot:v<=10.05,big:t>w(182)-.05&&t<w(185)-.05,p1:t-w(182),p2:t-w(184)})};
S(w(79)-.05,w(90)-.04,(t,u)=>{const T1=w(83),k=eo(t,T1,T1+.16);pose(N,{p:[-9.2,.32+.05*wob(t),0],r:[0,PI/2,.03*wob(t)],head:[-.55*k,.25*(1-k),0],L:[-.1-.25*k,.15+.5*k],R:[-1.5+1.2*k,.05+.5*k],face:{mouth:k>.5?(t>w(85)?'gasp':'O'):'flat',wide:1+.28*k,look:[k*.0,-k*.55],brow:k>.5?'worry':'n',open:1}});tie(9,N,-7.9,1.9,.3,t,.1);
 const q=eo(t,T1,T1+.25),b=ss(t,w(85),w(90));show(ball,-8.6,1.1+.3*u,-1.6,t,t*.5);C([lerp(-4.2,-5.9,q)+.3*b,lerp(1.9,1.75,q),lerp(1.4,.7,q)],[-9.2,lerp(1.9,2.45,q),0],lerp(48,42,q),.05*q);sec(t)});
// 15 higher than our house
S(w(90)-.04,w(97)-.06,(t,u)=>{const y=lerp(12.2,12.9,u);pose(SIS,{p:[-6.9,y,2.2],r:[.1,1.25+.2*u,.12*Math.sin(t*2)],L:[-1.4+.6*Math.sin(t*9),.9],R:[-1.4-.6*Math.sin(t*9),.9],l:[.5*Math.sin(t*7),.1],rr:[-.5*Math.sin(t*7),.1],belt:false,face:{mouth:'yell',wide:1.15,brow:'worry'}});pose(N,{p:[-8.4,.25,.6],r:[0,1.1,0],head:[-.6,0,0],L:[-.3,.5],R:[-2.6,.4],face:{mouth:'gasp'}});nrope(t,.2,.1);
 const q=ss(t,w(90),w(94)+.1);C([lerp(8,9.2,u),1.3,lerp(3.4,2.6,u)],[-7,lerp(2.6,8.1,q),lerp(.6,1.7,q)],lerp(46,56,q),-.02,[-9,6,1]);sec(t);if(t>w(93))O('ring2',{p:scr(v3(-6.9,y+1,2.2)),k:eo(t,w(93),w(93)+.25)})});
// 16 she'd fall the whole way (camera drops)
S(w(97)-.06,w(106)-.06,(t,u)=>{const y=13,T1=w(102)-.02,d=clamp((t-T1)/(w(106)-.06-T1)),f=d*d;pose(SIS,{p:[-6.9,y+.15*wob(t),2],r:[.5,.6+.1*u,0],head:[.5,0,0],L:[-1.2+.4*Math.sin(t*6),1],R:[-1.2-.4*Math.sin(t*6),1],l:[.3,.1],rr:[-.2,.1],belt:false,face:{mouth:'gasp',look:[0,.9],brow:'worry',wide:1.15}});pose(N,{p:[-8.3,.2,-.4],r:[0,.9,0],head:[-.8,0,0],R:[-2.7,.3],L:[-2.5,.3],face:{mouth:'gasp'}});nrope(t,.2,.1);show(car,2.2,.5,-3);show(bin,-5,1.2,5.2,.4,.3,.2);
 const cy=lerp(y+5.6-.4*u,.55,f);C([lerp(-5.1,-5.7,f),cy,lerp(5,4.2,f)],[lerp(-7,-5.9,f),cy-10,lerp(1.2,3.9,f)],lerp(58,70,f),.25*u+.35*f,[-7,lerp(9,0,f),1.5]);shake=.05*f;sec(t)});
// 17 so I jumped
const jumpY=t=>{const d=t-w(108)-.02;return d<0?0:Math.min(12*d,40)};
S(w(106)-.06,w(109)-.05,(t,u)=>{const d=t-w(108)-.02,k=ss(t,w(106),w(108));pose(N,{p:[-7.2,jumpY(t),2],r:[d<0?.25*k:0,.75,0],head:[-.5,0,0],L:[d<0?.9*k:-2.95,.15],R:[d<0?.9*k:-2.95,.15],l:[d<0?-.5*k:.15,0],rr:[d<0?-.5*k:-.1,0],sq:d<0?1-.3*k:1.14,face:{mouth:d<0?'teeth':'yell',look:[0,-.6],brow:'angry'}});nrope(t,.35,d<0?.2:0);burst(400,v3(-7.2,.1,2),d,{n:30,c:['#5cbf62','#49b866','#8a5a3c','#ffffff'],sp:4,up:5,g:7,life:.6,size:.26});
 const y=Math.max(0,jumpY(t)-.8);C([-5.6,.5+y*.3,8],[-7.1,lerp(1.5,1.9,k)+y*1.0,2],52,lerp(.05,-.04,u));shake=d>0?.12*Math.exp(-6*d):0;sec(t)});
// 18 I flew up after her
S(w(109)-.05,w(117)-.04,(t,u)=>{const y=lerp(2.2,9.3,1-Math.pow(1-u,1.35));pose(N,{p:[-6.9,y,2],r:[-.05,.35,.06*wob(t*3)],head:[-.42,0,0],L:[-2.95+.08*Math.sin(t*14),.12],R:[-2.75-.08*Math.sin(t*14),.16],l:[.18+.12*Math.sin(t*12),.03],rr:[.1-.12*Math.sin(t*12),.03],face:{mouth:'teeth',look:[0,-.7],brow:'angry',wide:1.05}});nrope(t,lerp(.9,.08,u));
 pose(SIS,{p:[-6.7,lerp(13.6,14.7,u),2],r:[.5,.4,0],head:[.4,0,0],L:[-.9+.4*Math.sin(t*8),.7],R:[-.9-.4*Math.sin(t*8),.7],belt:false,face:{mouth:'gasp',look:[0,.9],brow:'worry'}});
 C([lerp(-6,-5.6,u),y+lerp(-.6,1.2,u),lerp(8.6,9.4,u)],[-6.75,y+lerp(1.7,2.9,u),2],50,lerp(-.08,.03,u),[-6.9,y,2]);O('speed',{a:.55*(1-u*.6)});sec(t)});
const SY=14.75,NY=9.35;
// 19 rope goes tight
S(w(117)-.04,w(119)-.05,(t,u)=>{const d=t-w(117)-.1,y=NY+(d<0?d*4:.38*Math.exp(-6*d)*Math.sin(d*24));pose(N,{p:[-6.9,y,2],r:[d<0?0:.3*Math.exp(-4*d)*Math.sin(d*16),.5,0],head:[-.3+(d>0?.35*Math.exp(-5*d):0),0,0],L:[-2.9+(d>0?1*Math.exp(-5*d):0),.15],R:[-2.7+(d>0?1*Math.exp(-5*d):0),.15],l:[.1,.03],rr:[.05,.03],face:{mouth:'teeth',open:d>0&&d<.25?.05:1,brow:'angry'}});
 peg(9,...PEG);rope(9,v3(PEG[0],.45,PEG[1]),wpos(N.hook),d<0?.22:.1*Math.exp(-5*d)*Math.sin(d*60),t*4);C([-5.3,y*0+NY+2.1,lerp(6.3,5.5,u)],[-6.95,NY+1.5,2],50,.06,[-6.9,9,2]);shake=d>0?.22*Math.exp(-7*d):0;O('ring',{p:scr(wpos(N.belt)),k:lin(d,0,.3)});sec(t)});
// 20 three meters short
const reachN=(t,o={})=>{pose(N,{p:[-6.9,NY+.06*wob(t),2],r:[0,.25,.05*wob(t*1.5)],head:[-.55,0,0],L:[-3,.1],R:[-3.02+.1*Math.sin(t*6),.1],l:[.1+.1*wob(t*2),.05],rr:[-.1,.05],face:{mouth:'teeth',look:[0,-.7],brow:'worry'},...o});peg(9,...PEG);rope(9,v3(PEG[0],.45,PEG[1]),wpos(N.hook),.015,t)};
S(w(119)-.05,w(122)-.05,(t,u)=>{reachN(t);pose(SIS,{p:[-6.9,SY,2],r:[.1,.2,.06*Math.sin(t*2)],head:[.55,0,0],L:[-.25,.15+.1*Math.sin(t*6)],R:[-.3,.2],l:[.1,.05],rr:[-.1,.05],belt:false,face:{mouth:'sad',look:[0,.9],brow:'worry',wide:1.1}});
 C([lerp(-5.4,-5.9,u),13.4,lerp(14,13,u)],[-6.6,13.75,2],48,.02,[-6.9,12,2]);O('measure',{a:scr(v3(-6.1,12.15,2)),b:scr(v3(-6.1,SY,2)),k:eo(t,w(119),w(120)),txt:'3 m'});sec(t)});
// 21 tried to swim
S(w(122)-.05,w(133)-.05,(t,u)=>{const f=t*11,b=lin(t,w(127),w(128));const k=1-.75*b;pose(SIS,{p:[-6.9,SY+.3,2],r:[1.15-.55*b,.9+.5*u,.1*Math.sin(f*.5)],head:[-.7+.5*b,0,0],L:[-PI-f*k%(2*PI),.15],R:[-f*k%(2*PI),.15],l:[.5*Math.sin(f*1.4)*k,0],rr:[-.5*Math.sin(f*1.4)*k,0],belt:false,face:{mouth:b>.5?'wob':'teeth',brow:b>.5?'worry':'angry',open:b>.5?1:blink(t,1)}});SIS.pig.forEach((g,i)=>{g.rotation.z=(i?1:-1)*(1.1+.2*Math.sin(t*6))});
 const a=lerp(-.25,.55,u);C([-6.9+Math.sin(a)*6.4,SY+1.2,2+Math.cos(a)*6.4],[-6.9,SY+1.45,2],46,.05*Math.sin(t*1.5),[-6.9,SY,2]);sec(t)});
// 22 then I saw her backpack
S(w(133)-.05,w(137)-.05,(t,u)=>{const k=eo(t,w(135)-.02,w(135)+.1);reachN(t,{r:[0,.1,0],head:[-.35,0,0],L:[-2.2,.5],R:[-2.2,.5],face:{mouth:k>.5?'O':'flat',wide:1+.25*k,look:[.1,-.6],brow:k>.5?'up':'worry'}});C([-6.2,NY+2.7,lerp(6.2,5.1,u)],[-6.85,NY+2.3,2],44,-.04,[-6.9,NY,2]);sec(t)});
S(w(137)-.05,w(138)-.06,(t,u)=>{const q=eo(t,w(137)-.05,w(137)+.24);pose(SIS,{p:[-6.9,SY,2],r:[.1,PI+.35-.2*u,.05],head:[.1,.2,0],L:[-.3,.6],R:[-.3,.6],belt:false,face:{}});SIS.pig.forEach((g,i)=>{g.rotation.z=(i?1:-1)*1});C([-6.4,SY+1.4,2+lerp(7,3.1,q)],[-6.85,SY+1.15,2],44,.04,[-6.9,SY,2]);O('glint',{p:scr(wpos(bagOn)),k:lin(t,w(137)+.12,w(138))});sec(t)});
// 23 throw it! (looking down at him)
S(w(138)-.06,w(142)-.04,(t,u)=>{const y1=ss(t,w(138)-.05,w(138)+.1);reachN(t,{r:[-.55,.15,0],head:[-.55,0,.05*Math.sin(t*20)],L:[-2.5,.55+.1*Math.sin(t*16)],R:[-2.6-.25*Math.sin(t*16),.5],face:{mouth:t<w(140)+.05?'yell':'teeth',wide:1.15,look:[0,-.4],brow:'angry'}});show(car,2.2,.8,-3);show(bin,-4.6,1.4,4.4,.4,.3,.2);
 C([-6.35,NY+lerp(6.6,5.5,y1)-.25*u,2+lerp(3.6,3.0,y1)],[-6.9,NY+1.6,2.1],54,.06*Math.sin(t*2),[-6.9,NY-2,2]);shake=.05+.06*y1;sec(t)});
// 24 throw it at the sky
S(w(142)-.04,w(147)-.06,(t,u)=>{const k=ss(t,w(142),w(144)),n=ss(t,w(145),w(146)+.1);bagOn.visible=false;pose(SIS,{p:[-6.9,SY,2],r:[-.1*n,.25,0],head:[lerp(.35,-.45,n),0,0],L:[lerp(-.9,-2.8,n),-.1],R:[lerp(-.9,-2.8,n),-.1],l:[.1,.05],rr:[-.1,.05],belt:false,face:{mouth:n>.5?'teeth':'O',look:[0,lerp(.5,-.7,n)],brow:n>.5?'angry':'up'}});
 const a=wpos(SIS.al).add(wpos(SIS.ar)).multiplyScalar(.5);show(bag,-6.9+.05+.1*(1-n),lerp(SY+1.05,SY+2.68,n),2+lerp(.85,.32,n),.25,-.1*n,0,lerp(.35,.8,k));
 C([lerp(-5.9,-6.2,u),SY+lerp(1.2,1.5,n),lerp(7.9,8.4,u)],[-6.85,SY+lerp(1.5,2.0,n),2],47,-.03,[-6.9,SY,2]);sec(t)});
// 25 she threw it up as hard as she could
const TH=w(148)+.04;
S(w(147)-.06,w(152)-.04,(t,u)=>{const d=t-TH,k=ss(t,TH-.25,TH-.04);bagOn.visible=false;pose(SIS,{p:[-6.9,SY-(d>0?.9*d:0),2],r:[-.25,.15,0],head:[-.7,0,0],L:[d<0?lerp(-2.2,-1.5,k):-3,-.05],R:[d<0?lerp(-2.2,-1.5,k):-3,-.05],l:[.15,.08],rr:[-.1,.08],sq:d<0?1-.12*k:1+.16*Math.exp(-5*d),belt:false,face:{mouth:d<0?'teeth':'yell',brow:'angry',look:[0,-.5],wide:1.05}});
 const y=d<0?SY+lerp(2.3,1.9,k):SY+2.4+9*d;show(bag,-6.85+Math.max(0,d)*.35,y,2.7+Math.max(0,d)*.75,.25+3*Math.max(0,d),4*Math.max(0,d),0,.8);show(car,2.2,.8,-3);
 C([-6.3,SY+7.2,5.2],[-6.9,SY+1,2],50,.1*u,[-6.9,SY-2,2]);shake=d>0?.1*Math.exp(-6*d):0;O('speed',{a:d>0?.6:0});sec(t)});
S(w(152)-.04,w(156)-.06,(t,u)=>{const d=t-w(152);const p=v3(-6.9,SY+3,2).lerp(v3(.5,SY+27,-50),Math.pow(u,.8));show(bag,p.x,p.y,p.z,d*4,d*6,d*2,lerp(1.1,3.6,u));C([-7.4,SY+1,9],[p.x*.75-1.3,p.y,p.z],lerp(50,46,u),.08*u,[-7,SY+5,0]);O('speed',{a:.45});sec(t)});
// 26 why it works: slow-motion side view
S(w(156)-.06,w(168)-.08,(t,u)=>{const a=w(159)+.02,d=Math.max(0,t-a);const up=d*.6+(t>w(162)?(t-w(162))*.6:0),dn=.25*d+(t>w(166)?(t-w(166))*.95:0);bagOn.visible=false;const k=ss(t,a-.35,a);pose(SIS,{p:[-6.9,SY-dn,2],r:[0,-.55,0],head:[-.3,.2,0],L:[lerp(-2.15,-3,ss(t,a,a+.25)),-.08],R:[lerp(-2.15,-3,ss(t,a,a+.25)),-.08],l:[.15+.1*Math.sin(t*4),.05],rr:[-.1-.1*Math.sin(t*4),.05],belt:false,face:{mouth:t>w(165)?'grin':'teeth',brow:t>w(165)?'up':'angry',look:[0,-.5]}});
 show(bag,-6.95,SY+2.72+up-.3*(1-ss(t,a,a+.2)),2.2,.5+d*.5,-d*.5,0,.8);
 C([lerp(-5.9,-7,u),SY+2.1,lerp(11.6,11,u)],[-6.7,SY+2.25,2],46,0,[-6.9,SY,2]);O('dim',{a:.12*ss(t,w(156),w(157))});
 const b=scr(v3(-6.95,SY+2.72+up,2.2)),s=scr(v3(-6.9,SY+1-dn,2));O('arrow',{x:b[0]+190,y:b[1],dir:-1,k:spring(t-w(162)+.03,22,9),c:'#7CFF6B',on:t>w(162)-.03});O('arrow',{x:s[0]+230,y:s[1],dir:1,k:spring(t-w(167)+.03,22,9),c:'#FFD23F',on:t>w(167)-.03});sec(t)});
// 27 into my arms
S(w(168)-.08,w(173)-.05,(t,u)=>{const c=w(172)-.02,d=t-c,q=ss(t,w(168)-.1,c);const sy=lerp(NY+3.0,NY+.12,q);const h=ss(t,c-.18,c+.08),sq=d>0?.1*Math.exp(-5*d)*Math.sin(d*18):0;
 reachN(t,{r:[0,lerp(.25,.5,h),0],head:[lerp(-.5,0,h),lerp(.1,.05,h),-.16*h],L:[lerp(-2.7,-1.25,h),lerp(.35,.55,h)],R:[lerp(-2.7,-1.35,h),lerp(.25,-.35,h)],face:{mouth:h>.5?'smile':'O',open:h>.5?.05:1,look:[.2,-.6*(1-h)],brow:'up'}});
 bagOn.visible=false;pose(SIS,{p:[-6.9+lerp(.5,1.02,h),sy-sq,2+lerp(.3,.34,h)],r:[0,lerp(-.1,-.75,h),0],head:[lerp(.35,0,h),lerp(-.1,.35,h),.22*h],L:[lerp(-.5,-1.5,h),lerp(.6,0,h)],R:[lerp(-.5,-1.5,h),lerp(.6,.1,h)],l:[.1,.06],rr:[.1,.06],belt:false,face:{mouth:'grin',open:h>.5?.05:1,look:[-.2,.8],brow:h>.5?'up':'worry'}});SIS.pig.forEach((g,i)=>{g.rotation.z=(i?1:-1)*(.9-.4*h)});
 C([lerp(-5.6,-5.2,u),NY+lerp(2.9,2.0,u),lerp(10.4,7.6,u)],[-6.5,NY+lerp(2.95,1.6,u),2.2],47,.03,[-6.9,NY,2]);if(d>0)burst(500,v3(-6.5,NY+1.9,1.9),d,{n:14,c:['#ff6f91','#ffd34d','#ffffff'],sp:2.4,up:2,g:0,life:.9,size:.18});sec(t)});
// 28 hand over hand
const climb=(t,y,o={})=>{const f=t*9,a=Math.sin(f);pose(N,{p:[-6.9,y,2],r:[.18,.15,.05*a],head:[.12,.12,0],L:[-1.05+.6*a,-.25],R:[-1.05-.6*a,-.25],l:[.3+.1*a,.05],rr:[.35-.1*a,.05],face:{mouth:'teeth',look:[0,.7],brow:'angry'},...o});bagOn.visible=false;
 pose(SIS,{p:[-6.9+.74,y+.95,2-.45],r:[.15,-.1,.05*a+.1],head:[.1,.1,0],L:[-1.75,-.15],R:[-1.75,-.15],l:[-.5,.25],rr:[-.5,.25],belt:false,face:{mouth:'teeth',look:[0,.7],brow:'worry'}});SIS.pig.forEach((g,i)=>{g.rotation.z=(i?1:-1)*(1.2+.1*a)});
 peg(9,...PEG);const h1=wpos(N.al),h2=wpos(N.ar);const hand=v3(-6.75,y+.75,2.95);rope(9,v3(PEG[0],.45,PEG[1]),hand,.03,t);rope(8,hand,wpos(N.hook),.1,t);};
S(w(173)-.05,w(182)-.06,(t,u)=>{const y=lerp(8.3,4.2,u)-.12*Math.sin(t*18);climb(t,y);C([lerp(-3.6,-4.4,u),y+lerp(2.9,2.3,u),lerp(8.6,8,u)],[-6.85,y+1.25,2],48,.04*Math.sin(t*4.5),[-6.9,y-1,2]);sec(t)});
// 29 ten seconds, five
S(w(182)-.06,w(184)-.05,(t,u)=>{const y=lerp(4.2,2.3,u);climb(t,y);C([-5.9,.35,5.9],[-6.95,y+1,2],lerp(56,50,eo(t,w(182)-.06,w(182)+.2)),.07,[-6.9,2,2]);sec(t)});
S(w(184)-.05,w(185)-.05,(t,u)=>{const y=lerp(2.1,.8,u);climb(t,y);C([lerp(-5.1,-5.5,u),y+1.7,lerp(5.9,5.3,u)],[-6.9,y+1.75,2.1],lerp(50,42,eo(t,w(184)-.05,w(184)+.2)),-.07,[-6.9,1,2]);shake=.03;sec(t)});
// 30 feet touch the grass
S(w(185)-.05,w(190)-.06,(t,u)=>{const k=w(187)+.05,y=.95*(1-ei(t,w(185)-.1,k)),d=t-k;pose(N,{p:[-7.2,y,2],r:[0,.15,0],l:[.05,.04],rr:[-.05*(y>0),.04],sq:d>0?1-.1*Math.exp(-7*d):1,head:[.3,.3,0],L:[-.2,.2],face:{mouth:'O',look:[0,.7]}});pose(SIS,{p:[-5.95,y*1.15,2.15],r:[0,-.2,0],l:[-.15*(y>0),.05],rr:[.1*(y>0),.05],sq:d>.03?1-.1*Math.exp(-7*d):1,belt:false,head:[.3,-.3,0],R:[-.2,.35],face:{mouth:'O',look:[0,.7]}});bagOn.visible=false;nrope(t,.15,.2);
 burst(600,v3(-6.6,.05,2.3),d,{n:22,c:['#5cbf62','#49b866','#ffffff'],sp:2.4,up:2.6,g:6,life:.7,size:.17});const q=ss(t,k+.05,w(190));C([-6.2,lerp(.5,1.2,q),lerp(5.3,7.2,q)],[-6.55,lerp(.55,1.55,q),2],44,.03*(1-q));sec(t)});
// 31 nine oh one
S(w(190)-.06,w(193)-.05,(t,u)=>{const T1=w(192),k=eo(t,T1,T1+.1);clock(lerp(0,1,k)+(k>=1?.18*(spring(t-T1-.1,40,9)-1):0));bell.rotation.z=.5*Math.sin((t-T1)*9)*lin(t,T1,T1+.1);C([lerp(-.6,.2,u),16.6,lerp(-36.5,-38.8,eo(t,w(190),T1+.1))],[0,17,-46],46,.04*(1-u),[0,17,-44]);if(t>T1)O('card',{txt:'9:01 PM',k:spring(t-T1,22,9)})});
// 32 gravity came back
S(w(193)-.05,w(196)-.03,(t,u)=>{const f=t-w(193)-.05,T1=.52;if(f<0)crowd(t,4);else crowd(t,4,{fall:f});show(tramp,-3.2,.1,1.2,0,0,0,.72);const d=f-.0;let y=6.5-13*Math.max(0,d)**2;if(y<1){const q=d-.65;y=.8+Math.max(0,3.2*q*(1-q*1.25))*1.6}pose(TRAMP,{p:[-3.2,y,1.2],r:[0,.3,.15*Math.sin(t*8)],L:[-2.5+.5*Math.sin(t*22),.6],R:[-2.5-.5*Math.sin(t*22),.6],l:[.5*Math.sin(t*18),.1],rr:[-.5*Math.sin(t*18),.1],face:{mouth:'yell',wide:1.2,brow:'worry'}});
 const im=f-T1;burst(700,v3(2.2,.1,-10),im,{n:34,c:['#cfd6ff','#ffffff','#a9adc2'],sp:6,up:3,g:4,life:.8,size:.5});burst(760,v3(-3.4,.1,-4),f-.48,{n:16,c:['#ffffff','#cfd6ff'],sp:3,up:2,g:4,life:.7,size:.3});burst(800,v3(0,.1,-16),f-.75,{n:30,c:['#ffffff','#cfd6ff'],sp:6,up:2,g:4,life:.7,size:.45});
 C([lerp(.5,.1,u),lerp(2.9,2.3,u),lerp(8.8,7.6,u)],[-.1,lerp(3.3,2.3,ss(f,0,.5)),-5],55,0,[0,1,-5]);shake=im>0?.5*Math.exp(-6*im):0});
// 33 and so did the backpack
S(w(196)-.03,w(200)-.06,(t,u)=>{const k=eo(t,w(197),w(197)+.16);bagOn.visible=false;const br=.03*Math.sin(t*16)*(1-k);pose(N,{p:[-7.3,0,2],r:[0,.35,0],head:[lerp(.1,-.38,k),lerp(.3,0,k),0],L:[-.25,.15],R:[-.2,.2],sq:1+br,face:{mouth:k>.5?'O':'grin',wide:1+.2*k,look:[0,-.7*k],brow:'up'}});pose(SIS,{p:[-5.9,0,2.15],r:[0,-.15,0],head:[lerp(.05,-.4,ss(k,.3,1)),lerp(-.3,0,k),0],L:[-.3,.2],R:[-.4,.25],sq:1-br,belt:false,face:{mouth:k>.6?'gasp':'grin',wide:1+.2*k,look:[0,-.7*k],brow:'up'}});nrope(t,.1,.4);C([-5.9,1.9,lerp(8.1,7.2,u)],[-6.6,lerp(1.65,1.9,k),2],46,.02)});
S(w(200)-.06,w(201)-.05,(t,u)=>{const o=v3(3.3,2.2,2),dr=X.MOON.clone().add(v3(-6,10,0)).normalize();const p=o.clone().addScaledVector(dr,lerp(62,9,u*u)).add(v3(.6*u*u,-.6*u*u,0));show(bag,p.x,p.y,p.z,t*5,t*8,t*2,lerp(3.2,1.25,u));const a=o.clone().addScaledVector(X.MOON.clone().normalize(),20);C([o.x,o.y,o.z],[a.x-.6*(1-u),a.y+lerp(1.5,-.6,u),a.z],lerp(50,44,u),-.05,[3,8,-6]);O('speed',{a:.5*u})});
// 34 straight through the mayor's roof
const IM=w(202)+.06;const holeW=()=>X.mayorG.localToWorld(HOLE.clone());
function breakRoof(d){tiles.forEach((m,i)=>{const o=m.userData;m.position.copy(o.p);m.rotation.set(o.rx,0,0);m.visible=true;if(d<0||o.s<0)return;const r=Math.hypot(o.p.x-HOLE.x,(o.p.z-HOLE.z)*1.1);if(r<1.5){const a=Math.atan2(o.p.z-HOLE.z,o.p.x-HOLE.x),v=3+hash(i)*4;m.position.x+=Math.cos(a)*v*d;m.position.z+=Math.abs(Math.sin(a))*v*d+2.5*d;m.position.y+=(5+4*hash(i+.3))*d-9*d*d;m.rotation.x+=d*9*hash(i+.6);m.rotation.z+=d*8*(hash(i+.1)-.5);if(m.position.y<.3)m.visible=false}else if(r<2.6){m.position.y+=.25*Math.exp(-5*d)*Math.abs(Math.sin(d*20+i));m.rotation.z=(hash(i)-.5)*.3}})}
S(w(201)-.05,w(205)+.42,(t,u)=>{const d=t-IM;breakRoof(d);const h=holeW();if(d<.05){const k=lin(t,w(201)-.05,IM);show(bag,h.x+(1-k)*-1.5,h.y+9*(1-k*k)+.3,h.z+(1-k)*-1.5,t*5,t*8,t*3,1)}
 burst(900,h,d,{n:60,c:['#4a7cc4','#3f6fb5','#b9763e','#ffffff','#e6dfd2'],sp:6,up:9,g:11,life:1.4,size:.42});burst(980,h,d,{n:40,c:['#ffffff','#e8e4f5'],sp:3.5,up:3,g:-.5,life:1.3,size:.95});
 const q=eo(t,IM,IM+.25);C([lerp(-3,-1.8,u),lerp(3.2,5,u),lerp(3.4,2,u)],[12.6,lerp(7.1,7.7,q),.2],lerp(56,50,q),.02,[12,6,0]);shake=d>0?.45*Math.exp(-5*d):0;if(d>0&&d<.1)O('flash',{a:.5*(1-d*10)})});
// 35 the mayor, and the two of them
S(w(205)+.42,w(205)+1.5,(t,u)=>{breakRoof(3);const h=holeW(),d=t-w(205)-.42,y=h.y-3.1+1.6*spring(d,15,6);MAYOR.hat.visible=false;pose(MAYOR,{p:[h.x+.1,y,h.z],r:[0,-PI/2,0],head:[.02,-.12*ss(t,w(205)+.9,w(205)+1.1),0],L:[-2.6,1.0],R:[-2.6,1.0],belt:false,face:{mouth:'flat',open:blink(d,2.1)*.62,brow:'angry',look:[0,.15]}});const hp=wpos(MAYOR.head);show(bag,hp.x-.02,hp.y+1.33+.1*Math.exp(-5*d)*Math.sin(d*25),hp.z,-PI/2+.3,0,.12,.95);
 burst(1100,h.clone().add(v3(-.4,.1,0)),d,{n:16,c:['#4a7cc4','#b9763e','#ffffff'],sp:3.5,up:5,g:10,life:.9,size:.26});C([h.x-lerp(5.6,4.8,u),h.y+2.1,h.z+1.1],[h.x,h.y+.95,h.z],46,.03,[h.x,h.y,h.z])});
S(w(205)+1.5,END+.1,(t,u)=>{const d=t-w(205)-1.5,sl=Math.max(0,d-.75);bagOn.visible=false;const off=3.4*ei(t,w(205)+2.3,w(205)+2.95),lk=ss(d,.18,.3)*(1-ss(d,.6,.72));const st=off>0?Math.sin(t*26)*.5:0;pose(N,{p:[-7.2-off,Math.abs(st)*.1,2],r:[0,.15,0],head:[0,.75*lk,0],L:[.0,.1],R:[0,.1],l:[st,0],rr:[-st,0],face:{mouth:'teeth',wide:1.12,look:[lk*.7+(off>0?.6:0),0],brow:'worry'}});pose(SIS,{p:[-5.95-off,Math.abs(st)*.1,2.1],r:[0,-.1,0],head:[0,-.75*lk,0],L:[0,.12],R:[0,.12],l:[-st,0],rr:[st,0],belt:false,face:{mouth:'teeth',wide:1.12,look:[-lk*.7-(off>0?.9:0),0],brow:'worry'}});nrope(t,.1,.4);show(ball,-4.6,.38,1.4);C([-6.2,1.75,lerp(7.4,6.9,u)],[-6.55,1.6,2],46,0)});
return END}

export function setup(t){ov.length=0;shake=0;X.dyn.forEach(o=>o.visible=false);splat.visible=false;bagOn.visible=true;MAYOR.hat.visible=true;bell.rotation.z=0;tramp.mat.position.y=.93;X.resetParts();
 let s=shots[0];for(const q of shots)if(t>=q.a-1e-6)s=q;
 if(s.a<w(201)-.06)breakRoofReset();
 {const m=t<w(12)?-1:t<w(49)-.08?0:t<w(64)?-1:t<w(85)?.1:t<w(192)?lerp(.5,.99,lin(t,w(85),w(190))):1;clock(m)}
 s.f(t,clamp((t-s.a)/(s.b-s.a)));
 cam.position.x+=.02*wob(t*1.1,3);cam.position.y+=.02*wob(t*1.2,8);if(shake>0){cam.rotateX(shake*.05*Math.sin(t*83));cam.rotateY(shake*.05*Math.sin(t*97+1));cam.rotateZ(shake*.06*Math.sin(t*71+2))}
 X.skyG.position.copy(cam.position);X.flushParts();cam.updateProjectionMatrix();return s}
let intact=false;function breakRoofReset(){tiles.forEach(m=>{const o=m.userData;m.position.copy(o.p);m.rotation.set(o.rx,0,0);m.visible=true})}
