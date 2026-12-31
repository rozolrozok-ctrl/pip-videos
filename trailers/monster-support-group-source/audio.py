import numpy as np, subprocess, wave
SR=44100; BEAT=.4; BAR=1.6; TOT=30.0; N=int(TOT*SR)+1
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

from prep import VO,load
def ep(ms,d,g=1): t=T(d); return fade(sum(np.sin(2*np.pi*midi(m)*t+.8*np.sin(2*np.pi*midi(m)*t)*np.exp(-t*6)) for m in ms)*np.exp(-t*2.2)*.22*g,.006,.05)
def muzak(t0,t1,g=1):
    CC=[(65,69,72,76),(64,67,71,74),(62,65,69,72),(60,64,67,71)]; RR=[41,40,38,36]; ML=[(81,0),(79,.75),(76,1.5),(None,2),(79,2.5),(77,3),(74,3.5)]
    b=0; BT=.5
    while t0+b*BT<t1-.05:
        t=t0+b*BT; k=(b//4)%4; L=t1-t
        if b%4==0:
            for off,q in ((0,1),(.75,.7),(1.25,.7)): 
                if off<L: put(mus,t+off,ep(CC[k],min(.9,L-off)),.7*g)
            for m,o in ML:
                if m and o*BT<L: put(mus,t+o*BT,ding(m-(0,2,4,5)[k],min(.7,max(.1,L-o*BT))),.22*g,.2)
        put(mus,t,bass(RR[k]+(7 if b%4==2 else 0),min(.4,L)),.32*g) if b%2==0 else None
        put(mus,t,hat,.10*g,-.3); put(mus,t+.33,hat,.06*g,.3)
        if b%4==2: put(mus,t,clap,.09*g)
        b+=1
muzak(0,8.15)
# flashbacks
for i in range(5): put(fx,8.15+i*.035,ding(72+i*3,.6),.16,(-1)**i*.5)
for i in range(4): put(mus,8.3+i*.5,pluck((60,64,67,64)[i],.4),.4); put(mus,8.55+i*.5,hat,.1)
put(fx,8.95,whoosh(.25),.55); put(fx,9.12,bonk(),.9); put(fx,9.16,boing(.5),.25)
groove(10.3,3,1); put(fx,10.3,boom(.9),.6); put(fx,10.35,fade(filt(noise(.9),200,2600)*np.exp(-T(.9)*2),.01,.2),.25)
put(fx,11.12,whoosh(.4,400,8000),.9); put(fx,11.5,boom(1.2),1.1); put(fx,11.5,pop(.7),.7); put(fx,11.56,whistle(500,2400,.55),.12); put(fx,12.12,ding(96,.6),.4)
put(mus,12.3,pad((45,52,57),1.1,900),.7)
for i in range(4): put(mus,13.36+i*.12,pluck((50,51,50,51)[i],.2),.5)
put(fx,13.62,boing(.5),.35); put(fx,13.7,ding(88,.5),.4); put(fx,13.7,pop(1.4),.5)
# giant cries: tiny sad violin-ish lead
for i,(n,o) in enumerate(((76,0),(74,.5),(72,1.0),(71,1.5),(69,2.0))): put(mus,14.7+o,fade(filt(saw(midi(n),.55),300,3200)*(1+.25*np.sin(2*np.pi*6*T(.55))),.08,.12),.07)
put(mus,14.7,pad((57,60,64),2.5,800),.5)
put(mus,17.2,riser(.66),.45); put(fx,17.86,boom(1.6),1.15); put(fx,17.86,fade(filt(noise(1.4),80,1800)*np.exp(-T(1.4)*2.4),.001,.2),.55); put(mus,17.86,pad((45,52,57,60,64),.82,3500),.9)
muzak(19.5,21.95,.8)
put(fx,21.95,sweep(900,120,.3,9)*np.exp(-T(.3)*5),.18)
for t in(22.05,22.27): put(fx,t,fade(filt(noise(.03),2500,6000),.001),.35)
put(fx,22.5,boom(1.4),1.25); put(fx,22.5,fade(filt(noise(1.0),300,6000)*np.exp(-T(1.0)*4),.001,.1),.6)
for i in range(9): put(fx,22.62+i*.07+.02*(i%3),pop(.5+.13*(i%4)),.22,(i%5-2)/3)
for i,n in enumerate((72,76,79,84)): put(fx,22.85+i*.05,ding(n,.7),.25)
for i in range(9): put(mus,23.65+i*.1,snare(),.25); 
put(mus,23.65,riser(1.4),.55); put(fx,24.6,whoosh(.5,400,9000),1.0); put(fx,25.05,boom(1.5),1.3); put(fx,25.05,fade(filt(noise(.9),100,3500)*np.exp(-T(.9)*4),.001,.1),.5)
groove(25.7,8,2); put(fx,25.7,boom(.8),.5); put(fx,26.3,pop(2),.3); put(fx,27.0,pop(1.6),.35)
put(mus,28.9,kick,.6); put(fx,28.78,whistle(1600,600,.24),.1); put(fx,29.02,bonk(),1.0); put(fx,29.06,boing(.6),.3)
for n,t in VO.items():
    v=load(n); v=v/np.sqrt(np.mean(v[np.abs(v)>.02]**2)); sf=n in('gasp','scream'); al=n[:2]=='al'
    v=fade(filt(v,60 if n in('gi1','al3','go1','al2') else 90),.005,.02)
    put(fx if sf else vo,t,np.tanh(v*.62)*(1.0 if n=='scream' else .8 if sf else .17 if al else .27),1,{'al1':-.1,'al2':.4,'al3':.3}.get(n,0))
env=np.abs(vo).max(1); w=int(.05*SR); env=np.convolve(env,np.ones(w)/w,'same'); w=int(.12*SR); duck=1-.6*np.clip(np.convolve(np.clip(env/.05,0,1),np.ones(w)/w,'same'),0,1)
bk=mus*.36*duck[:,None]+fx*.42*(1-(1-duck)*.55)[:,None]; mix=np.tanh((bk+vo*1.75)*1.05); e=int(.1*SR); mix[-e:]*=np.linspace(1,0,e)[:,None]; mix/=max(1,np.abs(mix).max()/.97)
with wave.open('mix.wav','wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(mix,-1,1)*32767).astype('<i2').tobytes())
r=lambda a:20*np.log10(np.sqrt(np.mean(a**2))+1e-9)
for n,t in VO.items():
    if n in('gasp','scream'): continue
    s=slice(int(t*SR),int(t*SR)+len(load(n))); q=env[s]>.03; print(n,'%.1f'%(r((vo*1.75)[s][q])-r(bk[s][q])),end=' ')
