// soft contact shading, background blur, glow and a clean saturated grade
import * as T from 'three';
export function makePost(r,W,H){
 const half=[Math.ceil(W/2),Math.ceil(H/2)],q=[Math.ceil(W/4),Math.ceil(H/4)];
 const main=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,samples:4,depthTexture:new T.DepthTexture(W,H,T.UnsignedIntType)});
 const rt=(s,t=T.HalfFloatType)=>new T.WebGLRenderTarget(s[0],s[1],{type:t,depthBuffer:false});
 const ao1=rt(half,T.UnsignedByteType),ao2=rt(half,T.UnsignedByteType),b1=rt(q),b2=rt(q),g1=rt(q),g2=rt(q);
 const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),sc=new T.Scene(),quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;sc.add(quad);
 const vs='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
 const M=(fs,un)=>new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:un,depthTest:false,depthWrite:false});
 const U=v=>({value:v});
 const lz='uniform float nr,fr;float lz(float d){return nr*fr/(fr-d*(fr-nr));}';
 const ao=M(`varying vec2 u;uniform sampler2D D;uniform vec2 px,pr;${lz}
 vec3 P(vec2 c){float z=lz(texture2D(D,c).x);return vec3((c*2.-1.)*pr*z,-z);}
 void main(){float d0=texture2D(D,u).x;if(d0>.99999){gl_FragColor=vec4(1.);return;}vec3 p=P(u);
 vec3 a=P(u+vec2(px.x,0.))-p,b=p-P(u-vec2(px.x,0.)),c=P(u+vec2(0.,px.y))-p,d=p-P(u-vec2(0.,px.y));
 vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
 float ph=6.2831*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float R=.55,occ=0.;vec2 rs=R/(pr*-p.z*2.);rs=min(rs,vec2(.16,.09));
 for(int i=0;i<12;i++){float f=(float(i)+.5)/12.;float an=ph+f*6.2831*4.;vec3 v=P(u+vec2(cos(an),sin(an))*rs*f)-p;float l=length(v);occ+=max(0.,dot(v/l,n)-.08)*smoothstep(R*1.6,0.,l);}
 gl_FragColor=vec4(clamp(1.-occ/12.*2.9,0.,1.),0.,0.,1.);}`,{D:U(main.depthTexture),px:U(new T.Vector2(1/half[0],1/half[1])),pr:U(new T.Vector2()),nr:U(.1),fr:U(100)});
 const aob=M(`varying vec2 u;uniform sampler2D A,D;uniform vec2 dr;${lz}void main(){float z=lz(texture2D(D,u).x),s=0.,w=0.;for(int i=-3;i<=3;i++){vec2 c=u+dr*float(i);float k=exp(-float(i*i)*.16)*max(0.,1.-abs(lz(texture2D(D,c).x)-z)*3.);s+=texture2D(A,c).x*k;w+=k;}gl_FragColor=vec4(s/max(w,.001));}`,{A:U(null),D:U(main.depthTexture),dr:U(new T.Vector2()),nr:U(.1),fr:U(100)});
 const bl=M(`varying vec2 u;uniform sampler2D A;uniform vec2 dr;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-5;i<=5;i++){float k=exp(-float(i*i)*.075);s+=min(texture2D(A,u+dr*float(i)).rgb,vec3(6.))*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`,{A:U(null),dr:U(new T.Vector2())});
 const pre=M(`varying vec2 u;uniform sampler2D A,D;uniform vec2 px;uniform float foc,rng;${lz}void main(){vec4 s=vec4(0.);for(int i=0;i<4;i++){vec2 c=u+px*(vec2(float(i-(i/2)*2),float(i/2))-.5);float k=smoothstep(foc+rng*.7,foc+rng*2.2,lz(texture2D(D,c).x))+.0004;s+=vec4(min(texture2D(A,c).rgb,vec3(6.))*k,k);}gl_FragColor=s*.25;}`,{A:U(main.texture),D:U(main.depthTexture),px:U(new T.Vector2(2/W,2/H)),foc:U(6),rng:U(4),nr:U(.1),fr:U(100)});
 const bl4=M(`varying vec2 u;uniform sampler2D A;uniform vec2 dr;void main(){vec4 s=vec4(0.);float w=0.;for(int i=-5;i<=5;i++){float k=exp(-float(i*i)*.075);s+=texture2D(A,u+dr*float(i))*k;w+=k;}gl_FragColor=s/w;}`,{A:U(null),dr:U(new T.Vector2())});
 const fin=M(`varying vec2 u;uniform sampler2D C,A,B,G,D;uniform float foc,rng,mx,exp_,sat,blm,vig;uniform vec3 tint;${lz}
 vec3 neutral(vec3 c){const float s=.76,d=.15;float x=min(c.r,min(c.g,c.b));float o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float k=1.-s;float np=1.-k*k/(p+k-s);c*=np/p;float g=1.-1./(d*(p-np)+1.);return mix(c,vec3(np),g);}
 void main(){float dz=lz(texture2D(D,u).x);vec3 c=texture2D(C,u).rgb,b=texture2D(G,u).rgb;vec4 bb=texture2D(B,u);float a=texture2D(A,u).x;c*=mix(vec3(1.),mix(vec3(.30,.25,.42),vec3(1.),a),.9);
 float k=smoothstep(foc+rng,foc+rng*4.,dz)*mx;c=mix(c,bb.rgb/max(bb.a,1e-5),k);vec3 g=max(b-vec3(.95),0.);c+=g*blm;c*=exp_*tint;c=neutral(c);float L=dot(c,vec3(.2126,.7152,.0722));c=max(mix(vec3(L),c,sat),0.);
 vec2 q=u-.5;c*=1.-vig*smoothstep(.25,.85,dot(q,q)*2.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c,1.);}`,
 {C:U(main.texture),A:U(ao1.texture),B:U(b1.texture),G:U(g1.texture),D:U(main.depthTexture),foc:U(6),rng:U(4),mx:U(.85),exp_:U(1),sat:U(1.12),blm:U(.5),vig:U(.35),tint:U(new T.Color('#fff')),nr:U(.1),fr:U(100)});
 const pass=(m,t)=>{quad.material=m;r.setRenderTarget(t);r.render(sc,cam)};
 return{main,fin,render(scene,c,{focus=6,range=4,dof=.85,exposure=1,sat=1.12,bloom=.5,vig=.35,tint='#ffffff'}={}){
  r.setRenderTarget(main);r.render(scene,c);const th=Math.tan(c.fov*Math.PI/360);for(const m of[ao,aob,fin,pre]){m.uniforms.nr.value=c.near;m.uniforms.fr.value=c.far}ao.uniforms.pr.value.set(th*c.aspect,th);pass(ao,ao1);
  aob.uniforms.A.value=ao1.texture;aob.uniforms.dr.value.set(1/half[0],0);pass(aob,ao2);aob.uniforms.A.value=ao2.texture;aob.uniforms.dr.value.set(0,1/half[1]);pass(aob,ao1);
  const B2=(m,src,a,b,k)=>{m.uniforms.A.value=src;m.uniforms.dr.value.set(k/q[0],0);pass(m,b);m.uniforms.A.value=b.texture;m.uniforms.dr.value.set(0,k/q[1]);pass(m,a)};
  pre.uniforms.foc.value=focus;pre.uniforms.rng.value=range;pass(pre,b1);B2(bl4,b1.texture,b1,b2,1);B2(bl4,b1.texture,b1,b2,1);B2(bl,main.texture,g1,g2,1);B2(bl,g1.texture,g1,g2,2);
  const f=fin.uniforms;f.foc.value=focus;f.rng.value=range;f.mx.value=dof;f.exp_.value=exposure;f.sat.value=sat;f.blm.value=bloom;f.vig.value=vig;f.tint.value.set(tint);pass(fin,null)}}}
