import json, subprocess, os, mido, numpy as np, soundfile as sf
TL = json.load(open('timeline.json')); L = {l['id']: l for l in TL['lines']}; SC = {s['name']: s for s in TL['scenes']}; SR = 48000; os.makedirs('audio/mus', exist_ok=True)
s = lambda i: L[i]['start']; e = lambda i: L[i]['end']; b = lambda n: SC[n]['start']; z = lambda n: SC[n]['end']
N = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def P(n): # 'F#4'
    if isinstance(n, (int, np.integer)): return int(n)
    o = int(n[-1]); k = N[n[0]] + (1 if '#' in n else -1 if 'b' in n[1:] else 0); return 12 * (o + 1) + k
class Seg:
    def __init__(q, name, t0, t1, bpm, fade=.25, gain=1.0): q.name, q.t0, q.t1, q.b, q.ev, q.ch, q.fade, q.g = name, t0, t1, 60 / bpm, [], {}, fade, gain; ALL.append(q)
    def inst(q, prog, vol=100, pan=64, rev=60):
        c = [i for i in range(16) if i != 9][len(q.ch)]; q.ch[len(q.ch)] = c
        q.ev += [(0, 0, mido.Message('program_change', channel=c, program=prog)), (0, 0, mido.Message('control_change', channel=c, control=7, value=vol)), (0, 0, mido.Message('control_change', channel=c, control=10, value=pan)), (0, 0, mido.Message('control_change', channel=c, control=91, value=rev))]; return c
    def n(q, c, beat, dur, p, v=90):
        for x in (p if isinstance(p, (list, tuple)) else [p]):
            x = P(x); q.ev += [(beat * q.b, 1, mido.Message('note_on', channel=c, note=x, velocity=int(max(1, min(127, v))))), ((beat + dur * .97) * q.b, 0, mido.Message('note_off', channel=c, note=x, velocity=0))]
    def d(q, beat, p, v=100): q.n(9, beat, .2, p, v)
    def beats(q): return (q.t1 - q.t0) / q.b
    def render(q):
        end = (q.t1 - q.t0); m = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000)); last = 0
        for t, _, msg in sorted([x for x in q.ev if x[0] < end + .01 or x[2].type == 'note_off'], key=lambda x: (x[0], x[1])): k = round(t * 960); tr.append(msg.copy(time=k - last)); last = k
        f = f'audio/mus/{q.name}'; m.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '0.7', '-r', str(SR), '-F', f + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', f + '.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        x, _ = sf.read(f + '.wav'); n = int((end + q.fade) * SR); x = np.pad(x, ((0, max(0, n - len(x))), (0, 0)))[:n]; k = int(q.fade * SR); x[-k:] *= np.linspace(1, 0, k)[:, None] ** 1.5; return x * q.g
ALL = []; tri = lambda r, m=0: [r, r + (3 if m else 4), r + 7]
def loop(q, per, fn):
    i = 0
    while i * per < q.beats(): fn(i, i * per); i += 1
def epic(q, chords, lead=None, drive=2, choir=1, t_from=0):
    st, br, ch, lo, vi = q.inst(48, 100), q.inst(61, 104, 50), q.inst(52, 96 if choir else 0, 74, 100), q.inst(43, 110), q.inst(45, 84, 80); tb = q.inst(47, 120)
    def bar(i, t):
        r, m = chords[i % len(chords)]; r = P(r); T = tri(r, m); q.n(st, t, 4, [x + 12 for x in T], 82); q.n(ch, t, 4, [x + 12 for x in T], 88); q.n(lo, t, 4, [r - 12, r - 24], 98); q.n(br, t, 1.4, T, 104); q.n(br, t + 1.5, .5, T, 92); q.n(br, t + 2, 2, T, 100)
        for k in range(4 * drive): q.n(vi, t + k / drive, .4 / drive * 2, (T + [r + 12])[[0, 2, 1, 2][k % 4]] + 12, 90 if k % drive == 0 else 70)
        for k, v in ((0, 118), (1.5, 88), (2, 108), (3, 90), (3.5, 96)): q.n(tb, t + k, .5, r - 12, v)
        q.d(t, 49 if i % 2 == 0 else 57, 100); q.d(t, 36, 118); q.d(t + 2, 36, 108); q.d(t + 1.5, 41, 90); q.d(t + 3, 43, 96); q.d(t + 3.5, 41, 100)
    loop(q, 4, bar)
    if lead:
        ld = q.inst(60, 112, 58); t = t_from
        for p, d in lead:
            if p: q.n(ld, t, d, [p, P(p) - 12], 108)
            t += d
# --- intro
q = Seg('title', 0, z('title') + .1, 104, .5); epic(q, [('D3', 1), ('Bb2', 0), ('F3', 0), ('C3', 0)], [('D5', 1.5), ('E5', .5), ('F5', 1), ('A5', 1), ('G5', 1.5), ('F5', .5), ('D5', 2), ('C5', 1.5), ('F5', .5), ('A5', 2), ('G5', 1), ('E5', 1), ('C5', 2)])
q = Seg('oby1', b('obyvacka') + .1, s('o3') - .05, 84, .4, .75); st, hp, lo = q.inst(48, 78), q.inst(46, 100), q.inst(43, 90)
loop(q, 4, lambda i, t: (lambda r, m: (q.n(st, t, 4, [x + 12 for x in tri(P(r), m)], 66), q.n(lo, t, 4, P(r) - 12, 78), [q.n(hp, t + k * .5, .5, (tri(P(r), m) + [P(r) + 12])[[0, 1, 2, 3, 2, 1, 2, 1][k]] + 12, 76) for k in range(8)], q.d(t, 41, 60)))(*[('D3', 1), ('Bb2', 0), ('G2', 1), ('A2', 0)][i % 4]))
q = Seg('oby2', s('o3') - .05, s('o6'), 60, .15, 1.0); tr, lo, bs, bell = q.inst(44, 100), q.inst(43, 116), q.inst(52, 84), q.inst(14, 96); n = q.beats()
q.n(lo, 0, n, ['D1', 'D2'], 86); q.n(tr, 1, n - 1, ['D5', 'Eb5'], 58)
for i in range(int(n)): q.n(lo, i, .16, 'D1', 112); q.n(lo, i + .24, .16, 'D1', 90)
k = [w for w in L['o3']['words'] if w['w'].startswith('niekto')][0]['t'] - q.t0; q.n(tr, k, 1.6, ['D6', 'Eb6', 'G#5', 'A5'], 122); q.n(bs, k, 2.6, ['D4', 'Eb4', 'A4'], 112); q.d(k, 49, 127); q.d(k, 36, 127); q.n(bell, k, 3, 'D3', 118)
m = s('o5') - q.t0; [q.n(tr, m + j * .33, .34, 62 + j, 70 + j * 5) for j in range(int((n - m) / .33))]
q = Seg('oby3', s('o6'), z('obyvacka') + .1, 170, .3); xy, st, tu = q.inst(13, 110), q.inst(48, 96), q.inst(58, 104); loop(q, 1, lambda i, t: (q.n(tu, t, .4, ['D2', 'A2'][i % 2], 100), q.n(xy, t, .25, 74 + [0, 3, 7, 10, 12, 10, 7, 3][i % 8], 104), q.n(xy, t + .5, .25, 75 + [0, 3, 7, 10, 12, 10, 7, 3][i % 8], 90), q.d(t + .5, 38, 70), q.d(t, 36, 90)))
# --- kitchen
q = Seg('kuch1', b('kuchyna') + .1, s('k2') - .08, 90, .1); ch, sy = q.inst(52, 100, 64, 110), q.inst(99, 100); n = q.beats(); [q.n(ch, i * .5, .6, [60 + i, 63 + i, 67 + i], 60 + i * 6) for i in range(int(n * 2))]; [q.n(sy, i * .25, .3, 60 + (i * 7) % 24, 70) for i in range(int(n * 4))]
q = Seg('kuch2', s('k2') - .08, s('k3') - .1, 100, .6, 1.1); epic(q, [('C3', 1), ('Ab2', 0)], None)
q = Seg('kuch3', s('k3') - .1, s('k5') - .15, 112, .2, .85); bn, pz, th, cl = q.inst(70, 108), q.inst(45, 100), q.inst(53, 84, 64, 110), q.inst(8, 80)
def f(i, t):
    r = [48, 51, 47, 50][i % 4]; [q.n(bn, t + k, .4, r + d, 96) for k, d in ((0, 0), (.75, 6), (1.5, 0), (2, -1), (3, 6))]; [q.n(pz, t + k + .5, .3, [r + 12, r + 15, r + 18], 74) for k in range(4)]; q.n(th, t, 2, r + 30, 70); q.n(th, t + 2, 2, r + 31, 70); q.n(cl, t + 3.5, .5, r + 42, 80); q.d(t, 42, 60); q.d(t + 2, 42, 60)
loop(q, 4, f)
q = Seg('kuch4', s('k5') - .15, s('k5') + (L['k5']['words'][4]['t'] - s('k5')) - .05, 100, .1, .8); fl, ha = q.inst(73, 96), q.inst(46, 96); loop(q, 4, lambda i, t: ([q.n(ha, t + k * .5, .6, [60, 64, 67, 72, 76, 72, 67, 64][k], 78) for k in range(8)], [q.n(fl, t + a, d, p, 84) for a, d, p in ((0, 1, 'E5'), (1, .5, 'G5'), (1.5, 1.5, 'C6'), (3, 1, 'B5'))]))
q = Seg('kuch5', L['k5']['words'][4]['t'] - .05, z('kuchyna') + .1, 172, .15, .9); st, br, xy = q.inst(48, 100), q.inst(61, 96), q.inst(13, 100); loop(q, 2, lambda i, t: ([q.n(st, t + k * .5, .3, 57 + (i % 4) + [0, 3, 7, 3][k], 96) for k in range(4)], q.n(br, t, .4, [45 + i % 4, 52 + i % 4], 104), q.n(xy, t + 1, .3, 81 + i % 4, 96), q.d(t, 36, 110), q.d(t + 1, 38, 90), q.d(t + .5, 42, 70), q.d(t + 1.5, 42, 70)))
# --- soup: western, heaven, alarm
eat = e('p1') + 1.0
q = Seg('pol1', b('polievka') + .1, eat, 72, .4, 1.0); gt, wh, bl, st = q.inst(26, 116, 50), q.inst(78, 96, 70, 100), q.inst(14, 110, 64, 110), q.inst(48, 66); q.n(st, 0, q.beats(), ['A3', 'E4'], 56)
mel = [(0, .33, 'A4'), (.33, .33, 'E5'), (.66, 1.6, 'D5'), (2.6, .33, 'C5'), (3, 1.6, 'E5')]
loop(q, 5, lambda i, t: ([q.n(wh, t + a, d, p, 92) for a, d, p in mel], [q.n(gt, t + a, .5, p, 100) for a, p in ((0, 'A2'), (.5, 'A2'), (1, 'E3'), (2, 'G2'), (3, 'A2'), (3.5, 'E3'), (4, 'C3'))])); q.n(bl, q.beats() - 1.6, 1.8, 'A3', 120)
q = Seg('pol2', eat, s('p2') - .05, 130, .1, .8); tu, xy = q.inst(58, 112), q.inst(12, 90); loop(q, 2, lambda i, t: (q.n(tu, t, .5, 36 + i % 6, 104), q.n(tu, t + 1, .5, 43 + i % 6, 90), q.n(xy, t + .5, .3, 72 + i % 6, 80), q.n(xy, t + 1.5, .3, 75 + i % 6, 80)))
scratch = e('p3') + .12
q = Seg('pol3', s('p2') - .05, scratch, 92, .03, 1.05); ch, st, ha, br, gl = q.inst(52, 116, 64, 110), q.inst(48, 104), q.inst(46, 104), q.inst(61, 90), q.inst(9, 80)
def f(i, t): r = P(['C4', 'F4', 'G4', 'C5'][i % 4]); T = tri(r); q.n(ch, t, 2, T + [r + 12], 108); q.n(st, t, 2, [x + 12 for x in T] + [r - 24], 96); q.n(br, t, 2, [x - 12 for x in T], 90); [q.n(ha, t + k / 6, .4, T[k % 3] + 12 * (k // 3), 88) for k in range(12)]; q.n(gl, t, 1, r + 24, 84); q.d(t, 49, 90)
loop(q, 2, f)
q = Seg('pol4', s('p4') + .05, z('polievka') + .1, 132, .2, 1.0); br, lo, ch = q.inst(61, 112), q.inst(58, 112), q.inst(52, 90); loop(q, 2, lambda i, t: (q.n(br, t, .7, [50 + i % 3, 56 + i % 3, 62 + i % 3], 114), q.n(lo, t, 1.8, 26 + i % 3, 118), q.n(ch, t, 2, [62 + i % 3, 68 + i % 3], 96), q.d(t, 36, 120), q.d(t + 1, 41, 110), q.d(t + 1.5, 43, 110)))
# --- rice
rice = L['r1']['words'][3]['t'] - .15
q = Seg('ryz1', b('ryza') + .1, rice, 100, .1, .7); xy = q.inst(45, 100); [q.n(xy, i, .3, [72, 79][i % 2], 80) for i in range(int(q.beats()) + 1)]
q = Seg('ryz2', rice, s('r2') - .05, 96, .2, 1.1); epic(q, [('G2', 0), ('Eb3', 0)], None)
q = Seg('ryz3', s('r2') - .05, s('r3') - .1, 184, .1, .85); xy, st, tu, pc = q.inst(13, 112), q.inst(48, 92), q.inst(58, 104), q.inst(72, 88)
def f(i, t): u = min(10, i // 2); [q.n(xy, t + k * .25, .22, 69 + u + [0, 1, 2, 3, 4, 3, 2, 1, 0, 3, 7, 8, 12, 8, 7, 3][k], 98) for k in range(16)]; [q.n(tu, t + k, .4, [33, 40][k % 2] + u, 104) for k in range(4)]; [q.n(st, t + k + .5, .3, [57 + u, 60 + u, 64 + u], 84) for k in range(4)]; [q.d(t + k, 36, 108) or q.d(t + k + .5, 38, 86) for k in range(4)]
loop(q, 4, f)
sw = e('r3') + 2.98
q = Seg('ryz4', s('r3') - .1, sw, 150, .05, 1.0); gt, br, ch, st = q.inst(30, 96, 40), q.inst(61, 104), q.inst(52, 100, 64, 100), q.inst(48, 96)
def f(i, t): r = [40, 40, 43, 41][i % 4]; [q.n(gt, t + k * .5, .4, [r, r + 7], 112 if k in (0, 3, 6) else 88) for k in range(8)]; q.n(br, t, 1.5, [r + 12, r + 19, r + 24], 110); q.n(br, t + 3, 1, [r + 13, r + 20], 104); q.n(ch, t, 4, [r + 24, r + 27, r + 31], 100); [q.n(st, t + k * .25, .25, r + 24 + [0, 3, 7, 12][k % 4], 82) for k in range(16)]; [q.d(t + k, 36, 118) for k in (0, .75, 1.5, 2, 2.75, 3.5)]; [q.d(t + k, 38, 112) for k in (1, 3)]; [q.d(t + k * .5, 42, 74) for k in range(8)]; q.d(t, 49, 104)
loop(q, 4, f)
q = Seg('ryz5', s('r4') - .1, z('ryza') + .1, 138, .4, 1.0); br, st, gl = q.inst(56, 112), q.inst(61, 100), q.inst(9, 84); [q.n(br, a, d, p, 110) for a, d, p in ((0, .5, 'G4'), (.5, .25, 'G4'), (.75, .25, 'G4'), (1, .75, 'C5'), (1.75, .25, 'G4'), (2, .75, 'E5'), (2.75, .25, 'C5'), (3, 3, 'G5'), (6, 3, 'C6'))]; q.n(st, 1, 2, ['C3', 'G3', 'E4'], 96); q.n(st, 3, 3, ['F3', 'A3', 'C4'], 96); q.n(st, 6, 3, ['C3', 'G3', 'C4', 'E4'], 104); [q.d(k, 38, 90) for k in (0, .5, .75, 1, 2, 3)]; q.d(3, 49, 110); q.d(6, 57, 110)
# --- lo-fi scrolling
q = Seg('gauc', b('gauc') + .1, s('g3') - .07, 76, .03, .95); ep, bs, vb = q.inst(4, 104, 64, 80), q.inst(33, 104), q.inst(11, 84, 80, 90)
def f(i, t): r, q7 = [(53, [0, 4, 7, 11]), (52, [0, 3, 7, 10]), (50, [0, 3, 7, 10]), (48, [0, 4, 7, 11])][i % 4]; q.n(ep, t + .02, 1.6, [r + x + 12 for x in q7], 76); q.n(ep, t + 2.5, 1.2, [r + x + 12 for x in q7], 62); q.n(bs, t, 1.4, r - 12, 96); q.n(bs, t + 2.5, 1, r - 5, 84); [q.n(vb, t + a, .8, r + 24 + d, 72) for a, d in ((1, 7), (1.66, 11), (3, 4))]; q.d(t, 36, 92); q.d(t + 2.5, 36, 80); q.d(t + 1, 37, 80); q.d(t + 3, 37, 80); [q.d(t + k * .5 + (.08 if k % 2 else 0), 42, 48) for k in range(8)]
loop(q, 4, f)
q = Seg('gauc2', s('g3') - .05, z('gauc') + .15, 176, .2, .95); br, st, tu = q.inst(61, 112), q.inst(48, 100), q.inst(58, 112); loop(q, 2, lambda i, t: (q.n(br, t, .4, [55 + i % 5, 61 + i % 5, 67 + i % 5], 114), q.n(br, t + .75, .25, [56 + i % 5, 62 + i % 5], 100), [q.n(st, t + k * .25, .25, 67 + i % 5 + [0, 1, 3, 1][k % 4], 92) for k in range(8)], q.n(tu, t, .8, 31 + i % 5, 114), q.d(t, 36, 118), q.d(t + 1, 38, 108), q.d(t + .5, 42, 80), q.d(t + 1.5, 42, 80)))
# --- FRONT SEAT BATTLE: original 80s synth-brass countdown fanfare (own melody)
tam = [w for w in L['a7']['words'] if w['w'].startswith('tam')][0]['t']; beat = e('a1') + .15; bl = .525
q = Seg('auto0', b('auto') + .1, beat, 118, .1, .95); pd, tb = q.inst(90, 104), q.inst(47, 118); q.n(pd, 0, q.beats(), ['A2', 'E3', 'A3', 'C4'], 90); [q.n(tb, i * .5, .4, 33, 60 + i * 4) for i in range(int(q.beats() * 2))]
q = Seg('auto1', beat, tam - .03, 60 / bl if bl < .75 else 120 / bl, .04, 1.05); sb, s2, bs, pd = q.inst(62, 116, 58), q.inst(81, 74, 74), q.inst(38, 114), q.inst(90, 78)
mel = [('A4', .75), ('C5', .25), ('E5', 1), ('D5', .5), ('C5', .5), ('G4', 1), ('A4', .75), ('C5', .25), ('F5', 1), ('E5', .5), ('D5', .5), ('C5', 1), ('D5', .75), ('E5', .25), ('G5', 1), ('F5', .5), ('E5', .5), ('C5', 1), ('B4', 1), ('D5', .5), ('E5', .5), ('E5', 2)]
def f(i, t):
    if i > 0 and (i - 1) % 4 == 0:
        a = t
        for p, d in mel: q.n(sb, a, d, [p, P(p) - 5 if P(p) - 5 in (57, 60, 64, 67) else P(p) - 12], 112); q.n(s2, a, d, p, 84); a += d
    r = [45, 41, 43, 40][(i - 1) % 4] if i else 45; [q.n(bs, t + k * .5, .42, r - (0 if k % 4 else 12), 110) for k in range(8)]; q.n(pd, t, 4, tri(r + 12, r in (45, 40)), 80); [q.d(t + k, 36, 120) for k in range(4)]; [q.d(t + k, 38, 118) or q.d(t + k, 39, 90) for k in (1, 3)] if i else [q.d(t + k, 39, 110) for k in range(4)]; [q.d(t + k * .5, 42, 80) for k in range(8)]; q.d(t, 49, 104) if i % 2 else None; [q.d(t + 3 + k * .25, x, 112) for k, x in enumerate((50, 48, 45, 41))] if i % 4 == 0 else None
loop(q, 4, f)
q = Seg('auto2', tam - .03, s('a9') - .1, 70, .2, 1.0); lo, br, ch = q.inst(58, 118), q.inst(61, 112), q.inst(52, 100); q.n(br, 0, 1.4, ['C#3', 'G3', 'C4', 'F#4'], 120); q.n(lo, 0, q.beats(), ['C#1', 'C#2'], 110); q.n(ch, .2, q.beats(), ['C#4', 'G4', 'C5'], 96); q.d(0, 49, 120); q.d(0, 36, 127)
q = Seg('auto3', s('a9') - .1, z('auto') + .1, 60, .4, 1.0); vl, pn = q.inst(40, 108, 64, 100), q.inst(0, 84, 64, 80); [q.n(vl, a, d, p, 88) for a, d, p in ((0, 1, 'E5'), (1, .5, 'D5'), (1.5, .5, 'C5'), (2, 1.5, 'B4'), (3.5, .5, 'A4'), (4, 2, 'G#4'), (6, 2, 'A4'))]; [q.n(pn, k * 2, 2, c, 66) for k, c in enumerate((['A2', 'E3', 'C4'], ['E2', 'B2', 'G#3'], ['F2', 'C3', 'A3'], ['A2', 'E3', 'C4']))]
# --- the drive
t1, t2, t3, t4 = s('c2') - .1, s('c4') - .1, s('c5') - .1, s('c6') - .1
def polka(q, up=0): ac, tu, cl = q.inst(21, 108), q.inst(58, 112), q.inst(71, 96); m = [72, 76, 79, 76, 77, 74, 71, 74, 72, 79, 76, 72, 74, 71, 72, 72]; loop(q, 2, lambda i, t: (lambda r: (q.n(tu, t, .4, r - 12, 104), q.n(tu, t + 1, .4, r - 17, 96), q.n(ac, t + .5, .3, tri(r), 90), q.n(ac, t + 1.5, .3, tri(r), 90), [q.n(cl, t + k * .5, .42, m[(i * 4 + k) % 16] + up, 92) for k in range(4)], q.d(t, 36, 96), q.d(t + 1, 36, 90), q.d(t + .5, 38, 72), q.d(t + 1.5, 38, 72)))([48, 53, 55, 48][i % 4] + up))
q = Seg('ces0', b('cesta') + .1, t1, 132, .05, .95); polka(q)
q = Seg('ces1', t1, t2, 122, .05, 1.0); br, lo, ch, pf = q.inst(61, 114), q.inst(43, 112), q.inst(52, 92), q.inst(75, 90); loop(q, 4, lambda i, t: (lambda r: ([q.n(br, t + a, d, [r, r + 7, r + 12], 110) for a, d in ((0, 1), (1.5, .5), (2, 1.6))], q.n(lo, t, 4, r - 12, 110), q.n(ch, t, 4, [r + 12, r + 15, r + 19], 90), [q.n(pf, t + 2.5 + k * .25, .25, r + 36 + x, 84) for k, x in enumerate((0, 3, 5, 7))], [q.d(t + k, x, v) for k, x, v in ((0, 41, 120), (.5, 43, 90), (1, 45, 104), (1.5, 41, 112), (2, 41, 118), (2.5, 47, 96), (3, 45, 104), (3.5, 43, 104), (0, 36, 120), (2, 36, 112))]))([45, 41, 43, 45][i % 4]))
q = Seg('ces2', t2, t3, 104, .05, 1.0); ac, fd, bs = q.inst(21, 110), q.inst(110, 100), q.inst(32, 112); loop(q, 3, lambda i, t: (lambda r, m: (q.n(bs, t, .9, r - 12, 108), [q.n(ac, t + k, .5, tri(r + 12, m), 88) for k in (1, 2)], [q.n(fd, t + a, d, r + 24 + x, 98) for a, d, x in ((0, 1, 7), (1, .5, 5), (1.5, .5, 3 if m else 4), (2, 1, 0))], q.d(t, 36, 110), q.d(t + 1, 39, 80), q.d(t + 2, 39, 80)))(*[(45, 1), (43, 0), (41, 0), (40, 0)][i % 4]))
q = Seg('ces3', t3, t4, 120, .05, 1.0); ar, pd, th, bs = q.inst(81, 80), q.inst(89, 108, 64, 110), q.inst(85, 90, 64, 110), q.inst(38, 104); loop(q, 4, lambda i, t: (lambda r: ([q.n(ar, t + k * .25, .22, r + 12 + [0, 7, 12, 14, 16, 14, 12, 7][k % 8], 84) for k in range(16)], q.n(pd, t, 4, [r, r + 7, r + 14], 92), q.n(th, t, 2, r + 28, 80), q.n(th, t + 2, 2, r + 26, 80), q.n(bs, t, 3.6, r - 12, 104), q.d(t, 36, 100), q.d(t + 2, 38, 84)))([48, 44, 46, 48][i % 4]))
q = Seg('ces4', t4, z('cesta') + .1, 100, .2, .9); polka(q, -3)
# --- Korzo, New York
kz = L['z1']['words'][-1]['t'] - .1; ny = s('z2') - .1
q = Seg('kor0', b('korzo') + .1, kz, 140, .05, .9); st, sn = q.inst(48, 100), q.inst(47, 112); [q.n(st, k * .25, .25, 55 + k // 2, 70 + k * 2) for k in range(int(q.beats() * 4))]; [q.d(k * .25, 38, 50 + k * 3) for k in range(int(q.beats() * 4))]
q = Seg('kor1', kz, ny, 126, .05, 1.0); br, st = q.inst(61, 116), q.inst(48, 104); [q.n(br, a, d, c, 116) for a, d, c in ((0, .9, ['C4', 'E4', 'G4', 'C5']), (1, .3, ['C4', 'E4', 'G4']), (1.5, .3, ['D4', 'F4', 'A4']), (2, 2.5, ['E4', 'G4', 'C5', 'E5']))]; q.n(st, 0, 4, ['C3', 'G3', 'C5', 'E5'], 96); q.d(0, 49, 118); q.d(0, 36, 120); q.d(2, 57, 110)
q = Seg('kor2', ny, z('korzo') + .1, 148, .3, 1.05); tp, tb, bs, pn, sx = q.inst(56, 108, 80), q.inst(57, 108, 48), q.inst(32, 116), q.inst(0, 92), q.inst(65, 96)
def f(i, t): r = [48, 57, 50, 55][i % 4]; w = [r - 12, r - 8, r - 5, r - 3]; [q.n(bs, t + k, .9, w[k], 104) for k in range(4)]; [q.n(tp, t + a, d, [r + 16, r + 19, r + 22], 108) or q.n(tb, t + a, d, [r + 4, r + 10], 104) for a, d in ((0, .4), (1.66, .3), (3, .8))]; q.n(pn, t + 2.66, .3, [r + 10, r + 16, r + 21], 88); [q.n(sx, t + a, .33, r + 12 + x, 96) for a, x in ((.66, 7), (1, 9), (2, 12), (2.33, 10))]; [q.d(t + k, 51, 92) or q.d(t + k + .66, 51, 70) for k in range(4)]; q.d(t + 1, 38, 80); q.d(t + 3, 38, 86); q.d(t, 36, 96); q.d(t + 3.66, 36, 90)
loop(q, 4, f)
# --- mall: elevator bossa with hard stops
def bossa(q, k0=0):
    gt, fl, bs, ep = q.inst(24, 104), q.inst(73, 92), q.inst(32, 104), q.inst(4, 76); m = [(0, 1.5, 11), (1.5, .5, 9), (2, 1, 7), (3, 1, 4), (4, 2.5, 9), (6.5, .5, 7), (7, 1, 5)]
    def f(i, t): r = [53, 50, 55, 48][i % 4] + k0; c = [r, r + (4 if i % 4 in (0, 3) else 3 if i % 4 == 1 else 4), r + 7, r + (11 if i % 4 in (0, 3) else 10)]; [q.n(gt, t + a, .4, [x + 12 for x in c[1:]], 80) for a in (0, 1, 1.75, 2.5, 3.25)]; q.n(bs, t, 1.4, r - 12, 96); q.n(bs, t + 1.5, .5, r - 5, 84); q.n(bs, t + 2, 1.4, r - 5, 92); [q.d(t + a, 37, 72) for a in (0, .75, 1.5, 2.5, 3.25)]; [q.d(t + a * .5, 42, 48) for a in range(8)]; [q.n(fl, t + a, d, 72 + k0 + x, 80) for a, d, x in m if a < 4] if i % 2 == 0 else [q.n(fl, t + a - 4, d, 72 + k0 + x, 80) for a, d, x in m if a >= 4]
    loop(q, 4, f)
q = Seg('obc0', b('obchody') + .1, s('s2') - .1, 128, .05, .95); bossa(q)
for i, (a, bb, kk) in enumerate(((s('s3') - 1.15, s('s3') - .05, 0), (s('s4') - 1.05, s('s4') - .05, 2), (s('s5') - .75, s('s6') - .05, 4))): q = Seg(f'obc{i+1}', a, bb, 132, .04, .95); bossa(q, kk)
for i, (l, en) in enumerate((('s3', s('s4') - 1.05), ('s4', s('s5') - .75), ('s6', z('obchody') + .1))): q = Seg(f'obh{i}', s(l) - .05, en, 120, .3, .9); br, tu = q.inst(61, 116), q.inst(58, 116); q.n(br, 0, .5, [48 + i * 2, 54 + i * 2, 60 + i * 2, 66 + i * 2], 122); q.n(tu, 0, .8, 30 + i * 2, 120); q.d(0, 49, 116); q.d(0, 36, 125); k = (e(l) - q.t0) / q.b; [q.n(q_, k + j * .5, .5 if j < 2 else 1.2, [58 - j + i * 2], 100) for j in range(3) for q_ in [tu + 0 if False else br]]
# --- food
q = Seg('hla0', b('hlad') + .1, s('h5') - .1, 108, .03, .9); pz, cl, st = q.inst(45, 108), q.inst(71, 96), q.inst(48, 70); loop(q, 2, lambda i, t: (lambda r: (q.n(pz, t, .4, r, 96), q.n(pz, t + 1, .4, r + 7, 86), q.n(pz, t + .5, .3, [r + 16, r + 19], 80), q.n(pz, t + 1.5, .3, [r + 16, r + 19], 80), q.n(cl, t, .9, r + 24 + [0, 4, 7, 12][i % 4], 84), q.n(cl, t + 1, .5, r + 26, 74), q.n(st, t, 2, [r + 12, r + 16], 60)))(48 + i % 8))
ch0 = s('h6') - .15; ea = e('h6') + .15
q = Seg('hla1', ch0, ea, 88, .1, 1.1); ch, st, ha, br = q.inst(52, 118, 64, 115), q.inst(48, 106), q.inst(46, 104), q.inst(61, 98); loop(q, 2, lambda i, t: (lambda r: (q.n(ch, t, 2, tri(r) + [r + 12], 112), q.n(st, t, 2, [r + 12, r + 16, r + 19, r - 24], 98), q.n(br, t, 2, [r - 12, r - 5], 92), [q.n(ha, t + k / 6, .4, tri(r)[k % 3] + 12 * (k // 3), 88) for k in range(12)], q.d(t, 49, 92)))([60, 65, 67, 72][i % 4]))
q = Seg('hla2', ea, s('h7') - .12, 156, .1, 1.0); polka(q, 5)
q = Seg('hla3', s('h7') - .12, z('hlad') + .1, 76, .4, 1.0); mn, ac, bs, bl = q.inst(105, 100), q.inst(21, 88), q.inst(32, 104), q.inst(14, 90); loop(q, 4, lambda i, t: (lambda r, m: (q.n(bs, t, 1, r - 12, 104), q.n(bs, t + 2, 1, r - 5, 92), q.n(ac, t + 1, .7, tri(r + 12, m), 78), q.n(ac, t + 3, .7, tri(r + 12, m), 78), [q.n(mn, t + k * .25, .24, r + 24 + [7, 7, 8, 8, 7, 7, 3, 3, 5, 5, 3, 3, 2, 2, 0, 0][k], 88) for k in range(16)], q.n(bl, t, 3, r, 88)))(*[(45, 1), (41, 0), (40, 0), (45, 1)][i % 4]))
# --- home, pate, end
q = Seg('dom0', b('domov') + .1, s('d3') - .15, 72, .5, 1.0); pn, st, ha = q.inst(0, 104, 64, 80), q.inst(48, 88), q.inst(60, 70, 60, 100); mm = [(0, 1.5, 'E5'), (1.5, .5, 'D5'), (2, 1, 'C5'), (3, 1, 'G4'), (4, 1.5, 'A4'), (5.5, .5, 'C5'), (6, 2, 'D5'), (8, 1.5, 'E5'), (9.5, .5, 'G5'), (10, 1, 'F5'), (11, 1, 'E5'), (12, 4, 'C5')]
loop(q, 4, lambda i, t: (lambda r, m: (q.n(st, t, 4, tri(r + 12, m), 70), [q.n(pn, t + k * .5, .8, (tri(r, m) + [r + 12])[[0, 2, 3, 2, 1, 2, 3, 2][k]], 68) for k in range(8)], q.n(ha, t, 4, r + 12, 60)))(*[(48, 0), (45, 1), (41, 0), (43, 0)][i % 4])); [q.n(pn, t, d, p, 92) for t, d, p in mm]
q = Seg('dom1', s('d4') - .5, z('domov'), 60, .05, 1.0); tr, lo, ch, bl = q.inst(44, 96), q.inst(43, 116), q.inst(52, 92, 64, 110), q.inst(14, 108); n = q.beats(); q.n(lo, 0, n, ['C1', 'C2'], 96); q.n(ch, .3, n, ['C4', 'F#4'], 82); q.n(tr, 1, n - 1, ['B4', 'C5'], 56); k = e('d4') + .5 - q.t0; [q.n(tr, k + j * .1, .12, 72 + j, 90 + j * 2) for j in range(18)]; q.n(bl, k, 2, 'C3', 118); [q.n(lo, i * .9, .15, 'C1', 110) for i in range(int(n / .9))]
q = Seg('konec', b('koniec') + .2, z('koniec'), 104, .5, 1.1); br, st, ch, tb, tu = q.inst(61, 114), q.inst(48, 104), q.inst(52, 100, 64, 100), q.inst(47, 118), q.inst(58, 112); [q.n(br, a, d, c, 114) for a, d, c in ((0, .7, ['G3', 'B3', 'D4', 'G4']), (.75, .25, ['G3', 'B3', 'D4']), (1, 2.4, ['C3', 'G3', 'C4', 'E4', 'G4']))]; q.n(st, 1, 3, ['C4', 'E4', 'G4', 'C5'], 100); q.n(ch, 1, 3, ['C4', 'E4', 'G4', 'C5'], 104); q.n(tb, 0, .6, 43, 112); q.n(tb, 1, 1, 36, 122); q.d(1, 49, 120); [q.n(tu, 4 + k * .5, .35, p, 108) for k, p in enumerate((36, 31))]
out = np.zeros((int((TL['dur'] + 2) * SR), 2))
for q in ALL: x = q.render(); i = int(q.t0 * SR); x = x[:len(out) - i]; out[i:i + len(x)] += x
sf.write('audio/music.wav', out / max(1, np.abs(out).max()), SR, subtype='PCM_24'); print('segments', len(ALL), 'peak', np.abs(out).max().round(2))
