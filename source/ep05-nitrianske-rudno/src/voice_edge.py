# Slovak neural voices + exact word timings -> audio/voice/*.wav, audio/voice.json
import asyncio, json, os, subprocess, re, sys, numpy as np, soundfile as sf, edge_tts
sys.argv = ['x', 'espeak']; src = open('src/voice.py').read().split('R = {}')[0]; exec(src)
E = {'N': ('sk-SK-LukasNeural', '+4%', '-6Hz', -.9), 'B': ('sk-SK-ViktoriaNeural', '-12%', '+18Hz', 2.2), 'F': ('sk-SK-LukasNeural', '+10%', '-12Hz', -4.2), 'T': ('sk-SK-LukasNeural', '-4%', '+34Hz', 2.4), 'O': ('sk-SK-LukasNeural', '+12%', '+4Hz', .8)}
SAY = {"McDonald's?": 'Mekdonalds?', 'KFC?': 'Ká ef cé?', 'Burger King?': 'Burger King?', 'KUCHYŇA!': 'Kuchyňa!', 'IDEME DO PRIEVIDZE!!!': 'Ideme do Prievidze!', 'HOVNO!!!': 'Hovno!', 'Prišiel si do Prievidze! KORZO!': 'Prišiel si do Prievidze! Korzo!', 'A to máš ešte šťastie, že MERE zatvorili!': 'A to máš ešte šťastie, že Mere zatvorili!'}
RATE = {'t2': '+0%', 'o3': '-12%', 'o4': '-8%', 'k2': '-22%', 'p1': '-8%', 'r1': '-6%', 'g2': '-15%', 'g3': '+0%', 'h5': '-18%', 'z2': '-8%', 'a9': '-14%', 'd3': '-18%', 'd4': '-14%', 'c2': '-6%', 'a6': '-10%'}
px = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy'); sem = asyncio.Semaphore(5)
async def one(l, w):
    v, r, p, st = E[w]; txt = SAY.get(l['text'], l['text']); r = RATE.get(l['id'], r) if w == 'N' else r; f = f"audio/raw/{l['id']}_{w}"; key = json.dumps([v, r, p, txt])
    if os.path.exists(f + '.key') and open(f + '.key').read() == key: return
    async with sem:
        for k in range(4):
            try:
                a, W = b'', []
                async for ch in edge_tts.Communicate(txt, v, rate=r, pitch=p, proxy=px, boundary='WordBoundary').stream():
                    if ch['type'] == 'audio': a += ch['data']
                    else: W.append([ch['text'], ch['offset'] / 1e7, ch['duration'] / 1e7])
                break
            except Exception as ex:
                if k == 3: raise
                await asyncio.sleep(2 + 2 * k)
    open(f + '.mp3', 'wb').write(a); json.dump(W, open(f + '.json', 'w')); open(f + '.key', 'w').write(key)
async def main(): await asyncio.gather(*[one(l, w) for l in S for w in l['who']])
asyncio.run(main()); R = {}; cl = lambda x: re.sub(r'[^\w]', '', x).lower()
for l in S:
    parts = []; words = None
    for w in l['who']:
        f = f"audio/raw/{l['id']}_{w}"; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f + '.mp3', '-ar', '48000', '-ac', '1', f + '.wav'], check=True); pitch(f + '.wav', f + '_p.wav', E[w][3]); x = load(f + '_p.wav')
        i = np.where(np.abs(x) > .012 * np.abs(x).max())[0]; a = max(0, i[0] - 900); x = x[a: i[-1] + 2400]; parts.append(finish(x, w))
        if words is None:
            W = json.load(open(f + '.json')); tk = l['text'].split(' '); words = []; j = 0
            for t in tk: # sequential match, tolerant to respelling
                if j < len(W): words.append(max(0, W[j][1] - a / SR)); cur = cl(W[j][0]); j += 1
                else: words.append(None); continue
                while j < len(W) and len(cur) < len(cl(t)) and cl(t).startswith(cur + cl(W[j][0])): cur += cl(W[j][0]); j += 1
            if l['text'] == 'KFC?': words = [0]
            if j != len(W) and l['text'] != 'KFC?' or None in words: print('check', l['id'], [x[0] for x in W], words)
    n = max(map(len, parts)); x = sum(np.pad(p, (0, n - len(p))) for p in parts); x = x / np.abs(x).max() * .89; sf.write(f"audio/voice/{l['id']}.wav", x, SR)
    h = SR // 30; env = [float(np.sqrt(np.mean(x[i:i + h] ** 2))) for i in range(0, len(x), h)]; m = np.percentile(env, 92); R[l['id']] = dict(dur=len(x) / SR, words=words, env=[round(min(1, e / m), 3) for e in env])
json.dump(R, open('audio/voice.json', 'w')); print(round(sum(r['dur'] for r in R.values()), 1), 's of speech')
