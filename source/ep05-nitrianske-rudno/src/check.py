import json, numpy as np, soundfile as sf
TL = json.load(open('timeline.json')); SR = 48000; m, _ = sf.read('audio/mix.wav'); mu = sf.read('audio/music.wav')[0]; fx = sf.read('audio/sfx.wav')[0] * 1.6; db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9); bad = []
for l in TL['lines']:
    a, b = int(l['start'] * SR), int(l['end'] * SR); v = sf.read(f"audio/voice/{l['id']}.wav")[0]; v = v / np.sqrt(np.mean(v[np.abs(v) > .02] ** 2)) * .17; bg = mu[a:b] * .62 * .34 + fx[a:b] * .55 * .6; d = db(v) + 2 - db(bg); (d < 8) and bad.append((l['id'], round(d, 1)))
print('lines with <8 dB voice margin:', bad); print('peak', np.abs(m).max().round(3), 'len', len(m) / SR, 'timeline', round(TL['dur'], 2))
print({s['name']: round(db(m[int(s['start'] * SR):int(s['end'] * SR)]), 1) for s in TL['scenes']}); gaps = [(round(i / 10, 1)) for i in range(int(len(m) / SR * 10) - 3) if db(m[int(i * SR / 10):int((i + 3) * SR / 10)]) < -55]; print('near-silent:', gaps[:20])
