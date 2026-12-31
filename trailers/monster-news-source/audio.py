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

def news(t0,t1,g=1):
    b=0
    while t0+b*.2<t1-.03:
        t=t0+b*.2; n=(45,45,57,45,48,45,55,52)[b%8]; put(mus,t,pluck(n,.22),.5*g); put(mus,t,hat,.09*g,-.3 if b%2 else .3)
        if b%4==0: put(mus,t,kick,.45*g)
        if b%8==4: put(mus,t,clap,.14*g)
        if b%16==0 and t1-t>.4: put(mus,t,pad((57,60,64),min(3.2,t1-t),1500),.35*g)
        b+=1
def sting(t,g=1):
    for i,n in enumerate((69,69,76)): put(mus,t+(0,.13,.26)[i],lead(n,.3),.42*g); put(mus,t+(0,.13,.26)[i],lead(n+12,.3),.25*g)
    put(mus,t+.26,pad((57,64,69,76),.8,4000),.9*g); put(mus,t,kick,.8*g); put(mus,t+.26,boom(.6),.4*g)
def wh(t): put(fx,t-.17,whoosh(.36,300,8000),.65); put(fx,t,ding(76,.4),.2)
sting(0,.55); news(.8,4.6); wh(4.65)
# live: cheerful tune over chaos
mel=(72,76,79,76,77,76,74,72)
for i in range(16): put(mus,4.75+i*.2,pluck(mel[i%8],.25),.42); put(mus,4.75+i*.2,hat,.07); (put(mus,4.75+i*.2,bass((36,43)[(i//4)%2],.18),.25) if i%2==0 else None)
for i,h in enumerate((5.15,5.75,6.35,6.95,7.45)): put(fx,h-.16,whoosh(.2),.3); put(fx,h,pop(.75+.1*(i%3)),.6,.4); put(fx,h,boom(.6),.42,.3); put(fx,h+.1,whistle(700+100*i,1900,.35),.06,.5)
put(fx,7.85,ding(64,.6),.3)
for i in range(6): put(mus,8.3+i*.36,pluck((45,46)[i%2],.3),.6+.05*i); 
for i in range(4): put(fx,8.5+i*.45,kick,.22+.05*i,-.4)
put(mus,10.4,pad((45,46,52),1.15,700),.8)
for t in(10.45,10.62,10.95,11.12): put(mus,t,kick,.55)
put(fx,11.55,boing(.5),.4); put(fx,11.55,pop(1.6),.4); put(fx,11.6,ding(84,.6),.25)
put(fx,12.34,boom(1.0),1.25); put(fx,12.34,fade(filt(noise(.3),100,4000)*np.exp(-T(.3)*5),.001,.05),.55)
# stand by: test tone and static
put(fx,12.55,fade(np.sin(2*np.pi*880*T(1.0)),.005,.02),.11); put(fx,12.55,fade(filt(noise(1.0),1500,9000),.01,.02),.05)
wh(13.6); news(13.6,16.85,.9)
for i,d in enumerate((.35,.8,1.25,1.7)): put(fx,13.6+d,ding((60,64,67,72)[i],.5),.38); put(fx,13.6+d,pop(1+i*.15),.25)
put(fx,16.0,boom(.9),.85); put(fx,16.0,whoosh(.35,400,8000),.5); put(fx,16.02,ding(84,.7),.3)
wh(16.9); muzak(17.0,20.0,.8)
for i in range(4): put(fx,17.6+i*.15,pop(1.7+i*.12),.25)
for i in range(16): t=20.02+i*.075; put(fx,t,whistle(1700-40*(i%5),700,.18),.05,(i%5-2)/3); put(fx,t+.2,bonk(),.34,(i%7-3)/4)
put(fx,20.02,boom(.8),.6)
wh(21.2); news(21.3,23.3,.7); put(mus,22.2,pad((45,46,52),1.85,800),.6); put(mus,23.3,riser(.75),.55)
put(fx,23.75,whoosh(.32,400,9000),.9); put(fx,24.05,boom(1.5),1.3); put(fx,24.05,fade(filt(noise(.9),100,3500)*np.exp(-T(.9)*4),.001,.1),.5); put(fx,24.1,whistle(500,2300,.6),.1)
groove(24.75,8,2); put(fx,24.75,boom(.8),.5); put(fx,25.35,pop(2),.3); put(fx,26.05,pop(1.6),.35)
put(mus,27.95,kick,.8); put(mus,27.95,pad((60,64,67,72),.7,3000)*np.exp(-T(.7)*3),1.0); put(fx,28.3,fade(filt(noise(.35),3000,9000)*np.exp(-T(.35)*5),.01,.1),.12); sting(29.4,.0); put(fx,29.68,ding(60,.3),.2)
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
