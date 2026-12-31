import json,subprocess,numpy as np
SR=44100; K=1/(.8*1.18)
VO={'m1':(-.25,K,'m'),'n1':(6.2,1,'n'),'n2':(9.55,1,'n'),'n3':(12.04,1,'n'),'n4':(16.76,1,'n'),'n5':(20.96,1,'n'),'h1':(24.42,1,'h'),'m2':(25.95,K,'m'),'n6':(29.75,1,'n')}
def load(n):
    p=f'vo/{n}d.wav' if n[0]=='m' else f'vo/{n}.mp3'
    return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)
HEARD={'m1':[1.69,1.91,2.51,3.55,4.25,4.47],'n1':[.22,.86,1.6,1.78,1.9,2.26],'n2':[.09,.23,.43,.61,1.37,1.47,1.57,1.67,1.77,2.11],'n3':[.18,.52,.8,1.3,2.06,2.88,3.24,3.88,4.3],'n4':[.18,.48,.76,1.70,2.1,2.42,2.82],'n5':[.14,.3,.48,.7,1.08,1.88],'h1':[.14,.84,1.24],'n6':[.11,.37,.63,.79,1.53,1.79,2.25,2.45]}
F=1008; env=np.zeros(F); caps=[]
for n,(t0,k,who) in VO.items():
    a=load(n)
    if who!='n':
        r=np.array([np.sqrt(np.mean(a[max(0,int((f/30-t0-.02)*SR)):max(1,int((f/30-t0+.04)*SR))]**2)+1e-12) if 0<=f/30-t0<len(a)/SR else 0 for f in range(F)]); env=np.maximum(env,np.clip(r/np.percentile(r[r>.01],88),0,1)*(r>.012))
    w=[(x[0],t0+x[1]*k,t0+x[2]*k) for x in json.load(open(f'vo/{n}.json'))]; g=[]
    if n in HEARD:
        h=HEARD[n]; assert len(h)==len(w),(n,len(h),len(w)); w=[(x[0],t0+a,t0+(h[i+1] if i+1<len(h) and h[i+1]-a<.6 else a+.5)) for i,(x,a) in enumerate(zip(w,h))]
    for i,x in enumerate(w):
        g.append(x)
        if x[0][-1] in '.!?,' or len(g)==3 or sum(len(q[0]) for q in g)>13: caps.append({'who':who,'w':g}); g=[]
    if g: caps.append({'who':who,'w':g})
for i,c in enumerate(caps): c['a']=c['w'][0][1]-.06; nx=caps[i+1]['w'][0][1]-.06 if i+1<len(caps) else 99; c['b']=min(c['w'][-1][2]+.25,nx)
for c in caps: c['b']=min(c['b'],27.2) if c['who']=='m' and c['a']>20 else c['b']
for c in caps: c['b']=min(c['b'],25.95) if c['who']=='h' else c['b']
json.dump({'env':[round(float(x),3) for x in env],'caps':caps,'vo':{k:v[0] for k,v in VO.items()}},open('data.json','w'))
print(len(caps),[(round(c['a'],2),' '.join(q[0] for q in c['w'])) for c in caps])
