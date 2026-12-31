import numpy as np, subprocess, wave
SR=44100; BEAT=.4; BAR=1.6; TOT=33.6; N=int(TOT*SR)+1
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

import json
def pluck(m,d=.3,g=1): t=T(d); f=midi(m); return fade((np.sin(2*np.pi*f*t)+.4*np.sin(4*np.pi*f*t)*np.exp(-t*20)+.2*np.sin(6*np.pi*f*t)*np.exp(-t*30))*np.exp(-t*13),.002)*g
def boing(d=.7): t=T(d); f=210+150*np.exp(-t*3)*np.sin(2*np.pi*13*t); return fade(np.sin(2*np.pi*np.cumsum(f)/SR+1.5*np.sin(2*np.pi*np.cumsum(f)/SR))*np.exp(-t*5),.002)
def bonk(): t=T(.3); return fade((np.sin(2*np.pi*430*t)+.7*np.sin(2*np.pi*690*t))*np.exp(-t*26)+.6*sweep(260,120,.3,20)*np.exp(-t*16),.001)
def whistle(f0,f1,d): t=T(d)/d; f=f0*(f1/f0)**t; return fade(np.sin(2*np.pi*np.cumsum(f*(1+.012*np.sin(2*np.pi*7*T(d))))/SR),.02,.05)
def snare(): t=T(.16); return fade(filt(noise(.16),700,8000)*np.exp(-t*26)+.5*sweep(260,170,.16)*np.exp(-t*30),.001)
def gulp(): t=T(.22); return fade(np.sin(2*np.pi*np.cumsum(170+260*np.sin(np.pi*t/.22)**2)/SR)*np.sin(np.pi*t/.22),.005)
def bus(b,t,s,g,p=0): put(b,t,s,g,p)
CH=[(60,64,67),(57,60,64),(65,69,72),(67,71,74)]; RT=[36,33,41,43]
def groove(t0,beats,lv,off=0):
    for b in range(beats):
        t=t0+b*BEAT; k=((b+off)//4)%4; ch,rt=CH[k],RT[k]
        put(mus,t,kick,.95)
        if (b+off)%2: put(mus,t,clap,.45)
        put(mus,t+BEAT/2,ohat,.16,.2); put(mus,t+BEAT*.75,hat,.12,-.2); put(mus,t+BEAT*.25,hat,.1,-.2)
        put(mus,t,bass(rt,BEAT*.3),.4); put(mus,t+BEAT/2,bass(rt+12,BEAT*.4),.4)
        if (b+off)%4==0: put(mus,t,pad(ch,min(BAR,(beats-b)*BEAT)),.5)
        hook=[[12,None,7,12],[16,None,12,None],[14,12,None,7],[12,None,None,None]][(b+off)%4]
        for i,n in enumerate(hook):
            if lv and n is not None: put(mus,t+i*BEAT/4,lead(ch[0]+n+(12 if lv>1 else 0),.24),.3,.15)
            if lv>1 and n is not None: put(mus,t+i*BEAT/4,lead(ch[0]+n,.24),.2,-.2)
# 0-6.4 sneaky comedy
sn=[45,None,52,None,51,None,52,48, 45,None,52,None,57,56,None,52]
for i in range(32):
    t=i*.2
    if 5.5<t<6.2: continue
    n=sn[i%16]
    if n: put(mus,t,pluck(n,.35),.75); put(mus,t,pluck(n+12,.2),.28,.3)
    if i%2: put(mus,t,hat,.12,-.3)
    if i%8==4: put(mus,t,clap,.12)
put(fx,4.8,whoosh(.35,300,2500),.35); put(fx,5.27,whoosh(.33),.75); put(fx,5.6,bonk(),1.0); put(fx,5.66,boing(),.45); put(mus,5.6,kick,.6); put(fx,6.15,bonk(),.25,-.4)
# 6.4-8.6 sad, then determined
rain=filt(noise(2.3),2500,9000); put(fx,6.4,fade(rain,.1,.15),.045)
for i,n in enumerate([72,71,69,64,None,69,68,64]):
    if n: put(mus,6.6+i*.25,ding(n,.8),.26); 
put(mus,6.4,pad((45,52,60),2.2,900),.6); put(fx,8.6,boom(.8),.5); put(fx,8.6,whoosh(.3),.5)
for i in range(8): put(mus,8.8+i*.1,snare(),.12+.035*i)
groove(9.6,11,1); 
for h,p in ((10,1),(10.4,1.12),(10.8,1.25)): put(fx,h-.15,whoosh(.2),.5); put(fx,h,pop(p),.8,(p-1)*1.5)
for i,n in enumerate((72,76,79,84)): put(fx,11.5+i*.05,ding(n,.8),.3)
for t,n in ((12,72),(12.6,79),(13.2,84)): put(fx,t-.05,whoosh(.2,1500,9000),.45); put(fx,t,ding(n),.45); put(fx,t+.04,ding(n+7),.25); put(fx,t,boom(.5),.3)
# 14-15.2 suspense
for i in range(24): put(mus,14+i*.05,snare(),.05+.012*i)
put(mus,14,riser(1.2),.6); put(mus,14,pad((41,48,53),1.2,500),.8)
for t in(14,14.4,14.8): put(mus,t,kick,.9)
put(fx,15.2,boom(1.5),1.0); put(fx,15.2,fade(filt(noise(1.5),200,2600)*np.exp(-T(1.5)*1.6),.01,.2),.3)
groove(15.2,14,2)
for i,h in enumerate((17.2,18.0,19.2,20.0)): put(fx,h-.16,whoosh(.2),.55); put(fx,h,pop(.8-.08*i),.85); put(fx,h,boom(.5),.35+.08*i)
for t in(17.6,18.4): put(fx,t-.15,whoosh(.32,300,8000),.5)
# 20.8 rebirth
put(mus,20.8,pad((41,48,53),2,700),.8); put(mus,20.8,riser(2.0),.42)
for i in range(5): put(mus,20.8+i*.4,kick,.5+.09*i)
put(fx,22.8,boom(1.6),1.0); put(mus,22.8,pad((60,64,67,72,76),1.25,4500),.9); groove(22.8,3,2)
for i,m in enumerate((72,76,79,84,88,91,96)): put(fx,22.85+i*.06,ding(m,1),.24,(-1)**i*.4)
# 24-27.2 showdown
put(fx,24.0,whistle(1500,500,.3),.12); put(fx,24.3,boom(1.1),.9); put(mus,24.3,pad((38,45,50),3.0,650),.9)
for i in range(6): put(mus,24.8+i*.4,pluck((62,62,65,62,61,62)[i],.5),.5); put(mus,24.8+i*.4,hat,.18)
put(fx,25.95,gulp(),.55)
put(mus,27.2,riser(.8),.8)
for i in range(8): put(mus,27.2+i*.1,snare(),.1+.03*i)
put(fx,27.5,whoosh(.5,400,9000),.9)
put(fx,28.0,boom(1.8),1.25); put(fx,28.0,fade(filt(noise(1.0),100,3500)*np.exp(-T(1.0)*4),.001,.1),.5); put(fx,28.08,whistle(500,2600,.72),.13); put(fx,28.86,ding(96,1.3),.6); put(fx,28.92,ding(103,1.1),.3)
for i,n in enumerate((60,64,67,72)): put(mus,29.2+i*.1,lead(n+12,.2),.25)
# 29.6 end card
put(fx,29.6,boom(.8),.6); groove(29.6,8,2); put(fx,30.3,pop(2),.35); put(fx,31.1,pop(1.6),.4)
put(mus,32.8,kick,.95); put(mus,32.8,pad((60,64,67,72),.8,3800)*np.exp(-T(.8)*2),1.3); put(mus,32.8,bass(36,.75),.6); put(fx,32.8,ding(84,.8),.4)
def load(p): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(float)
PL=json.load(open('data.json'))['vo']
for n,t in PL.items():
    v=load(f'vo/{n}d.wav' if n[0]=='m' else f'vo/{n}.mp3'); v=v/np.sqrt(np.mean(v[np.abs(v)>.02]**2)); 
    if t<0: v=v[int(-t*SR):]; t=0
    v=fade(filt(v,60 if n[0]=='m' else 90),.005,.01); put(vo,t,np.tanh(v*.62)*.27*(1.08 if n[0]=='m' else 1))
env=np.abs(vo).max(1); w=int(.05*SR); env=np.convolve(env,np.ones(w)/w,'same'); w=int(.12*SR); duck=1-.6*np.clip(np.convolve(np.clip(env/.05,0,1),np.ones(w)/w,'same'),0,1)
bk=mus*.36*duck[:,None]+fx*.42*(1-(1-duck)*.55)[:,None]; mix=np.tanh((bk+vo*1.75)*1.05); e=int(.12*SR); mix[-e:]*=np.linspace(1,0,e)[:,None]; mix/=max(1,np.abs(mix).max()/.97)
with wave.open('mix.wav','wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(mix,-1,1)*32767).astype('<i2').tobytes())
r=lambda a:20*np.log10(np.sqrt(np.mean(a**2))+1e-9)
for n,t in PL.items():
    s=slice(int(max(t,0)*SR),int((t+2.4)*SR)); q=env[s]>.03; print(n,'voice over backing %.1f dB'%(r((vo*1.75)[s][q])-r(bk[s][q])))
