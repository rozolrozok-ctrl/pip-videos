import json,subprocess,wave,re,sys,os,numpy as np
SR=44100; END=30.0; F=int(END*30)
VO={'an1':.2,'an2':3.45,'ga1':4.8,'an3':7.95,'ga2':10.5,'he1':11.65,'an4':13.75,'go1':17.05,'an5':21.35,'nar':24.95,'ga3':28.2}
TX={'an1':"Breaking news! A human with a spear is on the loose!",'an2':"Let's go live to Gary.",'ga1':"Thanks, Tom! Everything is totally fine here!",'an3':"Gary... what's that behind you?",'ga2':"He's behind me, isn't he?",'he1':"Hi, Gary!",'an4':"Experts say his spears keep getting better.",'go1':"Now, the weather! Cloudy... with a chance of SPEARS!",'an5':"This is Tom Monster, signing off.",'nar':"Throw Spear for Monsters! Play now, on Roblox!",'ga3':"Back to you, Tom."}
def load(n): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'vo/{n}.wav','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
if __name__=='__main__':
    env={}; tr=np.zeros(int(END*SR))
    for n,t0 in VO.items():
        a=load(n); a=a/np.sqrt(np.mean(a[np.abs(a)>.02]**2))*.15; i=int(t0*SR)
        if n in TX: tr[i:i+len(a)]+=a[:len(tr)-i]
        r=np.array([np.sqrt(np.mean(a[max(0,int((f/30-t0-.02)*SR)):max(1,int((f/30-t0+.04)*SR))]**2)+1e-12) if 0<=f/30-t0<len(a)/SR else 0 for f in range(F)])
        k=n[:2] if n not in('gasp','scream','nar') else n; e=np.clip(r/np.percentile(r[r>.01],88),0,1)*(r>.012); env[k]=np.maximum(env.get(k,0),e)
    if not os.path.exists('stt.json'):
        with wave.open('vo.wav','wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(tr,-1,1)*32767).astype('<i2').tobytes())
        subprocess.run(['curl','-s','-m','60','https://api.elevenlabs.io/v1/speech-to-text','-H','xi-api-key: dummy','-F','model_id=scribe_v1','-F','file=@vo.wav','-o','stt.json'],check=True)
    st=[w for w in json.load(open('stt.json'))['words'] if w['type']=='word']; print([(w['text'],round(w['start'],2)) for w in st])
    caps=[]; nz=lambda s:re.sub(r'[^a-z]','',s.lower())
    for n,x in TX.items():
        L=len(load(n))/SR; h=[w for w in st if VO[n]-.15<=w['start']<VO[n]+L+.1]; ws=x.split(); W=[]
        if len(h)==len(ws): W=[(w,q['start'],q['end']) for w,q in zip(ws,h)]
        else: print('MISMATCH',n,[q['text'] for q in h]); W=[(w,VO[n]+L*i/len(ws),VO[n]+L*(i+1)/len(ws)) for i,w in enumerate(ws)]
        g=[]
        for w in W:
            g.append(w)
            if w[0][-1] in '.!?' or len(g)==3 or sum(len(q[0]) for q in g)>13: caps.append({'who':n[:2],'w':g}); g=[]
        if g: caps.append({'who':n[:2],'w':g})
    caps.sort(key=lambda c:c['w'][0][1])
    for i,c in enumerate(caps): c['a']=c['w'][0][1]-.06; nx=caps[i+1]['w'][0][1]-.06 if i+1<len(caps) else 99; c['b']=min(c['w'][-1][2]+.3,nx)
    for c in caps:
        if c['who']=='he': c['b']=min(c['b'],12.36)
        if c['a']<24: c['b']=min(c['b'],24.04)
        if c['a']<13: c['b']=min(c['b'],12.36)
    json.dump({'env':{k:[round(float(q),3) for q in v] for k,v in env.items()},'caps':caps},open('data.json','w')); print([(round(c['a'],2),' '.join(q[0] for q in c['w'])) for c in caps])
