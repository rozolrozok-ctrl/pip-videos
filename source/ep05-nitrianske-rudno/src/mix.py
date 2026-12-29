import json, numpy as np, soundfile as sf, subprocess
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
SR = 48000; TL = json.load(open('timeline.json')); N = int(TL['dur'] * SR); R = np.random.default_rng(3)
mus = sf.read('audio/music.wav')[0]; fx = sf.read('audio/sfx.wav')[0] * 1.6; pad = lambda x: np.pad(x, ((0, max(0, N - len(x))), (0, 0)))[:N]; mus, fx = pad(mus), pad(fx)
vo = np.zeros(N); G = {'N': 1.0, 'B': .95, 'F': 1.05, 'T': .95, 'O': 1.0, 'OF': 1.05}; SPACE = {'k2': .5, 'o3': .35, 't1': .35, 't2': .25, 'g3': .3, 'h5': .35, 'z1': .2, 'z2': .3, 'a1': .3, 'p2': .3, 'p3': .35, 'c5': .3, 'd4': .3, 'k1': .3}
ir = R.standard_normal((int(1.6 * SR), 2)) * np.exp(-np.arange(int(1.6 * SR)) / SR * 4)[:, None]; ir = sosfilt(butter(2, [250, 5000], 'bp', fs=SR, output='sos'), ir, axis=0); ir /= np.sqrt((ir ** 2).sum(0)); wet = np.zeros((N, 2))
rms = lambda x: np.sqrt(np.mean(x[np.abs(x) > .02] ** 2))
for l in TL['lines']:
    x = sf.read(f"audio/voice/{l['id']}.wav")[0]; x = x / rms(x) * .17 * G[l['who']]; i = int(l['start'] * SR); x = x[:N - i]; vo[i:i + len(x)] += x
    if l['id'] in SPACE: y = np.stack([fftconvolve(x, ir[:, k]) for k in (0, 1)], 1)[:N - i] * SPACE[l['id']]; wet[i:i + len(y)] += y
vo = np.tanh(vo * 1.25) / 1.1
env = np.abs(vo); a = np.exp(-1 / (.18 * SR)); env = lfilter([1 - a], [1, -a], env); k = np.clip(env / .05, 0, 1); k = lfilter([1 - np.exp(-1 / (.05 * SR))], [1, -np.exp(-1 / (.05 * SR))], k)
# adaptive extra ducking: keep the background at least 9.5 dB under every spoken line
db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9); xd = np.zeros(N); rep = {}
for l in TL['lines']:
    i, j = int(l['start'] * SR), int(l['end'] * SR); bg = mus[i:j] * (.62 * (1 - .5 * k[i:j]))[:, None] + fx[i:j] * (.55 * (1 - .28 * k[i:j]))[:, None]; m = db(vo[i:j] * 1.25) - db(bg); need = max(0, 9.5 - m); rep[l['id']] = round(m + need, 1); a0, a1 = max(0, i - int(.06 * SR)), min(N, j + int(.05 * SR)); xd[a0:a1] = np.maximum(xd[a0:a1], need)
g = np.exp(-1 / (.045 * SR)); xd = lfilter([1 - g], [1, -g], lfilter([1 - g], [1, -g], xd)[::-1])[::-1]; xg = (10 ** (-xd / 20))[:, None]; mus, fx = mus * xg, fx * xg; print('min voice margin dB', min(rep.values()))
mix = mus * (.62 * (1 - .5 * k))[:, None] + fx * (.55 * (1 - .28 * k))[:, None] + vo[:, None] * 1.25 + wet
sf.write('audio/mix_raw.wav', mix / max(1, np.abs(mix).max()) * .98, SR, subtype='PCM_24')
subprocess.run('ffmpeg -v error -y -i audio/mix_raw.wav -af "acompressor=threshold=-16dB:ratio=2.2:attack=8:release=160,loudnorm=I=-14:TP=-1.2:LRA=9,alimiter=limit=0.89,aresample=48000" audio/mix.wav', shell=True, check=True)
v = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9); act = k > .6; print('during speech dB: voice %.1f music %.1f fx %.1f' % (v(vo[act] * 1.25), v((mus[:, 0] * .62 * (1 - .5 * k))[act]), v((fx[:, 0] * .55 * (1 - .28 * k))[act])))
