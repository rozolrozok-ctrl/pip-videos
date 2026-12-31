#!/usr/bin/env python3
"""Build the whole soundtrack from code (no samples, no music files) and mix it under the voice.

Each scene in episode.json has a "sound" list, for example
   {"type": "knocks", "at": ["@cups", "@knocking+0.3"], "gain": 0.8}
   {"type": "birds", "from": 0, "to": "end", "gain": 0.5}
Times work exactly like everywhere else in episode.json.
Writes build/mix.wav and prints how far the voice sits above everything else.
"""
import argparse, json, pathlib, re, subprocess, unicodedata
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

ROOT = pathlib.Path(__file__).resolve().parent.parent
SR = 48000
rng = np.random.default_rng(2024)
db = lambda x: 10 ** (x / 20)
T = lambda d: np.arange(max(1, int(d * SR))) / SR


def filt(x, lo=None, hi=None, order=2):
    if lo: x = sosfilt(butter(order, lo, "high", fs=SR, output="sos"), x)
    if hi: x = sosfilt(butter(order, hi, "low", fs=SR, output="sos"), x)
    return x
noise = lambda n: rng.standard_normal(n)
norm = lambda x: x / (np.abs(x).max() + 1e-9)
def fade(x, a=.02, b=.05):
    a, b = min(len(x) // 2, int(a * SR)), min(len(x) // 2, int(b * SR)); x = x.copy()
    if a: x[:a] *= np.linspace(0, 1, a) ** 2
    if b: x[-b:] *= np.linspace(1, 0, b) ** 2
    return x
def sweep(f): return np.sin(2 * np.pi * np.cumsum(f) / SR)
def slow(n, hz):
    """smooth random curve 0..1"""
    k = max(4, int(n / SR * hz) + 4); p = rng.random(k); x = np.linspace(0, k - 1.001, n); i = x.astype(int); f = x - i; f = f * f * (3 - 2 * f)
    return p[i] * (1 - f) + p[np.minimum(i + 1, k - 1)] * f
def verb(x, sec=1.6, wet=.3, hi=5000):
    t = T(sec); out = []
    for _ in range(2):
        ir = filt(noise(len(t)) * np.exp(-6.9 * t / sec), 120, hi); ir /= np.sqrt((ir ** 2).sum()); out.append(fftconvolve(x, ir))
    y = np.stack(out, 1) * wet; y[:len(x)] += x[:, None] * (1 - wet * .5); return y
def pan(x, p):
    a = (p + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2


# ------------------------------------------------------------ long beds: f(duration) -> stereo
def drone(d, dark=0):
    t = T(d); L = []
    for s in (-1, 1):
        x = sum(a * np.sin(2 * np.pi * f * (1 + s * .0016) * t + p) for f, a, p in ((41.2, 1, 0), (61.7, .7, 1), (82.4, .55, 2), (87.3, .35, 0), (123.5, .34, 3), (164.8, .2, 1), (174.6, .13, 2), (246.9, .08, 4)))
        L.append(np.tanh(x * .7) * (.7 + .3 * slow(len(t), .5)) + filt(noise(len(t)), 80, 260) * .5 * slow(len(t), .7))
    return norm(np.stack(L, 1)) * .8
def alarm(d):
    t = T(d); ph = (t * 7.2 / (2 * np.pi)) % 1; f = 430 + 330 * np.minimum(1, ph * 1.6) ** .7; x = np.tanh(sweep(f) * 2.4) * .6 + np.tanh(sweep(f * 1.5) * 2) * .18; env = np.clip(np.sin(np.pi * np.minimum(1, ph / .82)), 0, 1) ** .5
    return norm(verb(filt(x * env, 280, 2600), 1.3, .5)[:len(t)])
def hum(d):
    t = T(d); x = sum(np.sin(2 * np.pi * 50 * k * t) / k for k in (1, 2, 3, 5)) + filt(noise(len(t)), 300, 900) * .5; e = (slow(len(t), 9) > .72) * noise(len(t)); return norm(pan(x * .5 + filt(e, 1800, 7000) * .22, .15))
def birds(d):
    out = np.zeros((int(d * SR) + SR * 2, 2)); t0 = .1
    while t0 < d - .3:
        base = rng.uniform(2300, 4300); kind = rng.integers(3); p = rng.uniform(-.8, .8); g = rng.uniform(.35, 1)
        for i in range(rng.integers(2, 7)):
            n = rng.uniform(.05, .13); t = T(n); k = t / n; f = base * (1 + (.28 * np.sin(k * 3.14) if kind == 0 else .35 * (1 - k) if kind == 1 else .06 * np.sin(2 * np.pi * 38 * t))); x = sweep(f) * np.sin(np.pi * k) ** 1.4 * g; a = int(t0 * SR)
            if a + len(x) < len(out): out[a:a + len(x)] += pan(x, p)
            t0 += n + rng.uniform(.02, .08)
        t0 += rng.uniform(.12, .7)
    w = np.stack([fftconvolve(out[:, c], np.exp(-T(.5) * 11) * noise(SR // 2) * .012)[:len(out)] for c in (0, 1)], 1); return norm(out + w)[:int(d * SR)]
def water(d):
    n = int(d * SR); L = [filt(noise(n), 260, 1500) * (.25 + .75 * slow(n, 1.1) ** 2) + filt(noise(n), 1500, 5000) * .3 * slow(n, 1.6) ** 3 for _ in range(2)]; x = np.stack(L, 1)
    for _ in range(int(d * 2.6)): add(x, pan(plip(rng.uniform(420, 900), .06) * rng.uniform(.5, 1.6), rng.uniform(-.7, .7)), rng.uniform(0, d))
    return norm(x)
def under(d):
    n = int(d * SR); x = np.stack([filt(noise(n), 60, 340, 3) * (.45 + .55 * slow(n, .6)) for _ in range(2)], 1) * 3
    for _ in range(int(d * 5)): # bubbles
        f = rng.uniform(180, 520); L = rng.uniform(.05, .13); t = T(L); b = sweep(f * (1 + 1.6 * t / L)) * np.sin(np.pi * t / L) ** 1.5; add(x, pan(b * rng.uniform(.1, .5), rng.uniform(-.8, .8)), rng.uniform(0, d))
    return norm(x)
def heartbeat(d):
    x = np.zeros((int(d * SR) + SR, 2)); t0 = .1; gap = 1.0
    while t0 < d:
        for o, g in ((0, 1), (.24, .7)): t = T(.28); add(x, pan(np.tanh(sweep(48 + 70 * np.exp(-t * 34)) * 2) * np.exp(-t * 13) * g, 0), t0 + o)
        t0 += gap; gap = max(.62, gap * .9)
    return norm(x)[:int(d * SR)]
def drips(d, rate=5):
    x = np.zeros((int(d * SR) + SR, 2))
    for _ in range(int(d * rate)): add(x, pan(plip(rng.uniform(800, 1900), rng.uniform(.03, .06)) * rng.uniform(.3, 1), rng.uniform(-.5, .5)), rng.uniform(0, d))
    return norm(x)[:int(d * SR)]
def shimmer(d):
    t = T(d); x = np.zeros((len(t), 2))
    for i, f in enumerate((587.3, 880, 1174.7, 1318.5, 1760, 2637)):
        for c in (0, 1): x[:, c] += np.sin(2 * np.pi * f * (1 + (c - .5) * .003) * t + i) * (.4 + .6 * slow(len(t), 2.4)) / (1 + i * .6)
    return norm(x * np.minimum(1, t / .5)[:, None])
def footsteps(d, gap=.345):
    x = np.zeros((int(d * SR) + SR, 2)); t0 = .12; i = 0
    while t0 < d: t = T(.11); add(x, pan((filt(noise(len(t)), 250, 1500) * .7 + np.sin(2 * np.pi * 95 * t) * .8) * np.exp(-t * 42), .12 * (-1) ** i), t0); t0 += gap; i += 1
    return norm(x)[:int(d * SR)]


# ------------------------------------------------------------ single sounds: f() -> stereo
def plip(f, L): t = T(L * 2.2); return sweep(f * (1 + 1.1 * np.minimum(1, t / L))) * np.exp(-t / L * 2.6) * np.minimum(1, t * 900)
def tick():
    t = T(.09); return norm(verb(np.tanh(np.sin(2 * np.pi * 1320 * t) * 2) * np.exp(-t * 48), .5, .25))
def lock():
    x = np.zeros((int(1.4 * SR), 2)); t = T(.13)
    for i, f in enumerate((1320, 1760, 1760)): add(x, pan(np.tanh(np.sin(2 * np.pi * f * t) * 2) * np.exp(-t * 16) * .55, 0), i * .11)
    b = T(.9); add(x, pan(np.tanh(sweep(46 + 90 * np.exp(-b * 22)) * 3) * np.exp(-b * 5.5), 0), 0); return norm(x)
def hit():
    t = T(1.7); sub = np.tanh(sweep(40 + 150 * np.exp(-t * 20)) * 4) * np.exp(-t * 3.4); tr = filt(noise(len(t)), 300, 6500) * np.exp(-t * 26); st = np.tanh(sum(((f * t) % 1 * 2 - 1) for f in (73.4, 77.8, 110, 116.5, 233.1, 246.9)) * .6); st = filt(st, 70, 1700) * np.exp(-t * 4.6)
    return norm(verb(sub * 1.05 + tr * 1.0 + st * .8, 1.6, .28))
def boom():
    t = T(2.4); sub = np.tanh(sweep(33 + 95 * np.exp(-t * 11)) * 3.5) * np.exp(-t * 2.0); k = np.tanh(sweep(150 + 260 * np.exp(-t * 30)) * 2) * np.exp(-t * 16) * .7; return norm(verb(sub + k + filt(noise(len(t)), 90, 900) * np.exp(-t * 13) * .9, 2.2, .35, 2500))
def splash():
    t = T(1.5); x = filt(noise(len(t)), 500, 7000) * np.exp(-t * 6.5) * np.minimum(1, t * 120) + filt(noise(len(t)), 150, 900) * np.exp(-t * 9) * 1.4; y = np.stack([x, np.roll(x, 190)], 1)
    for _ in range(26): add(y, pan(plip(rng.uniform(500, 1500), .04) * rng.uniform(.1, .4), rng.uniform(-.8, .8)), .1 + rng.random() ** 1.6 * 1.1)
    return norm(y)
def knock():
    L = int(.7 * SR); x = np.zeros((L, 2)); p = rng.uniform(-.7, .7)
    for j in range(rng.integers(2, 4)):
        t = T(.22); f = rng.uniform(.92, 1.1); k = (np.sin(2 * np.pi * 320 * f * t) * np.exp(-t * 34) + .7 * np.sin(2 * np.pi * 760 * f * t) * np.exp(-t * 46) + .4 * np.sin(2 * np.pi * 1490 * f * t) * np.exp(-t * 60) + filt(noise(len(t)), 200, 1600) * np.exp(-t * 90) * .5); add(x, pan(k * (.75 + .25 * rng.random()), p), j * rng.uniform(.1, .135))
    return norm(np.stack([filt(x[:, c], 120, 2400) for c in (0, 1)], 1))
def clink():
    t = T(.8); x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * q) for f, a, q in ((1870, 1, 9), (3120, .6, 13), (4710, .35, 19), (930, .4, 12))); return norm(verb(x * np.minimum(1, t * 800), .8, .3))
def whoosh(d=.55, up=True):
    t = T(d); k = t / d; x = noise(len(t)); a, b = filt(x, 150, 700), filt(x, 700, 4200); m = k if up else 1 - k; y = (a * (1 - m) + b * m) * (k ** 2.2 if up else (1 - k) ** 1.5) * np.minimum(1, (1 - k) * 18); return norm(pan(y, 0))
def riser(): return whoosh(.85, True)
def drip(): return norm(verb(plip(rng.uniform(900, 1300), .05), 2.0, .55))
def swell():
    t = T(2.6); k = t / 2.6; x = sum(np.sin(2 * np.pi * f * (1 + .01 * k) * t) for f in (110, 116.5, 155.6, 164.8, 233)); return norm(verb(np.tanh(x * .5) * np.sin(np.pi * k ** .8) ** 1.6 + filt(noise(len(t)), 200, 900) * .12 * k, 1.4, .4))


def wtick(k=0):
    t = T(.06); c = filt(noise(len(t)), 1800, 9000) * np.exp(-t * 190) + np.sin(2 * np.pi * (1750 - 250 * k) * t) * np.exp(-t * 120) * .7 + np.sin(2 * np.pi * 240 * t) * np.exp(-t * 90) * .9; return norm(verb(c, .35, .18))
def wheelbed(d):
    """whirring machine that runs down with the wheel"""
    t = T(d); u = t / d; v = (1 - u) ** .7; x = np.tanh(sweep(45 + 85 * v) * 3) * .5 + sweep(1150 + 850 * v) * .07 + sweep(1500 + 420 * v) * .05 + filt(noise(len(t)), 300, 2200) * .12 * v; return norm(verb(x, .8, .25)[:len(t)])
def powerdown():
    t = T(.55); return norm(verb(np.tanh(sweep(60 + 520 * np.exp(-t * 7)) * 2.4) * np.exp(-t * 4) + filt(noise(len(t)), 1500, 8000) * np.exp(-t * 50), .7, .3))
def slam():
    b = boom(); h = hit(); n = max(len(b), len(h)) + SR; x = np.zeros((n, 2)); add(x, b, 0); add(x, h * .8, 0); t = T(1.8); add(x, pan(np.tanh(sweep(62 * np.exp(-t * .5)) * 3) * np.exp(-t * 1.5), 0), 0); return norm(np.tanh(x * 1.5))
def groan(d=2.1, f0=185, f1=82):
    """long falling monster moan: rough vocal cords through a throat that slowly closes"""
    t = T(d); u = t / d; f = f1 + (f0 - f1) * (1 - u) ** 1.3 * np.minimum(1, .72 + u * 3) + 5 * np.sin(2 * np.pi * 5.1 * t) * u + 6 * (slow(len(t), 9) - .5); ph = np.cumsum(f) / SR; src = (ph % 1 * 2 - 1) + .8 * ((ph * .5) % 1 * 2 - 1) + .25 * noise(len(t)); src *= 1 - .45 * (.5 + .5 * np.sin(2 * np.pi * 27 * t + 3 * slow(len(t), 5)))
    bp = lambda x, c, w: sosfilt(butter(2, [c - w, c + w], "band", fs=SR, output="sos"), x); o = bp(src, 520, 130) * 1.5 + bp(src, 900, 160) * .9 + bp(src, 2350, 300) * .16; c = bp(src, 300, 90) * 2 + bp(src, 680, 120) * .7; y = (o * (1 - u) + c * u + filt(src, 40, 170) * .5) * np.minimum(1, t / .16) * np.minimum(1, (d - t) / .7) ** 1.2
    return norm(verb(np.tanh(norm(y) * 2.2), 2.4, .42, 3200))
TUNE = [(659.3, .2), (587.3, .2), (523.3, .34), (0, .05), (659.3, .2), (493.9, .62)]
def whistle(k=1.0, dirty=0.0):
    x = [];
    for f, L in TUNE:
        t = T(L / (1 if k == 1 else .8)); e = np.minimum(1, t / .03) * np.minimum(1, (t[-1] - t) / .05 + .001); x.append((np.sin(2 * np.pi * np.cumsum(2 * f * k * (1 + .006 * np.sin(2 * np.pi * 5.5 * t) - .03 * np.exp(-t * 40))) / SR) + .07 * filt(noise(len(t)), 1500, 6000)) * e * (f > 0))
    x = np.concatenate(x); return x if not dirty else np.tanh(x * 2) * (1 - dirty * .5 * slow(len(x), 14))
def tune(): return norm(verb(whistle(), 1.4, .28))
def tuneback(): return norm(verb(whistle(.944, .6), 4.0, .9, 2600))
def cave(d):
    n = int(d * SR); x = np.stack([filt(noise(n), 50, 300, 3) * (.4 + .6 * slow(n, .5)) * 3 + filt(noise(n), 500, 900) * .16 * slow(n, .4) ** 2 for _ in range(2)], 1)
    for _ in range(max(1, int(d * .7))): add(x, norm(verb(plip(rng.uniform(900, 1700), .04), 2.4, .6)) * rng.uniform(.3, .8), rng.uniform(0, d))
    return norm(x)
def wind(d):
    n = int(d * SR); return norm(np.stack([filt(noise(n), 250, 700 ) * (.2 + .8 * slow(n, .9) ** 2) for _ in range(2)], 1))
def running(d): return footsteps(d, .2)
def snuff():
    t = T(.5); return norm(verb(filt(noise(len(t)), 900, 6000) * np.exp(-t * 9) * np.minimum(1, t * 60), .5, .2))
def strike():
    t = T(.7); return norm(verb(filt(noise(len(t)), 2200, 9000) * (np.exp(-((t - .06) * 40) ** 2) + np.exp(-((t - .24) * 28) ** 2)) + filt(noise(len(t)), 200, 1500) * np.maximum(0, t - .25) * np.exp(-t * 5) * 4, .5, .15))
def thud():
    t = T(.5); x = np.tanh(sweep(52 + 75 * np.exp(-t * 32)) * 3) * np.exp(-t * 9) + filt(noise(len(t)), 250, 1600) * np.exp(-t * 48) * .8; return norm(verb(x, 2.4, .4, 2200))
def shout():
    """a far voice calling two syllables down the shaft"""
    x = np.concatenate([groan(.4, 260, 235)[:int(.42 * SR), 0], groan(.75, 235, 150)[:int(.8 * SR), 0]]); return norm(verb(filt(x, 350, 2200), 3.6, .92, 2400))

def rain(d, inside=False):
    n = int(d * SR); L = []
    for _ in range(2): x = filt(noise(n), 350, 6500) * (.8 + .2 * slow(n, 1.5)) + filt(noise(n), 90, 420) * .9; L.append(filt(x, 60, 900, 3) * 1.6 if inside else x)
    x = np.stack(L, 1) * .5
    for _ in range(int(d * (9 if inside else 34))): add(x, pan(plip(rng.uniform(500, 1500), rng.uniform(.012, .035)) * rng.uniform(.1, .7), rng.uniform(-.9, .9)), rng.uniform(0, d))
    return norm(x)
def rainin(d): return rain(d, True)
def crickets(d):
    t = T(d); x = np.zeros((len(t), 2))
    for f, r, p, o in ((4150, 2.1, -.6, 0), (4520, 1.7, .5, .3), (3820, 2.6, .1, .7)): ph = (t * r + o) % 1; x += pan(np.sin(2 * np.pi * f * t) * (.5 + .5 * np.sin(2 * np.pi * 31 * t)) * (ph < .42) * np.sin(np.pi * np.minimum(1, ph / .42)) * (.4 + .6 * slow(len(t), .5)), p)
    return norm(x) * .38
def doorknock():
    """knuckles on a heavy wooden door"""
    t = T(.45); x = np.tanh(sweep(88 + 90 * np.exp(-t * 60)) * 2.5) * np.exp(-t * 17) + .6 * np.sin(2 * np.pi * 214 * t) * np.exp(-t * 28) + .35 * np.sin(2 * np.pi * 497 * t) * np.exp(-t * 45) + filt(noise(len(t)), 500, 3500) * np.exp(-t * 130) * .9; return norm(verb(x, .9, .22, 2600))
def thunder():
    t = T(3.6); x = filt(noise(len(t)), 28, 190, 3) * 3 * np.exp(-t * 1.1) * (.35 + .65 * slow(len(t), 5)) + filt(noise(len(t)), 300, 5000) * np.exp(-t * 11) * (.3 + .7 * slow(len(t), 40)) * .8; return norm(verb(np.tanh(x * 1.5), 3, .4, 2500))
def boltslide():
    t = T(.42); x = filt(noise(len(t)), 700, 4200) * (.35 + .65 * (np.sin(2 * np.pi * 46 * t) > .2)) * np.minimum(1, t * 30) * (t < .3) * .35; y = np.zeros((int(1.1 * SR), 2)); add(y, pan(x, 0), 0); add(y, clink() * .5, .29); add(y, doorknock() * .5, .29); return norm(y)
def scream():
    """long far-away cry behind the door that breaks off"""
    d = 1.25; t = T(d); u = t / d; f = 430 + 210 * np.sin(np.pi * np.minimum(1, u * 1.3)) + 14 * np.sin(2 * np.pi * 7 * t) + 40 * (slow(len(t), 16) - .5); ph = np.cumsum(f) / SR; src = (ph % 1 * 2 - 1) + .5 * noise(len(t)) * slow(len(t), 20); bp = lambda c, w: sosfilt(butter(2, [c - w, c + w], "band", fs=SR, output="sos"), src); y = (bp(950, 220) * 1.4 + bp(1500, 250) + bp(2900, 400) * .5) * np.minimum(1, t / .12) * np.minimum(1, (d - t) / .12); return norm(verb(filt(np.tanh(norm(y) * 2), 250, 2300), 2.6, .6, 2400))
def creak():
    d = 1.5; t = T(d); u = t / d; r = 26 + 60 * slow(len(t), 5) + 25 * u; ph = np.cumsum(r) / SR; p = np.exp(-(ph % 1) * 9); src = p * (np.sin(2 * np.pi * (520 + 260 * slow(len(t), 4)) * t) + .6 * np.sin(2 * np.pi * (1130 + 300 * u) * t) + .3 * noise(len(t))); return norm(verb(filt(src, 250, 4200) * np.sin(np.pi * np.minimum(1, u * 1.02)) ** .5, 1.3, .3))

def cicadas(d):
    """evening cicadas: rough buzz that swells and falls"""
    t = T(d); L = []
    for f, r, o in ((3300, .37, 0), (4700, .29, 2)): L.append(filt(noise(len(t)), f - 500, f + 500) * (.6 + .4 * np.sin(2 * np.pi * 88 * t)) * (.35 + .65 * (.5 + .5 * np.sin(2 * np.pi * r * t + o)) ** 2))
    return norm(np.stack([L[0] + .5 * L[1], .5 * L[0] + L[1]], 1)) * .3
def heels(d):
    x = np.zeros((int(d * SR) + SR, 2)); t0 = .15; i = 0
    while t0 < d: t = T(.09); add(x, verb((np.sin(2 * np.pi * 1150 * t) * .5 + np.sin(2 * np.pi * 420 * t) + filt(noise(len(t)), 900, 5000) * .5) * np.exp(-t * 75), .8, .3), t0); t0 += .604; i += 1
    return norm(x)[:int(d * SR)]
def chop(d):
    x = np.zeros((int(d * SR) + SR, 2)); t0 = .1
    while t0 < d: t = T(.1); add(x, pan((np.sin(2 * np.pi * 310 * t) + filt(noise(len(t)), 700, 4000) * .6) * np.exp(-t * 60), -.1) * rng.uniform(.7, 1), t0); t0 += .27
    return norm(x)[:int(d * SR)]
def snip():
    """scissors: long metal scrape, then the blades shut"""
    t = T(.2); s = filt(noise(len(t)), 3200, 10000) * (t / .2) ** 1.5 + .25 * np.sin(2 * np.pi * (4200 + 2500 * t / .2) * t) * (t / .2) ** 2; y = np.zeros((int(.9 * SR), 2)); add(y, pan(s * .8, .1), 0); c = T(.4); add(y, pan(sum(a * np.sin(2 * np.pi * f * c) * np.exp(-c * q) for f, a, q in ((3650, 1, 22), (5480, .7, 30), (2210, .5, 26))) + filt(noise(len(c)), 2000, 9000) * np.exp(-c * 160), 0), .19); return norm(verb(y.mean(1), .9, .25))
def cloth():
    t = T(.35); return norm(pan(filt(noise(len(t)), 500, 3500) * np.sin(np.pi * t / .35) ** 2 * (.5 + .5 * slow(len(t), 30)), 0))
def latch():
    y = np.zeros((int(.9 * SR), 2)); add(y, clink() * .8, 0); add(y, lock() * .25, .12); add(y, doorknock() * .7, .02); return norm(y)


def add(buf, x, t):
    a = int(t * SR); s = max(0, -a); a = max(0, a); n = min(len(x) - s, len(buf) - a)
    if n > 0: buf[a:a + n] += x[s:s + n]

key = lambda s: "".join(c for c in unicodedata.normalize("NFD", s.lower()) if c.isalnum())
def clock(sc):
    def at(v):
        if isinstance(v, (int, float)): return float(v)
        m = re.match(r"^(@[^+\s]+?|end|start|[\d.]+%)\s*(?:([+-])\s*([\d.]+))?$", v); off = (-1 if m[2] == "-" else 1) * float(m[3]) if m[2] else 0; h = m[1]
        if h == "end": return sc["duration"] + off
        if h == "start": return off
        if h.endswith("%"): return float(h[:-1]) / 100 * sc["duration"] + off
        w, _, tail = h[1:].partition(":"); w, _, n = w.partition("#"); hits = [x for x in sc["words"] if key(x["text"]) == key(w)]
        return hits[int(n or 1) - 1]["end" if tail == "end" else "start"] + off
    return at


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--episode", default=str(ROOT / "episode.json")); a = ap.parse_args(); ep = pathlib.Path(a.episode); build = ep.parent / "build"
    e = json.loads(ep.read_text("utf-8")); tm = json.loads((build / "timing.json").read_text("utf-8")); total = tm["duration"] + e["video"].get("end_hold", 0); N = int(round(total * SR))
    voice, sr = sf.read(build / "voice.wav"); assert sr == SR; voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
    beds, fx = np.zeros((N, 2)), np.zeros((N, 2)); BED = {"drone": drone, "alarm": alarm, "hum": hum, "birds": birds, "water": water, "under": under, "heartbeat": heartbeat, "drips": drips, "shimmer": shimmer, "footsteps": footsteps, "cave": cave, "wind": wind, "running": running, "wheelbed": wheelbed, "rain": rain, "rainin": rainin, "crickets": crickets, "cicadas": cicadas, "heels": heels, "chop": chop}
    ONE = {"hit": hit, "boom": boom, "splash": splash, "knocks": knock, "clink": clink, "whoosh": whoosh, "riser": riser, "drip": drip, "tick": tick, "lock": lock, "swell": swell, "powerdown": powerdown, "slam": slam, "groan": groan, "tune": tune, "tuneback": tuneback, "snuff": snuff, "strike": strike, "thud": thud, "shout": shout, "doorknock": doorknock, "thunder": thunder, "boltslide": boltslide, "scream": scream, "creak": creak, "snip": snip, "cloth": cloth, "latch": latch}
    for sc, s in zip(tm["scenes"], e["scenes"]):
        at = clock(sc)
        for q in s.get("sound", []):
            k, g = q["type"], q.get("gain", 1)
            if k in BED:
                a0, b0 = at(q.get("from", 0)), at(q.get("to", "end")); last = sc is tm["scenes"][-1] and q.get("to", "end") == "end"; d = b0 - a0 + (e["video"].get("end_hold", 0) if last else 0); fi, fo = q.get("fade", [.12, .18]); y = BED[k](d + (0 if last else fo * .6)); y = np.stack([fade(y[:, c], fi, fo) for c in (0, 1)], 1); add(beds, y * g, sc["start"] + a0)
            elif k == "wheel":  # clicks of the roulette, same formula as src/set_roulette.js, two per cell
                stop, n = at(s["options"]["stop"]), s["options"].get("turns", 14); tt = np.linspace(0, stop, 6000); pos = (n + .43) * (1 - (1 - tt / stop) ** 1.7) * 2
                for i in range(1, int(pos[-1]) + 1): add(fx, wtick(i / pos[-1]) * g * (.8 + .4 * i / pos[-1]), sc["start"] + float(np.interp(i, pos, tt)))
            elif k == "selector":
                o = s["options"]["selector"]; n = next(i for i, c in enumerate(s["options"]["cells"]) if c.get("broken")) - o.get("from", 0); t0, t1 = at(o["start"]), at(o["stop"])
                for i in range(1, n + 1): add(fx, (lock() if i == n else tick() * .5) * g, sc["start"] + t0 + (t1 - t0) * i / n - (0 if i == n else .03))
            else:
                for t in q.get("at", []): add(fx, ONE[k]() * g, sc["start"] + at(t) - q.get("lead", 0))
    # ---- voice: clean low end, gentle compression, presence
    v = filt(voice, 75); env = np.sqrt(np.convolve(v ** 2, np.ones(1200) / 1200, "same") + 1e-9); v = v * np.minimum(1, (.09 / np.maximum(env, 1e-4)) ** .45 * 1.0) + filt(v, 2600, 9000) * .22; act = env > .012; v *= .125 / np.sqrt((v[act] ** 2).mean())
    # ---- duck everything under the voice
    k = np.convolve((env > .012).astype(float), np.ones(int(.16 * SR)) / int(.16 * SR), "same"); k = np.clip(k * 1.6, 0, 1); duck = lambda amount: (1 - (1 - db(amount)) * k)[:, None]
    m = e.get("mix", {}); beds = beds * db(m.get("beds", -17)) * duck(m.get("duck", -8)); fx = fx * db(m.get("effects", -7)) * duck(m.get("duck_effects", -5)); mix = beds + fx + v[:, None]
    rms = lambda x, w: 10 * np.log10((x[w] ** 2).mean() + 1e-12)
    print("voice above background, per scene (dB):", {sc["id"]: round(float(rms(v, slice(int(sc["start"] * SR), int((sc["start"] + sc["duration"]) * SR)) if False else np.flatnonzero(act[int(sc["start"] * SR):int((sc["start"] + sc["duration"]) * SR)]) + int(sc["start"] * SR)) - rms((beds + fx).mean(1), np.flatnonzero(act[int(sc["start"] * SR):int((sc["start"] + sc["duration"]) * SR)]) + int(sc["start"] * SR))), 1) for sc in tm["scenes"]})
    mix = np.tanh(mix * 1.15) / 1.15; f = int(.12 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None]; sf.write(build / "premix.wav", mix.astype(np.float32), SR, subtype="FLOAT")
    # ---- TikTok level: -14 LUFS, two passes so nothing pumps
    lu = e["video"].get("lufs", -14); base = f"loudnorm=I={lu}:TP=-1.5:LRA=11"; r = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(build / "premix.wav"), "-af", base + ":print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr; j = json.loads(r[r.rindex("{"):r.rindex("}") + 1])
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(build / "premix.wav"), "-af", f"{base}:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true,aresample=192000,alimiter=limit=0.74:level=false:attack=2:release=60", "-ar", str(SR), str(build / "mix.wav")], check=True)
    print(f"mix: {total:.2f}s, was {j['input_i']} LUFS, now {lu}")


if __name__ == "__main__":
    main()
