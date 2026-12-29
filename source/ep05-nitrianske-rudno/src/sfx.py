import json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; R = np.random.default_rng(7); TL = json.load(open('timeline.json')); L = {l['id']: l for l in TL['lines']}; SC = {s['name']: s for s in TL['scenes']}
s = lambda i: L[i]['start']; e = lambda i: L[i]['end']; b = lambda n: SC[n]['start']; z = lambda n: SC[n]['end']; w = lambda i, k: L[i]['words'][k]['t']
T = lambda d: np.arange(int(d * SR)) / SR
nz = lambda d: R.standard_normal(int(d * SR))
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'bp', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'lp', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'hp', fs=SR, output='sos'), x)
def ad(n, a, d, p=2): t = np.arange(n) / SR; return np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a) / d)
def osc(f, kind='sin'): p = 2 * np.pi * np.cumsum(f) / SR; return np.sin(p) if kind == 'sin' else np.sign(np.sin(p)) if kind == 'sq' else 2 * ((p / 2 / np.pi) % 1) - 1
def norm(x, g=1.0): return x / (np.abs(x).max() + 1e-9) * g
def sweepbp(x, f0, f1, q=.5, blocks=60): # moving band-pass
    n = len(x); out = np.zeros(n); k = n // blocks + 1; win = np.hanning(2 * k)
    for i in range(blocks + 1):
        c = f0 * (f1 / f0) ** (i / blocks); a = max(0, (i - 1) * k); d = min(n, (i + 1) * k); 
        if d - a < 32: continue
        y = bp(x[a:d], max(30, c * (1 - q / 2)), min(22000, c * (1 + q / 2))); out[a:d] += y * win[(a - (i - 1) * k):(a - (i - 1) * k) + d - a]
    return out
def rev(x, d=1.2, m=.3): ir = nz(d) * np.exp(-T(d) * 5 / d); ir = lp(ir, 6000); y = fftconvolve(x, ir)[:len(x) + int(d * SR)]; x = np.pad(x, (0, len(y) - len(x))); return x + norm(y, np.abs(x).max() * m)
def whoosh(d=.45, f0=300, f1=3500): x = nz(d); return norm(sweepbp(x, f0, f1, .8) * np.sin(np.pi * np.linspace(0, 1, len(x))) ** 1.5)
def boom(d=1.6, f=62): t = T(d); return norm(np.tanh(2.2 * osc(f * (1 + 2.2 * np.exp(-t * 28))) * np.exp(-t * 3.4)) + .5 * lp(nz(d), 900) * np.exp(-t * 14))
def hit(): t = T(.5); return norm(osc(150 * np.exp(-t * 9) + 45) * np.exp(-t * 9) + .7 * bp(nz(.5), 200, 4000) * np.exp(-t * 26))
def thunder(d=2.6): t = T(d); x = lp(nz(d), 420) * np.exp(-t * 1.5) * (1 + .8 * np.abs(lp(nz(d), 8)) * 40); c = hp(nz(d), 1500) * np.exp(-t * 22); return norm(x + .5 * norm(c, np.abs(x).max()))
def pop(f=520): t = T(.12); return norm(osc(f * (1 + 1.6 * t / .12)) * np.exp(-t * 30))
def ding(f=1320, d=1.4): t = T(d); return norm(sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * k) for m, a, k in ((1, 1, 3), (2.76, .5, 5), (5.4, .25, 9))))
def boing(d=.7): t = T(d); return norm(osc(180 + 140 * np.exp(-t * 2) * np.sin(2 * np.pi * 14 * t) + 160 * t) * np.exp(-t * 4))
def creak(d=.9): t = T(d); f = 90 + 60 * np.sin(2 * np.pi * 1.1 * t) + 20 * np.sin(2 * np.pi * 7 * t); return norm(bp(osc(f, 'saw') * (.5 + .5 * np.abs(np.sin(2 * np.pi * 23 * t))), 500, 2600) * np.sin(np.pi * t / d) ** .5)
def heart(): t = T(.5); return norm(osc(55 + 30 * np.exp(-t * 30)) * (np.exp(-t * 16) + .7 * np.where(t > .2, np.exp(-(t - .2) * 18), 0)))
def snore(d=1.5): t = T(d); return norm(bp(osc(62 + 8 * np.sin(t * 9), 'saw') * (.4 + .6 * np.abs(np.sin(2 * np.pi * 17 * t))) + .35 * nz(d), 90, 900) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2)
def slurp(d=.5): t = T(d); x = sweepbp(nz(d), 500, 2600, .5); return norm(x * (.35 + .65 * (np.sin(2 * np.pi * (24 + 18 * t) * t) > 0)) * np.sin(np.pi * t / d) ** .6)
def gulp(f=210): t = T(.22); return norm(osc(f * (1.5 - 3.0 * t + 14 * np.maximum(0, t - .1))) * np.sin(np.pi * t / .22) ** 1.5 + .15 * lp(nz(.22), 700))
def burp(d=.9, f=78): t = T(d); ff = f * (1 + .25 * np.sin(2 * np.pi * 2.3 * t) - .25 * t) * (1 + .12 * lp(nz(d), 40) * 30); x = osc(np.clip(ff, 30, 300), 'saw'); return norm(np.tanh(2.5 * (bp(x, 180, 700) + .7 * bp(x, 800, 1500) + .06 * nz(d))) * np.minimum(1, t * 20) * np.minimum(1, (d - t) * 9))
def fart(d=1.1, f=95): t = T(d); ff = f * (1.25 - .5 * t / d) * (1 + .18 * np.sin(2 * np.pi * 9 * t)); x = np.maximum(0, osc(ff, 'saw')) ** 3; return norm(lp(np.tanh(4 * bp(x, 70, 1400)) * (1 + .3 * nz(d)), 1800) * np.minimum(1, t * 40) * np.minimum(1, (d - t) * 7))
def crunch(d=.16): t = T(d); g = (R.random(len(t)) > .985) * R.standard_normal(len(t)); g = fftconvolve(g, np.exp(-T(.006) * 700))[:len(t)]; return norm(bp(g, 700, 9000) * np.exp(-t * 9) + .3 * bp(nz(d), 1500, 7000) * np.exp(-t * 30))
def squish(d=.25): t = T(d); return norm(sweepbp(nz(d), 1800, 300, .6) * (.5 + .5 * np.sin(2 * np.pi * 38 * t)) * np.exp(-t * 9))
def splat(): return norm(np.concatenate([hit()[:int(.12 * SR)], squish(.4) * .8]))
def scratch(d=.55): t = T(d); f = 900 + 1600 * np.abs(np.sin(2 * np.pi * 3.2 * t)) ; x = bp(nz(d) * .7 + osc(f, 'saw') * .5, 500, 5200) * np.abs(np.sin(2 * np.pi * 3.2 * t)) ** .4; return norm(x * np.minimum(1, (d - t) * 14))
def alarm(d=1.8): t = T(d); return norm(lp(osc(np.where((t * 2.4) % 1 < .5, 620, 830).astype(float), 'sq'), 2600) * np.minimum(1, (d - t) * 8))
def tick(f=2400): t = T(.05); return norm(bp(nz(.05), f * .7, f * 1.4) * np.exp(-t * 110))
def riser(d=1.5): t = T(d); return norm((sweepbp(nz(d), 300, 7000, .6) * 2 + .3 * osc(110 * 8 ** (t / d), 'saw')) * (t / d) ** 2)
def shimmer(d=1.6): x = np.zeros(int(d * SR)); [x.__setitem__(slice(i, i + len(g)), x[i:i + len(g)] + g) for k in range(16) for i, g in [(int(k * .06 * SR), ding(1500 + 160 * (k * 5 % 13), .5)[:len(x) - int(k * .06 * SR)] * .5)]]; return norm(x)
def engine(d, rpm=48, g=1.0): t = T(d); f = rpm * (1 + .04 * np.sin(2 * np.pi * .7 * t) + .02 * np.sin(2 * np.pi * 3 * t)); x = osc(f, 'saw') + .7 * osc(f * 2.01, 'saw') + .5 * osc(f * .5, 'sq'); return norm(lp(x, 420) * (1 + .15 * nz(d)) + .1 * lp(nz(d), 900), g) * np.minimum(1, t * 5) * np.minimum(1, (d - t) * 5)
def rev_up(d=1.1): t = T(d); f = 45 + 120 * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5; return norm(lp(osc(f, 'saw') + .6 * osc(2 * f, 'saw'), 900) * np.minimum(1, t * 12) * np.minimum(1, (d - t) * 5))
def screech(d=.9): t = T(d); return norm(bp(osc(1050 + 160 * np.sin(2 * np.pi * 5 * t) + 60 * lp(nz(d), 60) * 20, 'saw') + .8 * nz(d), 800, 4200) * np.minimum(1, t * 30) * (1 - t / d) ** .7)
def horn(): t = T(.45); return norm(lp(osc(np.full(len(t), 415.), 'sq') + osc(np.full(len(t), 523.), 'sq'), 2600) * np.minimum(1, t * 60) * np.minimum(1, (.45 - t) * 40))
def roar(d=1.7): t = T(d); f = 95 * (1.3 - .5 * t / d) * (1 + .2 * np.sin(2 * np.pi * 27 * t)); x = osc(f, 'saw') + .8 * osc(f * 1.51, 'saw') + .6 * nz(d); return norm(np.tanh(3 * bp(x, 120, 1900)) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** .5)
def stomp(): return boom(.6, 48)
def waves(d): t = T(d); return norm(bp(nz(d), 200, 2400) * (.45 + .55 * np.sin(2 * np.pi * .4 * t) ** 2) * np.minimum(1, t * 6) * np.minimum(1, (d - t) * 6))
def wind(d): t = T(d); return norm(sweepbp(nz(d), 300, 900, .7, 40) * np.sin(np.pi * t / d) ** .7)
def rocket(d): t = T(d); return norm(lp(nz(d), 500) + .4 * bp(nz(d), 700, 2400)) * np.minimum(1, t * 10) * np.minimum(1, (d - t) * 6)
def rip(d=.5): t = T(d); return norm(bp(nz(d), 1200, 8000) * (.3 + .7 * (np.sin(2 * np.pi * (60 + 90 * t) * t) > .2)) * np.minimum(1, t * 60) * np.exp(-t * 3))
def cricket(d=1.6): t = T(d); return norm(np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 34 * t) > 0) * ((t * 1.7) % 1 < .45)) 
def shutter(d=1.2): t = T(d); return norm(bp(nz(d), 300, 3800) * (np.sin(2 * np.pi * 21 * t) > .1) * .8 + .3 * bp(osc(np.full(len(t), 97.), 'saw'), 200, 1800)) * np.minimum(1, (d - t) * 20)
def clang(f=310): t = T(1.1); return norm(sum(np.sin(2 * np.pi * f * m * t) * np.exp(-t * k) for m, k in ((1, 4), (2.13, 5), (3.77, 7), (5.21, 9), (7.9, 13))) + .3 * hp(nz(1.1), 2000) * np.exp(-t * 50))
def chains(): x = np.zeros(int(1.1 * SR)); [x.__setitem__(slice(i, i + len(g)), x[i:i + len(g)] + g) for k in range(12) for i in [int(k * .06 * SR)] for g in [clang(700 + 120 * (k * 7 % 9))[:int(.4 * SR)] * (1 - k / 14)]]; return norm(x)
def growl(d=1.1): t = T(d); f = 70 + 40 * np.sin(2 * np.pi * 1.6 * t) + 22 * np.sin(2 * np.pi * 6 * t); return norm(bp(osc(f, 'saw') * (.6 + .4 * np.sin(2 * np.pi * 15 * t)), 90, 700) * np.sin(np.pi * t / d) ** .7)
def flies(d): t = T(d); return norm(bp(osc(215 + 25 * np.sin(2 * np.pi * 1.7 * t) + 9 * np.sin(2 * np.pi * 9 * t), 'saw'), 200, 2600) * (.5 + .5 * np.sin(2 * np.pi * .9 * t) ** 2))
def bubbles(d): x = np.zeros(int(d * SR)); [x.__setitem__(slice(i, i + len(g)), x[i:i + len(g)] + g * R.uniform(.3, 1)) for _ in range(int(d * 9)) for g in [pop(R.uniform(180, 420))] for i in [R.integers(0, len(x) - len(g))]]; return norm(x)
def rain(d): return norm(hp(nz(d), 1800)) * np.minimum(1, T(d) * 3) * np.minimum(1, (d - T(d)) * 3)
def register(): return np.concatenate([tick(3000) * .6, np.zeros(2000), clang(900)[:int(.1 * SR)] * .5, ding(2100, 1.0)])
def drill(d=.5): t = T(d); return norm(osc(140 + 60 * t, 'sq') * .3 + bp(nz(d), 400, 3000))
out = np.zeros((int((TL['dur'] + 2) * SR), 2)); cnt = 0
def put(t, x, g=.5, pan=0):
    global cnt; i = int(max(0, t) * SR); x = np.asarray(x)[:max(0, len(out) - i)] * g; out[i:i + len(x), 0] += x * np.cos((pan + 1) * np.pi / 4) * 1.2; out[i:i + len(x), 1] += x * np.sin((pan + 1) * np.pi / 4) * 1.2; cnt += 1
# --- title
put(0, riser(.9), .3); put(s('t1') - .05, boom(), .8); put(s('t1') + .3, whoosh(.3, 3000, 400), .4); put(s('t1') + .55, hit(), .55); put(s('t1') + .58, ding(990, .8), .25); put(s('t2') - .75, whoosh(.7), .7); put(s('t2') - .1, rev(boom()), .7)
for k in (0, 3, 6, 8): put(w('t2', k), hit(), .5)
put(z('title') - .75, whoosh(.75, 200, 5000), .6)
# --- living room
w0 = s('o2') + .9; go = s('o6') + .75
put(s('o1'), hit(), .7); t = b('obyvacka') + .3
while t < w0 - 1.2: put(t, snore(), .22, -.3); t += 2.6
put(w0, boing(), .35, -.2); put(w0 + .5, norm(osc(300 + 120 * np.sin(np.pi * T(1.1) / 1.1)) * np.sin(np.pi * T(1.1) / 1.1) * .5 + bp(nz(1.1), 400, 1500) * .3 * np.sin(np.pi * T(1.1) / 1.1)), .22, -.2)
nk = w('o3', 3); put(s('o3') + .2, creak(1.0), .35); put(nk, rev(boom()), .9); put(nk, thunder(), .75); put(nk, whoosh(.3, 5000, 300), .4)
for k in range(4): put(nk + 1.2 + k * .8, heart(), .7)
for k in range(3): put(s('o4') + (s('o5') - s('o4')) * (k + .98) / 3, creak(.35), .4, .2); put(s('o4') + (s('o5') - s('o4')) * (k + 1) / 3, hit(), .35, .2)
for k in range(7): put(s('o5') + 2.0 * (k + 1) / 7, creak(.18), .3, .3); put(s('o5') + 2.0 * (k + 1) / 7, tick(700), .5, .3)
put(s('o5') + 1.0, whoosh(max(.6, s('o6') - s('o5') - 1), 200, 900), .3); put(s('o6'), boing(.5), .4, -.3)
for k in range(9): put(s('o6') + .05 + k * .075, tick(900), .5, -.3)
put(go, whoosh(.6, 400, 6000), .9, .4); put(go + .02, hit(), .5, -.2); put(go + .25, pop(300), .5)
# --- kitchen
put(b('kuchyna') + .1, creak(.9), .35); put(b('kuchyna') + .4, wind(max(1, s('k2') - b('kuchyna') - .4)), .4); put(s('k2') - 1.5, riser(1.4), .55); put(s('k2') - .12, rev(boom(2.0, 50)), 1.0); put(s('k2') - .1, shimmer(), .3)
put(s('k3') + .3, whoosh(1.1, 200, 900), .3); put(s('k3'), bubbles(e('k4') - s('k3') + .4), .28, .3); t = s('k3') + .3
while t < e('k4') + .4: put(t, clang(520 + 60 * R.random())[:int(.12 * SR)], .13, .4); t += .13 + .12 * R.random()
put(s('k3') + 1.4, squish(.5), .6, .3); put(s('k3') + 1.5, boing(.6), .3, .3); put(s('k4') + .1, pop(), .5, .3); put(e('k4') + .1, burp(), .75, .3); put(e('k4') + .5, clang(260), .6, .3)
put(s('k5') + .1, pop(700), .5, .3); al = w('k5', 4); put(al, scratch(.3), .3); put(al, alarm(.8), .28); put(al, hit(), .5); put(s('k6'), alarm(1.2), .18); t = s('k6')
while t < z('kuchyna') - .1: put(t, tick(), .45, .4); t += .16
bw = w('k6', 3) - .2; put(bw, whoosh(.4), .5, .5); put(bw + .4, squish(.4), .55, .2)
# --- soup
eat = e('p1') + 1.0; D = s('p2') - eat; put(b('polievka') + .1, wind(s('p2') - b('polievka') - 3.4), .3); put(w('p1', 4), whoosh(.3, 400, 2000), .4); put(w('p1', 4), bubbles(eat - w('p1', 4)), .4); put(e('p1') + .25, hit(), .6); put(e('p1') + .25, ding(660, 1.2), .3)
put(eat + .15, whoosh(.3), .4); t = eat + .5; k = 0
while t < eat + D - .8: put(t, slurp(.42) if k % 2 == 0 else gulp(R.uniform(170, 260)), .7, R.uniform(-.2, .2)); t += .33; k += 1
put(eat + D - .55, clang(420)[:int(.3 * SR)], .35); put(eat + D - .6, burp(.65, 66), .8)
put(s('p2') - .02, rev(hit()), .5); put(s('p2'), shimmer(2.2), .4); br = w('p3', 2); put(br, chains(), .6); put(br, boom(1.0), .5); put(s('p3') + .3, whoosh(.6, 300, 1500), .35)
x = e('p3') + .1; put(x, scratch(.6), .95); put(s('p4'), alarm(z('polievka') - s('p4')), .16); put(s('p4') + .5, whoosh(max(.5, z('polievka') - s('p4') - .7), 150, 700), .4); put(w('p4', 5), rev(boom()), .9)
# --- rice
rc = w('r1', 3); put(w('r1', 0), pop(), .5, .3); put(rc - .15, whoosh(.55, 300, 4000), .6); put(rc + .3, rev(boom(2.2, 45)), .9); put(rc + .3, pop(400), .4); t = s('r2')
while t < s('r3') - .15: put(t, crunch(), .55, R.uniform(-.4, .2)); (R.random() < .3) and put(t, gulp(R.uniform(160, 260)), .35); t += .105
q = e('r3'); put(s('r3') - .1, thunder(1.6), .5); put(w('r3', 5), roar(1.0), .35, .3); put(s('r3'), flies(max(1, q - s('r3') + .8)), .06, .3); put(q + .2, whoosh(.5, 200, 900), .4); put(q + .85, squish(.6), .8); put(q + 1.1, gulp(130), .7)
t = q + 1.5
while t < q + 2.95: put(t, crunch(.2), .9); (R.random() < .45) and put(t, squish(.15), .5); t += .12
put(q + 2.98, gulp(110), 1.0); put(q + 3.12, norm(osc(700 * np.exp(-T(.4) * 2.2)) * np.minimum(1, (0.4 - T(.4)) * 20)), .3); put(q + 3.48, boom(1.2, 50), 1.0); put(q + 3.5, hit(), .7); put(q + 4.15, ding(1560), .5); put(s('r4') - .05, shimmer(2.0), .35)
# --- couch
g3 = s('g3') - .05; thr = e('g3') + .1; t = b('gauc') + .5
while t < s('g2'): put(t, tick(1800), .22, -.3); (R.random() < .4) and put(t + .1, pop(900), .2, -.3); t += .77
put(g3, rev(boom()), 1.0); put(g3, hit(), .9); put(w('g3', 2), boom(1.2), .8); put(thr - .1, whoosh(.55, 600, 2500), .6); put(thr + .55, hit(), .7); put(thr + .57, clang(1400)[:int(.3 * SR)], .35); put(thr + .75, boom(.6, 70), .4); put(e('g3') + .75, whoosh(.6, 400, 6000), .8, .4)
# --- seat battle
bt = e('a1') + .15; bl = .525; put(b('auto') + .1, thunder(2.2), .5); put(s('a1') + .3, hit(), .7)
for i in range(4): put(bt + i * bl, boom(.9, 60 if i < 3 else 45), .8); put(bt + i * bl, ding(880 if i < 3 else 1760, .5), .25)
put(bt + 3 * bl, rev_up(1.0), .5)
w0 = bt + 4 * bl; put(w0 - .1, whoosh(.4, 300, 4000), .6); put(w0, boom(1.6, 45), .8)
for i in range(1, 8): put(w0 + i * bl, boom(.5, 55), .5); put(w0 + i * bl, hit()[:int(.12 * SR)], .25)
put(w0 + .2, flies(3.6), .07, .6); put(s('a7') - .3, whoosh(.3, 500, 5000), .5)
t = s('a7')
while t < s('a7') + 1.0: put(t, tick(600), .4, -.4 + (t - s('a7')) * .4); t += .29
tam = [x for x in L['a7']['words'] if x['w'].startswith('tam')][0]['t']; put(tam - .05, rev(boom(2.2, 45)), 1.0); put(tam, thunder(2.0), .6); put(tam + .05, clang(140), .4)
put(s('a8') - .1, whoosh(.25, 400, 3000), .5); put(s('a9') - .1, rain(z('auto') - s('a9') + .1), .1)
# --- drive
t1, t2, t3, t4 = s('c2') - .1, s('c4') - .1, s('c5') - .1, s('c6') - .1
put(b('cesta'), rev_up(1.0), .5); put(b('cesta') + .4, engine(t1 - b('cesta') - .4, 62), .28)
for x in (t1, t2, t3, t4): put(x - .3, whoosh(.5, 300, 7000), .8); put(x, boom(.9), .55)
put(t1 + .25, roar(), .7, -.5); put(t1 + 2.0, roar(1.2), .5, -.5); t = t1 + .1
while t < t2 - .15: put(t, stomp(), .5, -.3); t += .35
put(t1, thunder(2.5), .25); put(t2, waves(t3 - t2), .35); put(t2 + .3, thunder(2.4), .6); put(t2 + 1.6, thunder(1.8), .4, .4); t = t2 + .4
while t < t3 - .6: put(t, creak(.7), .2); t += 1.2
put(t3, rocket(t4 - t3), .38); put(t3 + .7, norm(osc(1200 + 500 * np.sin(2 * np.pi * 6 * T(.6))) * np.sin(np.pi * T(.6) / .6)), .12, .5); put(t4, engine(z('cesta') - t4, 50), .28); put(t4 + .1, squish(.4), .35)
# --- korzo
kz = L['z1']['words'][-1]['t'] - .1; ny = s('z2') - .1; put(b('korzo') + .1, engine(max(.6, kz - b('korzo') - .1), 72), .3); put(b('korzo') + .1, pop(), .5); put(kz, screech(), .55); put(kz, rev(boom()), .8); put(ny, boom(1.8, 48), .8); put(ny + .05, shimmer(), .25)
for i in range(6): put(ny + i * .06 + .3, stomp(), .28, i / 3 - 1)
put(ny + .35, horn(), .25, .7); put(ny + .95, horn(), .22, .1); put(ny + 1.3, horn(), .2, -.6); put(w('z2', 1), hit(), .7)
# --- shops
t = b('obchody') + .1
while t < s('s2') - .2: put(t, tick(500), .3, R.uniform(-.4, .4)); t += .29
t = b('obchody') + .2
while t < w('s1', 4) + .3: put(t, tick(3200), .18); t += .045
put(w('s1', 5), clang(170), .45); put(s('s2') + .1, wind(2.0), .4); put(e('s2') + .05, cricket(.95), .16)
for i, (l, st) in enumerate((('s3', s('s3') - 1.15), ('s4', s('s4') - 1.05), ('s6', s('s5') - .75))):
    put(st, whoosh(.25), .5); put(st + .05, ding(1050, .5), .3); put(st + .06 + .14, ding(840, .7), .3); put(st + .2, pop(), .45, -.3); put(s(l) - .05, rev(boom()), .85); put(s(l) - .03, hit(), .8)
    if i < 2: put(e(l) + .1, whoosh(.45, 400, 3000), .5, -.4)
put(e('s6') + .1, rip(.6), .9, -.2); put(e('s6') + .5, boing(.4), .3)
# --- food
put(s('h1') + .4, growl(1.2), .7); put(s('h1') + 1.7, growl(.6), .5)
for i in ('h2', 'h3', 'h4'): put(s(i) - .1, whoosh(.25, 2500, 400), .4); put(s(i) + .08, hit(), .5); put(s(i) + .12, ding(1000, .4), .18)
h5 = s('h5') - .08; put(h5 - .35, norm(osc(1500 * np.exp(-T(.4) * 4)) * np.minimum(1, (.4 - T(.4)) * 30)), .3); put(h5 + .1, rev(boom(2.2, 42)), 1.0); put(h5 + .1, splat(), 1.0); put(h5 + .15, clang(180), .5); put(e('h5') + .05, fart(), .85)
put(s('h6') - .1, shimmer(2.4), .45); put(w('h6', 3), hit(), .4); put(w('h6', 3), crunch(.25), .6); put(w('h6', 4), hit(), .5) if len(L['h6']['words']) > 4 else None; ea = e('h6') + .15; t = ea
while t < s('h7') - .2: put(t, crunch(.17), .8, R.uniform(-.7, .7)); t += .085
zt = L['h7']['words'][-1]['t']; put(s('h7') - .1, wind(z('hlad') - s('h7') + .1), .4); put(s('h7') + .2, shutter(max(.5, zt - s('h7') - .2)), .3); put(zt, clang(150), .7); put(zt, hit(), .8); put(zt + .1, creak(1.0), .3)
# --- home
put(b('domov'), engine(max(1, e('d1') - b('domov') - .2), 48), .28); put(e('d1') - .2, creak(.3), .2); put(e('d1') + .4, clang(330)[:int(.15 * SR)], .25)
for i in range(5): put(s('d2') - .15 + .35 + i * .42, tick(1500), .7); put(s('d2') - .15 + .4 + i * .42, whoosh(.18, 2000, 6000), .3)
put(s('d3'), cricket(1.6), .1); put(s('d4') - .55, whoosh(.5, 200, 800), .3); put(w('d4', 1), hit(), .5); put(w('d4', 2), squish(.3), .5); put(w('d4', 2) + .05, pop(300), .4); put(s('d4') + 1.0, whoosh(.8, 200, 700), .25, .6)
d4 = e('d4'); put(d4 + .5, boing(.4), .4); put(d4 + .75, clang(300)[:int(.25 * SR)], .5); put(d4 + .8, growl(.7), .6); put(d4 + 1.3, roar(.8), .9); put(d4 + 1.35, whoosh(.4, 400, 6000), .8); put(z('domov') - .32, crunch(.3), 1.0)
put(b('koniec') + .3, boom(1.6), .7); put(b('koniec') + 1.0, pop(), .5); put(b('koniec') + 1.3, boing(.5), .35); put(b('koniec') + 2.4, burp(.7, 85), .6)
sf.write('audio/sfx.wav', np.clip(out, -1.6, 1.6) / 1.6, SR, subtype='PCM_24'); print('sfx events', cnt)
