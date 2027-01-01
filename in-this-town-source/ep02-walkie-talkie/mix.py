import numpy as np,subprocess,json
SR=48000;W=[w['s'] for w in json.load(open('audio/w.json'))];E=62.8;n=int(E*SR)+SR
rng=np.random.default_rng(4)
def load(f,ar=SR):
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout;return np.frombuffer(b,np.float32).astype(float)
def put(b,x,t,g=1.):
    i=int(t*SR)
    if i<0:x=x[-i:];i=0
    m=min(len(x),len(b)-i)
    if m>0:b[i:i+m]+=x[:m]*g
T=lambda d:np.arange(int(d*SR))/SR
def env(x,a=.005,r=.05):
    k=len(x);e=np.ones(k);p=min(int(a*SR),k);q=min(int(r*SR),k);e[:p]=np.linspace(0,1,p);e[-q:]*=np.linspace(1,0,q);return x*e
def filt(x,lo=None,hi=None):
    X=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR)
    if lo:X*=1/(1+(lo/np.maximum(f,1))**4)
    if hi:X*=1/(1+(f/hi)**4)
    return np.fft.irfft(X,len(x))
def whoosh(d,lo=300,hi=3500,peak=.5,up=True):
    x=rng.standard_normal(int(d*SR));t=np.linspace(0,1,len(x));a=filt(x,lo,lo*4);b=filt(x,hi/3,hi);k=t if up else 1-t
    e=np.where(t<peak,(t/peak)**2,((1-t)/(1-peak))**1.6);y=(a*(1-k)+b*k)*e;return y/np.abs(y).max()
def sweep(f0,f1,d,curve=1.,shape='sin'):
    t=T(d);u=(t/d)**curve;f=f0*(f1/f0)**u;ph=2*np.pi*np.cumsum(f)/SR;return np.sin(ph) if shape=='sin' else np.tanh(3*np.sin(ph))
def thud(f=90,d=.35,n_=.3):
    t=T(d);return np.sin(2*np.pi*(f*t+18*(1-np.exp(-t*30))))*np.exp(-t*12)+n_*filt(rng.standard_normal(len(t)),None,900)*np.exp(-t*30)
def pop(f=700,d=.09):
    t=T(d);return np.sin(2*np.pi*np.cumsum(f*(1+1.2*t/d))/SR)*np.exp(-t*35)
def tick(f=2200):
    t=T(.05);return (np.sin(2*np.pi*f*t)+.5*filt(rng.standard_normal(len(t)),2000))*np.exp(-t*120)
def ding(f,d=1.2):
    t=T(d);return sum(a*np.sin(2*np.pi*f*m*t)*np.exp(-t*k) for m,a,k in((1,1,4),(2.76,.4,7),(5.4,.2,12)))
S=np.zeros(n);w=lambda i:W[i];RP=json.load(open('audio/meta.json'))['reply']
def clip(f):
    x=load(f'audio/{f}.mp3');return x/np.abs(x).max()
def static(d,lo=900,hi=5200,crack=1.):
    k=int(d*SR);x=filt(rng.standard_normal(k),lo,hi);x/=np.abs(x).max();a=.55+.45*np.interp(np.arange(k),np.arange(0,k+2400,2400),rng.random(k//2400+2)[:len(np.arange(0,k+2400,2400))]);c=np.zeros(k)
    for p in rng.integers(0,max(1,k-400),int(d*14*crack)):c[p:p+200]+=rng.standard_normal(200)*np.exp(-np.arange(200)/40)*.9
    return env(np.tanh(x*a*1.6+c),.01,.04)
click=lambda f=1700:np.concatenate([tick(f),np.zeros(int(.03*SR)),tick(f*.7)*.6])
beep=lambda f=1250,d=.11:env(np.sin(2*np.pi*f*T(d))+.3*np.sin(4*np.pi*f*T(d)),.004,.02)
def on(t,g=.2):put(S,click(),t,g);put(S,static(.16),t+.03,g*.45)
cheer,laugh,sea,rainy=map(clip,('cheer','laugh','sea','rainy'));bo=clip('boing')
def fit(x,d,f=.12):
    x=x[:int(d*SR)].copy();q=int(f*SR);x[-q:]*=np.linspace(1,0,q);return x
# 1 party
put(S,fit(cheer,w(7)-.02),0,.3);put(S,whoosh(.8,300,4000,.3),0,.16)
put(S,whoosh(.3,900,6000,.4),w(6)+.02,.22)
t=T(.42);put(S,filt(rng.standard_normal(len(t)),300,2200)*(.5+.5*np.sign(np.sin(2*np.pi*16*t)))*np.linspace(.3,1,len(t)),w(10)-.52,.10)
G=w(10)-.1;put(S,pop(420,.16),G,.4);put(S,thud(95,.3),G,.35);put(S,whoosh(.5,500,6000,.25),G-.05,.3)
for k_,f in enumerate((784,988,1175,1568,1976)):put(S,ding(f,1.1),G+.06+k_*.06,.06)
on(w(11)+.05,.22);put(S,whoosh(.35,300,3500,.5),w(15)-.2,.22);put(S,sweep(180,70,1.3,.7)*np.hanning(int(1.3*SR)),w(15)-.05,.22);put(S,static(.5),w(18),.05)
# 2 others
put(S,pop(700),w(20)-.04,.28);put(S,beep(1400),w(22),.07);put(S,beep(1050),w(22)+.13,.07);put(S,static(.25),w(24)-.02,.06)
put(S,whoosh(.25,400,4000,.5),w(25)-.12,.18)
for q in range(4):
    for z in range(3):put(S,beep(1900,.06),w(25)+.02+q*.28+z*.075,.05)
put(S,thud(70,.4,.3),w(30)-.1,.35);put(S,beep(880,.22),w(30)-.08,.09);put(S,beep(880,.22),w(30)+.28,.09)
put(S,fit(sea,w(37)-w(32)+.1,.2),w(32)-.05,.24);put(S,whoosh(.3,300,3500,.5),w(32)-.15,.2)
x=sweep(900,1500,.16)*np.exp(-T(.16)*8);put(S,x,w(36)+.3,.08);put(S,x,w(36)+.47,.07)
for q in range(30):put(S,ding(2100+(q*397)%900,.28),w(38)+.32+q*.05,.035)
put(S,pop(900),w(41)-.1,.3)
for q in range(6):put(S,thud(150,.09,.6),w(47)-.45+q*.12,.10)
put(S,pop(520,.12),w(48),.25);put(S,ding(1568,.7),w(48)+.03,.07);put(S,ding(2093,.9),w(48)+.16,.07)
put(S,sweep(620,420,.5)*np.hanning(int(.5*SR))*(1+.5*np.sin(2*np.pi*11*T(.5))),w(51)+.05,.10)
# 3 me
put(S,cheer,w(52)-.1,.26);put(S,pop(300,.14),w(55)-.02,.35)
for q,f in enumerate((988,1319,1568)):put(S,ding(f,.8),w(55)+q*.06,.06)
put(S,whoosh(.25,400,4000,.5),w(56)-.14,.16);on(w(58)+.1,.42)
put(S,click(1300),w(64)-.06,.22);put(S,static(w(67)-.1-w(65)),w(65)-.06,.15)
put(S,whoosh(.35,300,5000,.45),w(67)-.2,.24);put(S,static(w(73)-w(67)-.25),w(67)+.1,.07);put(S,whoosh(1.0,200,900,.5),w(67),.10)
put(S,whoosh(.3,300,5000,.45),w(73)-.18,.2);put(S,fit(np.tile(rainy,2),w(79)-w(73)),w(73)-.05,.24);put(S,thud(48,.9,1.),w(77)-.08,.4);put(S,static(.5),w(77),.06)
put(S,whoosh(.3,300,5000,.45),w(79)-.18,.2)
for q in range(9):put(S,pop(380+(q*173)%520,.07),w(79)+.1+q*.15,.10)
put(S,static(.4),w(84),.06);put(S,pop(260,.14),w(85)-.02,.3)
put(S,laugh,w(86)+.05,.34);put(S,thud(85,.35),w(90)-.06,.3);put(S,sweep(420,200,.55)*np.hanning(int(.55*SR)),w(90)+.05,.09)
put(S,thud(160,.14,.7),w(93)+.1,.2)
for q in range(4):put(S,thud(120,.1,.6),w(95)+.05+q*.24,.10*(1-q*.15))
# 4 nights
on(w(105)+.1,.4)
for q in(0,1,2):put(S,whoosh(.28,400,3500,.5),w(108)-.16+q*(w(114)-w(108))/3,.13)
on(w(114)-.02,.16);put(S,click(900),w(119)+.68,.34)
# 5 girl
put(S,whoosh(.35,300,4500,.5),w(120)-.18,.2);a=w(123)-.05;put(S,sweep(300,780,.45)*np.hanning(int(.45*SR)),a,.10);put(S,thud(100,.25,.6),a+.5,.32);put(S,bo,a+.5,.10)
put(S,pop(760),w(136)-.05,.14);put(S,thud(190,.1,.6),w(139),.2)
for q in(0,.28):
    for z in range(5):put(S,tick(2600+300*z),w(140)+q+z*.022,.17)
put(S,static(.9),w(141),.07)
for q in range(3):put(S,click(1100),w(145)+.1+q*.22,.17)
t=T(.26);bz=env(np.tanh(4*np.sin(2*np.pi*135*t))*np.exp(-t*5));put(S,bz,w(147)-.05,.13)
# 6 hospital
put(S,whoosh(.5,250,2500,.5),w(156)-.28,.16)
for q in range(5):put(S,beep(990,.09),w(156)+.1+q*.72,.035)
on(w(168)-.15,.2);put(S,static(.7),w(168)-.05,.05)
for q,f in enumerate((1047,1319,1568)):put(S,ding(f,1.2),w(173)+q*.09,.035)
put(S,whoosh(.35,300,4000,.5),w(174)-.2,.16)
NX=w(182)+.42;put(S,thud(44,.9,.5),NX,.55);put(S,sweep(900,90,.8,.6)*np.exp(-T(.8)*2),NX,.10)
t=NX+.55
while t<w(192)-.2:put(S,thud(52,.16,.1),t,.42);put(S,thud(46,.18,.1),t+.17,.32);t+=.66
on(w(194)+.18,.45)
# 7 the answer
VX=load('audio/voice.wav');VX=VX/np.abs(VX).max();a_,b_=int((w(199)-.03)*SR),int((json.load(open('audio/w.json'))[201]['e']+.05)*SR);r=filt(VX[a_:b_],520,2700);r=np.tanh(r/np.abs(r).max()*2.6);r=filt(r,450,3000);r/=np.abs(r).max();RV=np.zeros(n)
put(RV,env(r,.01,.05),RP,.42);put(S,click(),RP-.16,.3);put(S,static(len(r)/SR+.25),RP-.12,.065);put(S,beep(1250,.09),RP+len(r)/SR+.06,.06)
put(S,sweep(200,90,.5)*np.hanning(int(.5*SR)),RP+.78,.16)
for q,f in enumerate((1047,1319,1568,2093)):put(S,ding(f,1.5),w(207)+q*.08,.04)
# 8 fixed
for q in range(4):put(S,filt(rng.standard_normal(int(.05*SR)),1500,6000)*np.exp(-T(.05)*50),w(209)+.02+q*.14,.16)
H=w(211)+.12;x=filt(rng.standard_normal(int(.16*SR)),500,4000)*np.exp(-T(.16)*38);put(S,x/np.abs(x).max(),H,.5)
for q,f in enumerate((1319,1568,2093,2637)):put(S,ding(f,.9),H+.03+q*.05,.06)
put(S,whoosh(.3,300,4000,.5),w(212)-.18,.18)
bl=np.zeros(int((E-w(212)-.1)*SR));tt=0;q=0
while tt<len(bl)/SR-.13:
    d=.085+.05*((q*7)%5)/5;f=330+((q*83)%7)*34;t=T(d);y=np.sign(np.sin(2*np.pi*np.cumsum(f*(1+.15*np.sin(np.pi*t/d)))/SR));y=filt(y,500+((q*5)%4)*220,2400);y*=np.hanning(len(y));p=int(tt*SR);bl[p:p+len(y)]+=y/np.abs(y).max();tt+=d+.03+(.1 if q%6==5 else 0);q+=1
put(S,env(filt(bl,500,3000),.02,.15),w(212)+.05,.085);put(S,static(E-w(212)-.2),w(212)+.05,.025)
# ---------- music: mallet and bass, tension pulse during the rescue ----------
M=np.zeros(n);hz=lambda m:440*2**((m-69)/12)
def mal(m,d=.6,b=1.):
    t=T(d);f=hz(m);return (np.sin(2*np.pi*f*t)*np.exp(-t*7)+.35*b*np.sin(2*np.pi*f*4*t)*np.exp(-t*22)+.15*np.sin(2*np.pi*f*2*t)*np.exp(-t*9))*(1-np.exp(-t*900))
def bass(m,d=.35):
    t=T(d);f=hz(m);return env((np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t))*np.exp(-t*4),.004,.04)
def pad(ms,d):
    t=T(d);x=sum(np.sin(2*np.pi*hz(m)*t+i)+.5*np.sin(2*np.pi*hz(m)*1.004*t) for i,m in enumerate(ms));return env(x/len(ms),min(.4,d/3),min(.5,d/3))
kick=lambda:np.sin(2*np.pi*(48*T(.22)+7*(1-np.exp(-T(.22)*40))))*np.exp(-T(.22)*14)
hat=lambda:filt(rng.standard_normal(int(.05*SR)),6000)*np.exp(-T(.05)*90)
def section(a,b,step,chords,kind):
    i=0;t=a
    while t<b-.02:
        c=chords[(i//8)%len(chords)];r=c[0]
        if kind=='play':
            p=[0,None,1,2,None,1,2,None][i%8]
            if p is not None:put(M,mal(c[1+p]+12),t,.2)
            if i%4==0:put(M,bass(r,.4),t,.3)
            if i%8==6:put(M,bass(r+7,.2),t,.2)
        if kind=='skip':
            put(M,mal(c[1+[0,1,2,1][i%4]]+12,.4),t,.17)
            if i%2==0:put(M,bass(r,.2),t,.24)
        if kind=='tense':
            if i%2==0:put(M,mal(c[1+(i//2)%3],.5),t,.1)
            if i%4==0:put(M,bass(r,.5),t,.24)
        if kind=='drive':
            put(M,bass(r,.13),t,.24 if i%4 else .32);put(M,mal(c[1+[0,2,1,2][i%4]]+12,.25),t,.11)
            if i%4==0:put(M,kick(),t,.42)
            if i%2:put(M,hat(),t,.05)
        if i%8==0 and kind!='skip':put(M,pad(c[1:],min(step*8+.3,b-t+.2)),t,.1)
        i+=1;t+=step
Am=(45,57,60,64);F=(41,57,60,65);Dm=(38,57,62,65);Ee=(40,56,59,64);C_=(48,60,64,67);G=(43,59,62,67)
def lull(a,b,step,chords,g=1.):
    i=0;t=a
    while t<b-.02:
        c=chords[(i//6)%len(chords)];p=[1,2,3,2,3,2][i%6];put(M,mal(c[p]+12,1.1,.5),t,.17*g)
        if i%6==0:put(M,pad(c[1:],min(step*6+.5,b-t+.4)),t,.17*g);put(M,bass(c[0],.7),t,.16*g)
        i+=1;t+=step
section(0,w(44)-.1,.15,[C_,G,Am,F],'play');section(w(44),w(56)-.1,.1455,[F,C_,G],'skip')
section(w(56),w(64)-.08,.16,[Dm,G],'tense')
section(w(67)-.05,w(85)-.08,.1455,[Am,F,Dm,Ee],'skip')
lull(w(86),w(98)-.15,.27,[Am,F],.8);lull(w(98),w(120)-.1,.25,[C_,Am,F,G],1.15)
section(w(120),w(156)-.15,.16,[F,C_,Dm,G],'play')
lull(w(156),w(174)-.1,.27,[Am,F,C_,G],1.05)
section(w(174),w(182)-.05,.1455,[F,C_,G],'skip')
put(M,pad((33,45,52),w(199)-w(182)-.8),w(182)+.5,.22)
put(M,pad((60,64,67,72),w(209)-RP-.9),RP+.95,.30);lull(w(202),w(209)-.1,.2,[F,G],1.2)
section(w(209),E-.35,.13,[C_,G,Am,F],'play');put(M,mal(84,.6),E-.3,.14)
# ---------- mix ----------
V=np.zeros(n);v=load('audio/voice.wav');v/=np.abs(v).max();put(V,v,0)
def follow(x,ms):
    k=int(ms*SR/1000);return np.sqrt(np.convolve(x*x,np.ones(k)/k,'same'))
e=follow(V,40);g=np.minimum(1,(.16/np.maximum(e,1e-4))**.35);V=V*np.where(e>.02,g,1);V=V/np.abs(V).max()
d=follow(V,120);d=d/d.max();duck=1-.5*np.clip(d*2.2,0,1)
A=np.zeros(n);c=load('audio/crickets.mp3');c/=np.abs(c).max();t=0;L=len(c);f=int(.5*SR);c2=c.copy();c2[:f]*=np.linspace(0,1,f);c2[-f:]*=np.linspace(1,0,f)
for a0,b0 in((w(25),w(32)),(w(98),w(120)),(w(212),E)):
    d_=b0-a0;y=np.tile(c,int(np.ceil(d_/(L/SR)))+1)[:int(d_*SR)];put(A,env(y,.2,.2),a0,.10)
V=V+RV*.0
mix=V*.9+RV*1.0+S*.5*(1-.4*np.clip(d*2.2,0,1))+M*.44*duck+A
mix=mix[:int(E*SR)];q=int(.12*SR);mix[-q:]*=np.linspace(1,0,q);mix=np.tanh(mix*.9)
rest=S*.5*(1-.4*np.clip(d*2.2,0,1))+M*.44*duck+A;R0=W+[E]
db=lambda x:20*np.log10(np.sqrt(np.mean(x**2))+1e-9)
e_=[q['e'] for q in json.load(open('audio/w.json'))]
for a0 in range(0,213,18):
    b0=min(a0+17,212);mk=np.zeros(n,bool)
    for i_ in range(a0,b0+1):mk[int(W[i_]*SR):int(e_[i_]*SR)]=1
    print(f'words {a0}-{b0}: voice over rest',round(db((V*.9)[mk])-db(rest[mk]),1),'dB')
i0,i1=int(RP*SR),int((RP+1)*SR);print('radio answer over rest',round(db(RV[i0:i1])-db(rest[i0:i1]),1),'dB; answer vs voice',round(db(RV[i0:i1])-db((V*.9)[int(w(199)*SR):int(w(202)*SR)]),1))
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af','loudnorm=I=-14:TP=-1.5:LRA=9','-ar','48000','-ac','2','audio/mix.wav'],stdin=subprocess.PIPE);p.communicate(mix.astype(np.float32).tobytes())
