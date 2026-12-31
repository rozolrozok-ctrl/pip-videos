import numpy as np, subprocess, wave
SR=44100; BEAT=60/140; BAR=4*BEAT; TOT=15*BAR; N=int(TOT*SR)+1
C=[b*BAR for b in (0,2,4,6,8,10,12,15)]; X=C[5]+BAR*.75
rs=np.random.RandomState(4)
mus=np.zeros((N,2)); fx=np.zeros((N,2)); vo=np.zeros((N,2))
def put(bus,t,s,g=1,pan=0):
    i=int(t*SR); 
    if i>=N or i<0: return
    s=s[:N-i]; bus[i:i+len(s),0]+=s*g*np.sqrt((1-pan)/2)*1.414; bus[i:i+len(s),1]+=s*g*np.sqrt((1+pan)/2)*1.414
T=lambda d:np.arange(int(d*SR))/SR
def filt(s,lo=None,hi=None):
    F=np.fft.rfft(s); f=np.fft.rfftfreq(len(s),1/SR); H=np.ones_like(f)
    if lo: H/=np.sqrt(1+(lo/np.maximum(f,1))**8)
    if hi: H/=np.sqrt(1+(f/hi)**8)
    return np.fft.irfft(F*H,len(s))
def sweep(f0,f1,d,k=6): t=T(d); f=f1+(f0-f1)*np.exp(-t*k); return np.sin(2*np.pi*np.cumsum(f)/SR)
def fade(s,a=.004,r=.02): n=len(s); a=max(1,int(a*SR)); r=max(1,int(r*SR)); s=s.copy(); s[:a]*=np.linspace(0,1,a); s[-r:]*=np.linspace(1,0,r); return s
noise=lambda d:rs.randn(int(d*SR))
kick=fade(sweep(170,46,.34,28)*np.exp(-T(.34)*9)+.25*filt(noise(.34),2000)*np.exp(-T(.34)*160),.001)
clap=fade(filt(noise(.22),900,7500)*(np.exp(-T(.22)*24)+.7*np.exp(-((T(.22)-.012)/.004)**2)),.001)*.8
hat=fade(filt(noise(.07),7500)*np.exp(-T(.07)*70),.001); ohat=fade(filt(noise(.2),7000)*np.exp(-T(.2)*18),.001)
saw=lambda f,d:sum(np.sin(2*np.pi*f*k*T(d))/k for k in range(1,min(24,int(9000/f))+1))*.6
midi=lambda m:440*2**((m-69)/12)
def lead(m,d): 
    t=T(d); s=saw(midi(m)*1.003,d)+saw(midi(m)*.997,d); return fade(filt(s,180,5200)*np.exp(-t*5.5),.003)*.5
def bass(m,d): t=T(d); return fade(np.tanh(1.6*(np.sin(2*np.pi*midi(m)*t)+.35*filt(saw(midi(m),d),None,700)))*np.exp(-t*2.2),.004)
def pad(ms,d,hi=2200): s=sum(saw(midi(m)*q,d) for m in ms for q in(.996,1.004)); return fade(filt(s,150,hi),.05,.15)*.16
def whoosh(d=.32,lo=500,hi=6000): 
    n=noise(d); t=T(d)/d; a=filt(n,lo,hi/2.5)*(1-t)+filt(n,hi/3,hi)*t; return a*np.sin(np.pi*t)**1.6*.7
def riser(d): t=T(d)/d; n=noise(d); a=filt(n,300,1500)*(1-t)+filt(n,2500,9000)*t; tone=np.sin(2*np.pi*np.cumsum(180*(6**t))/SR); return fade((a*.5+tone*.22)*t**2.2,.01,.004)
def boom(d=1.4): t=T(d); return fade(sweep(120,32,d,7)*np.exp(-t*3)+.45*filt(noise(d),None,900)*np.exp(-t*6)+.3*filt(noise(d),2500)*np.exp(-t*14),.001)
def pop(p=1): t=T(.3); return fade(sweep(520*p,90*p,.3,22)*np.exp(-t*14)+.55*filt(noise(.3),400,5000)*np.exp(-t*24),.001)
def ding(m,d=.9): t=T(d); f=midi(m); return fade((np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*2*f*t)+.22*np.sin(2*np.pi*3.01*f*t))*np.exp(-t*5),.002)*.5
# ---- music: A minor -> F -> C -> G, one chord a bar
CH=[(57,60,64),(53,57,60),(60,64,67),(55,59,62)]; RT=[33,29,36,31]
def groove(b0,b1,lv):
    for b in range(b0,b1):
        ch,rt=CH[b%4],RT[b%4]; t0=b*BAR
        put(mus,t0,pad(ch,BAR),.5)
        for k in range(4): put(mus,t0+k*BEAT,kick,.95)
        for k in(1,3): put(mus,t0+k*BEAT,clap,.42)
        for k in range(8): put(mus,t0+(k+.5)*BEAT/1 if k<4 else t0+(k-4)*BEAT+.75*BEAT, ohat if k<4 else hat,.16 if k<4 else .13,.25)
        for k in(.5,1,1.5,2.5,3,3.5): put(mus,t0+k*BEAT,bass(rt+(12 if k in(1.5,3.5) else 0),BEAT*.48),.42)
        if lv: 
            pat=[0,2,1,2,0,2,1,2,0,2,1,2,2,1,2,0]
            for k,p in enumerate(pat):
                if lv>1 or k%2==0: put(mus,t0+k*BEAT/4,lead(ch[p]+12+(12 if k%8==6 else 0),.26),.24,-.3 if k%2 else .3)
# hook: tension
put(mus,0,pad((45,52,57),2.45,900),.9)
for k in(0,1,2,3,4,4.5,5,5.25,5.5): put(mus,k*BEAT,kick,.75)
put(mus,.9,riser(1.55),.55); put(fx,2.45,boom(),.95); put(mus,2.75,riser(C[1]-2.75),.35)
groove(2,4,1); groove(4,6,1); groove(6,8,2); groove(8,10,2)
put(mus,C[1],ohat,.5); 
# rebirth: drop out, riser, hit
put(mus,C[5],pad((45,52,57),X-C[5],700),.8); put(mus,C[5],riser(X-C[5]),.6)
put(fx,X,boom(1.8),1.0); put(mus,X,pad((57,60,64,69,72),C[6]-X,4200),.95)
for i,m in enumerate((69,72,76,81,84,88,93)): put(fx,X+.05+i*.075,ding(m,1.1),.22,(-1)**i*.4)
for k in range(5): 
    put(mus,X+k*BEAT,kick,.9); put(mus,X+(k+.5)*BEAT,ohat,.15)
put(mus,C[6]-BEAT*1.0,riser(BEAT*1.0),.35)
groove(12,14,2); 
put(fx,C[6],boom(1.2),.6); put(mus,14*BAR,kick,.95); put(mus,14*BAR,pad((57,60,64,69),BAR*.98,3500)*np.exp(-T(BAR*.98)*1.6),1.3); put(mus,14*BAR,bass(33,BAR*.9),.6); put(fx,14*BAR,ding(81,1.5),.35)
# ---- effects
def load(p): 
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout; return np.frombuffer(r,np.float32).astype(float)
roar=load('vo/roar.mp3'); roar/=np.abs(roar).max(); put(fx,.0,fade(roar[:int(1.5*SR)],.002,.5),.42)
put(fx,1.0,whoosh(1.3,400,5000),.55)
P=BEAT*2
for i in range(4): put(fx,C[1]+i*P+.56*P-.05,whoosh(.3),.6,-.1); put(fx,C[1]+i*P+.56*P+.27,pop(1+i*.08),.7,[-.3,.3,-.1,.2][i])
for i,b in enumerate((0,1,2,3,4,5.5)): put(fx,C[2]+b*BEAT,ding([69,72,76,81,84,88][i]),.42); put(fx,C[2]+b*BEAT-.02,whoosh(.18,1500,9000),.35)
for i in range(14): h=C[3]+BEAT*(1+i*.5); put(fx,h-.18,whoosh(.18),.3); put(fx,h,pop(.85+(i%4)*.12),.55,((i*5)%7-3)/7)
L=2*BAR/3
for i in range(3): put(fx,C[4]+i*L-.18,whoosh(.42,300,7000),.75)
put(fx,C[6]+1.45,pop(1.6),.4); put(fx,C[6]+.75,pop(2),.3)
# ---- voice
for i,t in {1:.1,2:C[1]+.02,3:C[2]+.02,4:C[3]+.02,5:C[4]+.02,6:X-.70,7:C[6]+.22}.items():
    v=load(f'vo/{i}.mp3'); v/=np.sqrt(np.mean(v[np.abs(v)>.02]**2)); put(vo,t,filt(v,90)*.17)
env=np.abs(vo).max(1); w=int(.05*SR); env=np.convolve(env,np.ones(w)/w,'same'); w=int(.12*SR); duck=1-.55*np.clip(np.convolve(np.clip(env/.05,0,1),np.ones(w)/w,'same'),0,1)
mix=mus*.36*duck[:,None]+fx*.40*(1-(1-duck)*.6)[:,None]+vo*1.75
mix=np.tanh(mix*1.05); e=int(.25*SR); mix[-e:]*=np.linspace(1,0,e)[:,None]; mix/=max(1,np.abs(mix).max()/.97)
def save(p,a):
    with wave.open(p,'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(a,-1,1)*32767).astype('<i2').tobytes())
save('mix.wav',mix)
r=lambda a:20*np.log10(np.sqrt(np.mean(a**2))+1e-9)
for i,t in enumerate(C[:-1]): 
    s=slice(int(t*SR),int(C[i+1]*SR)); m=env[s]>.03
    bg=(mus*.36*duck[:,None]+fx*.40*(1-(1-duck)*.6)[:,None])[s][m]; print(i+1,'mix %.1f dB'%r(mix[s]),'voice over backing %.1f dB'%(r((vo*1.75)[s][m])-r(bg)))
