# usage: voice.py espeak|piper [model.onnx]  -> audio/voice/*.wav (48k mono) + voice.json (duration, envelope @30fps)
import json, subprocess, sys, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
eng = sys.argv[1]; model = sys.argv[2] if len(sys.argv) > 2 else None
S = json.load(open('src/script.json')); SR = 48000; os.makedirs('audio/raw', exist_ok=True)
# per voice: (piper length_scale, noise, pitch semitones, espeak pitch, espeak speed, tempo)
V = {'N': dict(ls=1.0, st=-4.0, ep=28, es=165), 'B': dict(ls=1.12, st=3.2, ep=85, es=140), 'F': dict(ls=.98, st=-7.5, ep=5, es=165),
     'T': dict(ls=1.0, st=1.6, ep=62, es=160), 'O': dict(ls=.98, st=-5.2, ep=18, es=180)}
SAY = {"McDonald's?": 'Mek Donalds?', 'KFC?': 'Ká ef cé?', 'Burger King?': 'Burger King?'}
if eng == 'piper':
    from piper import PiperVoice, SynthesisConfig
    pv = PiperVoice.load(model)
def tts(txt, v, out):
    if eng == 'espeak': subprocess.run(['espeak-ng', '-v', 'sk', '-p', str(v['ep']), '-s', str(v['es']), '-w', out, txt], check=True)
    else:
        import wave
        with wave.open(out, 'wb') as w: pv.synthesize_wav(txt, w, syn_config=SynthesisConfig(length_scale=v['ls'] , noise_scale=.75, noise_w_scale=.85))
def load(p):
    x, sr = sf.read(p); x = x if x.ndim == 1 else x.mean(1); return resample_poly(x, SR, sr) if sr != SR else x
def pitch(inp, out, st):  # pitch AND formant shift (gives a different "person"), duration kept
    r = 2 ** (st / 12); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', inp, '-af', f'aresample=48000,asetrate={int(48000*r)},aresample=48000,atempo={1/r:.5f}', out], check=True)
def trim(x, th=.012):
    i = np.where(np.abs(x) > th * np.abs(x).max())[0]; return x[max(0, i[0] - 900): i[-1] + 2400]
def finish(x, who):
    x = sosfilt(butter(2, 70, 'hp', fs=SR, output='sos'), x)
    if who in 'N': x = x + .35 * sosfilt(butter(2, [90, 220], 'bp', fs=SR, output='sos'), x) + .25 * sosfilt(butter(2, [2500, 7000], 'bp', fs=SR, output='sos'), x)
    if who in 'FO': x = np.tanh(x / np.abs(x).max() * 1.8)
    x = x / (np.abs(x).max() + 1e-9); x = np.tanh(x * 1.7); return x / np.abs(x).max() * .89
R = {}
for l in S:
    who = l['who']; txt = l.get('say') or SAY.get(l['text'], l['text']); parts = []
    if eng == 'espeak' or True: txt = txt.replace('KUCHYŇA', 'Kuchyňa').replace('IDEME DO PRIEVIDZE', 'Ideme do Prievidze').replace('HOVNO', 'Hovno').replace('KORZO', 'Korzo').replace('MERE', 'Mére')
    for w in (who if who == 'OF' else [who]):
        v = V[w]; raw = f"audio/raw/{l['id']}_{w}.wav"; tts(txt, v, raw); sh = raw.replace('.wav', '_p.wav'); pitch(raw, sh, v['st'] if eng == 'piper' else v['st'] * .35); parts.append(finish(trim(load(sh)), w))
    n = max(map(len, parts)); x = sum(np.pad(p, (0, n - len(p))) for p in parts) / len(parts)
    x = x / np.abs(x).max() * .89; sf.write(f"audio/voice/{l['id']}.wav", x, SR)
    h = SR // 30; env = [float(np.sqrt(np.mean(x[i:i + h] ** 2))) for i in range(0, len(x), h)]; m = np.percentile(env, 92); R[l['id']] = dict(dur=len(x) / SR, env=[round(min(1, e / m), 3) for e in env])
json.dump(R, open('audio/voice.json', 'w')); print(round(sum(r['dur'] for r in R.values()), 1), 's of speech')
