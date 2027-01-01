import numpy as np,subprocess,json
SR=48000;W=[w['s'] for w in json.load(open('audio/words.json'))];E=54.9;n=int(E*SR)+SR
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
S=np.zeros(n);w=lambda i:W[i]
G0=w(5)-.03
put(S,sweep(220,38,.9,.5)*np.exp(-T(.9)*3),G0,.55);put(S,env(whoosh(.9,500,6000,.25)),G0-.1,.22)
for k,f in enumerate((880,1109,1319,1760,2217)):put(S,ding(f,1.0),G0+.05+k*.06,.035)
bell=load('audio/bell.mp3');bell/=np.abs(bell).max()
put(S,bell,w(12)-.02,.42);put(S,bell,w(64),.5);put(S,tick(1500),w(12)-.05,.3);put(S,tick(1500),w(64)-.03,.3)
put(S,whoosh(.5,300,5000,.3),w(15)-.05,.4);put(S,thud(70,.5,.8),w(15)-.02,.35)
t=T(.28);put(S,env(np.tanh(4*np.sin(2*np.pi*130*t)+2*np.sin(2*np.pi*139*t))*np.exp(-t*5)),w(18),.14);put(S,thud(110,.25),w(18),.3)
put(S,sweep(300,520,.9)*np.hanning(int(.9*SR)),w(20),.05)
put(S,sweep(420,760,1.3)*np.hanning(int(1.3*SR))*(1+.3*np.sin(2*np.pi*7*T(1.3))),w(27),.05)
x=filt(rng.standard_normal(int(.3*SR)),300,2500)*np.exp(-T(.3)*16);put(S,x/np.abs(x).max(),w(30)+.06,.38);put(S,pop(260,.12),w(30)+.07,.3)
bo=load('audio/boing.mp3');bo/=np.abs(bo).max();T0=w(38)+.02
put(S,bo[:int(.45*SR)],T0-.52,.3);put(S,bo,T0,.42);put(S,sweep(260,900,1.1)*np.exp(-T(1.1)*1.2),T0+.08,.07)
rp=load('audio/rope.mp3');rp/=np.abs(rp).max()
put(S,rp,w(48)+.02,.5);put(S,thud(120,.25),w(48)+.05,.3)
k=int(np.ceil(11.65*5.4/np.pi))
while k*np.pi/5.4<14.95:
    tt=k*np.pi/5.4;put(S,filt(rng.standard_normal(int(.06*SR)),500,3500)*np.exp(-T(.06)*60),tt,.16);put(S,pop(420+60*(k%2),.06),tt,.07);k+=1
put(S,whoosh(.35,400,4000,.5),w(60)-.1,.22);put(S,tick(900),w(61)+.05,.25);put(S,thud(85,.3),w(60)+.24,.3)
put(S,whoosh(1.4,120,900,.8),w(67)-.1,.25);put(S,sweep(500,180,1.0,.6)*np.exp(-T(1.)*2),w(67)-.05,.06)
put(S,sweep(300,760,1.15)*np.hanning(int(1.15*SR)),w(75),.07)
put(S,whoosh(.3,500,4000,.6),w(83)-.05,.25);put(S,pop(900),w(85),.3)
put(S,env(whoosh(1.1,150,5000,.93)),w(102)-.1,.42);put(S,sweep(900,240,1.0,1.4)*np.linspace(.2,1,int(1.*SR)),w(102)-.02,.07);put(S,thud(60,.5,.9),w(106)-.07,.5)
put(S,whoosh(.55,300,5000,.25),w(108)-.02,.42);put(S,thud(100,.25,.9),w(108),.3)
x=whoosh(1.9,200,1600,.35);put(S,x,w(109)-.1,.2)
put(S,rp,w(117)+.06,.62);put(S,thud(80,.4),w(117)+.1,.45)
put(S,sweep(500,1000,.3)*np.hanning(int(.3*SR)),w(119),.1);put(S,pop(1000),w(120)+.05,.2)
for q in range(4):put(S,whoosh(.26,400,2600,.5),w(122)+.1+q*.29,.13)
put(S,pop(800),w(135),.16)
for q,f in enumerate((1568,2093,2637)):put(S,ding(f,.9),w(137)+.1+q*.05,.06)
put(S,whoosh(.25,400,4000,.5),w(137)-.1,.2);put(S,whoosh(.3,300,2500,.5),w(142),.12)
put(S,whoosh(.55,300,6000,.22),w(148)-.02,.5);put(S,thud(130,.2),w(148)+.04,.25);put(S,whoosh(.8,500,2500,.2),w(152)-.05,.15)
put(S,whoosh(.4,300,3000,.4),w(159)-.1,.18)
put(S,sweep(420,980,.4)*np.hanning(int(.4*SR)),w(162),.14);put(S,sweep(900,360,.5)*np.hanning(int(.5*SR)),w(167),.14)
put(S,thud(140,.2,.6),w(172)-.02,.26)
for q,f in enumerate((1047,1319,1568,2093)):put(S,ding(f,1.1),w(172)+.02+q*.055,.05)
tt=w(173);q=0
while tt<w(185):
    x=filt(rng.standard_normal(int(.16*SR)),350,1800)*np.hanning(int(.16*SR));put(S,x/np.abs(x).max(),tt,.14);tt+=np.pi/9;q+=1
for q in range(5):put(S,tick(2300 if q%2 else 1800),w(182)+q*.5,.34)
put(S,pop(1100),w(182),.2);put(S,pop(1300),w(184),.25)
put(S,filt(rng.standard_normal(int(.2*SR)),300,2500)*np.exp(-T(.2)*25),w(187)+.04,.22);put(S,thud(110,.25),w(187)+.05,.3)
put(S,tick(1400),w(192),.5);put(S,bell,w(192)+.02,.28)
GB=w(193);put(S,sweep(60,240,.35)*np.linspace(0,1,int(.35*SR)),GB-.3,.2);put(S,sweep(260,40,.5,.5)*np.exp(-T(.5)*3),GB,.45)
th=load('audio/thuds.mp3');th/=np.abs(th).max();on=np.argmax(np.abs(th)>.3)/SR
put(S,th,GB+.55-on,.55);put(S,thud(55,.6,.6),GB+.55,.5);put(S,bo,GB+.7,.2)
put(S,pop(850),w(197)+.02,.22);IM=w(202)+.06
put(S,env(sweep(1900,520,IM-w(200)+.05,1.3)*(1+.08*np.sin(2*np.pi*9*T(IM-w(200)+.05))),.1,.02),w(200)-.05,.085)
cr=load('audio/crash.mp3');cr/=np.abs(cr).max();on=np.argmax(np.abs(cr)>.3)/SR;put(S,cr,IM-on,.62);put(S,thud(50,.6,.5),IM,.5)
M0=w(205)+.42;put(S,bo,M0-.02,.28);put(S,pop(500,.12),M0,.3)
for q in range(7):put(S,filt(rng.standard_normal(int(.05*SR)),600,3500)*np.exp(-T(.05)*70),w(205)+2.3+q*.085,.16*(1-q*.08))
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
section(0,w(49)-.15,.1625,[Am,F,Dm,Ee],'play');section(w(49),w(62)-.1,.1455,[C_,F,G],'skip')
section(w(67),w(106)-.1,.18,[Dm,Am,F,Ee],'tense');section(w(106),w(122)-.1,.125,[Am,F,Dm,Ee],'drive');section(w(122),w(138)-.1,.18,[Dm,F],'tense')
section(w(138),w(168)-.12,.125,[Am,F,Dm,Ee],'drive')
put(M,pad((60,64,67,72),1.9),w(168),.24)
for q,m in enumerate((60,64,67,72,76)):put(M,mal(m+12,.8),w(171)+q*.11,.13)
section(w(173),w(190)-.1,.117,[Am,F,Dm,Ee],'drive')
for a,m in((w(196),60),(w(196)+.18,64),(w(197)+.05,67)):put(M,mal(m+12,.5),a,.18)
e0=w(205)+.5
for q,m in enumerate((55,54,53,52)):put(M,mal(m+12,.35),e0+q*.2,.2);put(M,bass(m-12,.16),e0+q*.2,.24)
put(M,bass(36,.5),e0+2.32,.3);put(M,mal(72,.6),e0+2.32,.16)
# ---------- mix ----------
V=np.zeros(n);v=load('audio/voice.wav');v/=np.abs(v).max();put(V,v,0)
def follow(x,ms):
    k=int(ms*SR/1000);return np.sqrt(np.convolve(x*x,np.ones(k)/k,'same'))
e=follow(V,40);g=np.minimum(1,(.16/np.maximum(e,1e-4))**.35);V=V*np.where(e>.02,g,1);V=V/np.abs(V).max()
d=follow(V,120);d=d/d.max();duck=1-.5*np.clip(d*2.2,0,1)
A=np.zeros(n);c=load('audio/crickets.mp3');c/=np.abs(c).max();t=0;L=len(c);f=int(.5*SR);c2=c.copy();c2[:f]*=np.linspace(0,1,f);c2[-f:]*=np.linspace(1,0,f)
while t<E:put(A,c2,t,.05);t+=L/SR-.5
put(A,c2,w(205)+1.5,.13)
mix=V*.9+S*.5*(1-.4*np.clip(d*2.2,0,1))+M*.3*duck+A
mix=mix[:int(E*SR)];q=int(.12*SR);mix[-q:]*=np.linspace(1,0,q);mix=np.tanh(mix*.9)
for nm,x in(('voice',V*.9),('sfx',S*.62),('music',M*.5*duck)):print(nm,'rms dB',round(20*np.log10(np.sqrt(np.mean(x**2))+1e-9),1))
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af','loudnorm=I=-14:TP=-1.5:LRA=9','-ar','48000','-ac','2','audio/mix.wav'],stdin=subprocess.PIPE);p.communicate(mix.astype(np.float32).tobytes())
