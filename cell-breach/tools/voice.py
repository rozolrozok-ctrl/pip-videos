#!/usr/bin/env python3
"""Step 1: make (or load) the narration and work out when every word is spoken.

Reads   episode.json  (and voice.mp3 if you put one next to it)
Writes  build/voice.wav      the full narration, already placed on the timeline
        build/timing.json    scene start/length in frames + a time for every word

Engines (episode.json -> voice.engine):
  "kokoro"      free, offline (default)
  "elevenlabs"  reads the key from the ELEVENLABS_API_KEY environment variable only
A voice.mp3 in the episode folder always wins over both.
"""
import argparse, base64, hashlib, json, math, os, pathlib, re, subprocess, sys, urllib.error, urllib.request
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
from fractions import Fraction

ROOT = pathlib.Path(__file__).resolve().parent.parent
SR = 48000
RELEASE = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"


def resample(x, a, b):
    f = Fraction(b / a).limit_denominator(1000)
    return resample_poly(x, f.numerator, f.denominator).astype(np.float32)


def load_any(path, sr=SR):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32).copy()


# ---------------------------------------------------------------- kokoro
class KokoroVoice:
    def __init__(self, cfg):
        from kokoro_onnx import Kokoro
        mdir = pathlib.Path(os.environ.get("KOKORO_DIR", ROOT / "models"))
        mdir.mkdir(parents=True, exist_ok=True)
        for f in ("kokoro-v1.0.onnx", "voices-v1.0.bin"):
            if not (mdir / f).exists():
                print("downloading", f)
                subprocess.run(["curl", "-fsSL", "-o", str(mdir / f), RELEASE + f], check=True)
        timed = mdir / "kokoro-v1.0-timed.onnx"
        if not timed.exists():
            # The stock model keeps phoneme durations to itself. Expose them as an extra
            # output so captions can be matched to the voice exactly.
            import onnx
            m = onnx.load(str(mdir / "kokoro-v1.0.onnx"))
            m.graph.node.append(onnx.helper.make_node("Cast", ["/encoder/Clip_output_0"], ["duration"], to=onnx.TensorProto.INT64))
            m.graph.output.append(onnx.helper.make_tensor_value_info("duration", onnx.TensorProto.INT64, None))
            onnx.save(m, str(timed))
        self.k = Kokoro(str(timed), str(mdir / "voices-v1.0.bin"))
        self.cfg = cfg

    def phonemes(self, words):
        """One phoneme string per caption word (espeak glues some words together)."""
        say = self.cfg.get("say", {})
        clean, fixed = [], {}
        for i, w in enumerate(words):
            core = re.sub(r"^\W+|[^\w']+$", "", w)
            sub = say.get(core)
            if sub and sub.startswith("/"):
                fixed[i] = sub.strip("/")
                clean.append(w.replace(core, "Bob"))
            else:
                clean.append(w.replace(core, sub) if sub else w)
        ph = self.k.tokenizer.phonemize(" ".join(clean), "en-us").split()
        single = [self.k.tokenizer.phonemize(w, "en-us").strip() for w in clean]
        if len(ph) != len(words):
            # align groups to words: a group covering 2 words is split by the words' own lengths
            out, wi = [], 0
            missing = len(words) - len(ph)
            for g in ph:
                n = len(re.sub(r"[ˈˌː]", "", g)); a = len(re.sub(r"[ˈˌː]", "", single[wi]))
                b = len(re.sub(r"[ˈˌː]", "", single[wi + 1])) if wi + 1 < len(single) else 99
                if missing > 0 and abs(n - (a + b)) < abs(n - a):
                    cut = max(1, round(len(g) * a / (a + b)))
                    out += [g[:cut], g[cut:]]; wi += 2; missing -= 1
                else:
                    out.append(g); wi += 1
            ph = out if len(out) == len(words) else single
        for i, ipa in fixed.items():
            tail = re.search(r"[^\w']+$", words[i])
            ph[i] = ipa + (tail.group(0) if tail else "")
        return ph

    def line(self, text):
        words = text.split()
        ph = self.phonemes(words)
        audio, sr, timed = self.k.create_timed(" ".join(ph), self.cfg.get("voice", "am_onyx"), speed=self.cfg.get("speed", 1.0),
                                               is_phonemes=True, trim=True, sentence_pause=self.cfg.get("sentence_pause", 0.35),
                                               clause_pause=self.cfg.get("clause_pause", 0.12))
        # collect phonemes back into words
        spans, cur = [], None
        for t in timed:
            p, a, b = t.phoneme if hasattr(t, "phoneme") else t[0], t.start if hasattr(t, "start") else t[1], t.end if hasattr(t, "end") else t[2]
            if p == " ":
                if cur: spans.append(cur); cur = None
            elif p in ".,!?;:…—":
                continue
            else:
                cur = [a, b] if cur is None else [cur[0], b]
        if cur: spans.append(cur)
        assert len(spans) == len(words), (len(spans), len(words), ph)
        # deeper voice: play the samples slightly slower
        pitch = self.cfg.get("pitch", 1.0)
        audio = resample(np.asarray(audio, np.float32), sr * pitch, SR)
        return audio, [[a / pitch, b / pitch] for a, b in spans]


# ---------------------------------------------------------------- elevenlabs
class ElevenVoice:
    """Every take is stored in voice_cache/, so running this again costs no credits unless the text or voice changes."""
    def __init__(self, cfg, cache):
        self.cfg = cfg; self.cache = cache; cache.mkdir(exist_ok=True)
        # Behind a proxy that signs requests itself the variable is unset; a placeholder is enough there.
        self.key = os.environ.get("ELEVENLABS_API_KEY", "proxy-injected")

    def spoken(self, text):
        say, out = self.cfg.get("say_elevenlabs", {}), []
        for w in text.split():
            core = re.sub(r"^\W+|[^\w']+$", "", w); out.append(w.replace(core, say.get(core, core)))
        return " ".join(out)

    def line(self, text, before="", after=""):
        c = self.cfg; words = text.split()
        body = {"text": self.spoken(text), "model_id": c.get("elevenlabs_model", "eleven_multilingual_v2"),
                "voice_settings": c.get("elevenlabs_settings", {"stability": 0.4, "similarity_boost": 0.8, "style": 0.3, "speed": 0.95})}
        if before: body["previous_text"] = self.spoken(before)
        if after: body["next_text"] = self.spoken(after)
        vid = c["elevenlabs_voice_id"]; name = hashlib.sha256((vid + json.dumps(body, sort_keys=True)).encode()).hexdigest()[:16]
        mp3, tim = self.cache / f"{name}.mp3", self.cache / f"{name}.json"
        if not (mp3.exists() and tim.exists()):
            req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{vid}/with-timestamps?output_format=mp3_44100_128",
                                         data=json.dumps(body).encode(), headers={"xi-api-key": self.key, "Content-Type": "application/json"})
            try:
                r = json.load(urllib.request.urlopen(req, timeout=120))
            except urllib.error.HTTPError as e:
                sys.exit(f"ElevenLabs refused the request ({e.code}): {e.read().decode(errors='replace')[:400]}")
            mp3.write_bytes(base64.b64decode(r["audio_base64"])); tim.write_text(json.dumps({"text": body["text"], "alignment": r["alignment"]}, ensure_ascii=False), "utf-8")
            print(f"  new ElevenLabs take, {len(body['text'])} characters")
        audio = load_any(mp3); al = json.loads(tim.read_text("utf-8"))["alignment"]; spans, cur = [], None
        for ch, a, b in zip(al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]):
            if ch.isspace():
                if cur: spans.append(cur)
                cur = None
            elif ch.isalnum() or ch == "'":
                cur = [a, b] if cur is None else [cur[0], b]
        if cur: spans.append(cur)
        assert len(spans) == len(words), (len(spans), len(words))
        # trim silence at both ends (keep a little air) and optionally deepen the voice
        loud = np.flatnonzero(np.abs(audio) > .012); lo = max(0, loud[0] - int(.03 * SR)); hi = min(len(audio), loud[-1] + int(.12 * SR)); audio = audio[lo:hi]; p = c.get("elevenlabs_pitch", 1.0)
        spans = [[max(0, a - lo / SR) / p, min(b - lo / SR, len(audio) / SR) / p] for a, b in spans]
        return (resample(audio, SR * p, SR) if p != 1 else audio), spans


# ---------------------------------------------------------------- your own voice.mp3
def mfcc(x, sr=16000, hop=160, win=400, n=40, k=13):
    x = np.append(x[0], x[1:] - 0.97 * x[:-1])
    fr = np.lib.stride_tricks.sliding_window_view(np.pad(x, (0, win)), win)[::hop] * np.hanning(win)
    P = np.abs(np.fft.rfft(fr, 512)) ** 2
    mel = lambda f: 2595 * np.log10(1 + f / 700)
    pts = 700 * (10 ** (np.linspace(mel(60), mel(7600), n + 2) / 2595) - 1)
    b = np.floor(513 * pts / sr).astype(int); fb = np.zeros((n, 257))
    for i in range(n):
        for j in range(b[i], b[i + 2]):
            fb[i, j] = (j - b[i]) / max(1, b[i + 1] - b[i]) if j < b[i + 1] else (b[i + 2] - j) / max(1, b[i + 2] - b[i + 1])
    L = np.log(P @ fb.T + 1e-6)
    D = np.cos(np.pi / n * (np.arange(n) + .5)[None] * np.arange(k)[:, None])
    C = L @ D.T
    return (C - C.mean(0)) / (C.std(0) + 1e-6)


def dtw_map(ref, tgt):
    """frame index in ref -> frame index in tgt"""
    A, B = mfcc(ref), mfcc(tgt)
    n, m = len(A), len(B)
    D = np.sqrt(np.maximum(0, (A ** 2).sum(1)[:, None] + (B ** 2).sum(1)[None] - 2 * A @ B.T))
    acc = np.full((n + 1, m + 1), np.inf); acc[0, 0] = 0
    bt = np.zeros((n, m), np.int8)
    for i in range(n):
        for j in range(m):
            c = (acc[i, j], acc[i, j + 1], acc[i + 1, j]); a = int(np.argmin(c))
            bt[i, j] = a; acc[i + 1, j + 1] = D[i, j] + c[a]
    i, j = n - 1, m - 1; mp = np.zeros(n)
    while i >= 0 and j >= 0:
        mp[i] = j; a = bt[i, j]
        if a == 0: i -= 1; j -= 1
        elif a == 1: i -= 1
        else: j -= 1
    return mp


def from_file(path, scenes, cfg):
    """Slice a finished recording into scenes by aligning it to a Kokoro reading of the same text."""
    rec = load_any(path); rec16 = resample(rec, SR, 16000)
    kv = KokoroVoice(cfg); ref, spans, off = [], [], 0.0
    for sc in scenes:
        a, sp = kv.line(sc["voice"]); ref += [a, np.zeros(int(.3 * SR), np.float32)]
        spans.append([[x + off, y + off] for x, y in sp]); off += len(a) / SR + .3
    print("aligning voice.mp3 (this takes a minute)")
    mp = dtw_map(resample(np.concatenate(ref), SR, 16000), rec16)
    at = lambda t: float(mp[min(len(mp) - 1, int(t * 100))]) / 100
    sp2 = [[[at(a), max(at(b), at(a) + .05)] for a, b in s] for s in spans]
    out = []
    for i, s in enumerate(sp2):
        lo = 0 if i == 0 else (sp2[i - 1][-1][1] + s[0][0]) / 2
        hi = len(rec) / SR if i == len(sp2) - 1 else (s[-1][1] + sp2[i + 1][0][0]) / 2
        lo = max(lo, s[0][0] - .15); hi = min(hi, s[-1][1] + .35)
        out.append((rec[int(lo * SR):int(hi * SR)], [[a - lo, b - lo] for a, b in s]))
    return out


def whisper_layer(x):
    """Breathy ghost copy of a phrase: keep the spectrum, throw the pitch away."""
    n, h = 1024, 256
    rng = np.random.default_rng(7); w = np.hanning(n); X = np.pad(x, (n, n)); y = np.zeros(len(X) + n)
    for i in range(0, len(X) - n, h):
        m = np.abs(np.fft.rfft(X[i:i + n] * w))
        m = np.convolve(m, np.hanning(17) / np.hanning(17).sum(), "same") * np.linspace(.5, 1.8, len(m))
        y[i:i + n] += np.fft.irfft(m * np.exp(2j * np.pi * rng.random(len(m)))) * w
    y = y[n:n + len(x)].astype(np.float32)
    return y / (np.abs(y).max() + 1e-6) * np.abs(x).max() * .8


def monster_voice(x, sp, slow=.74):
    """Deep dragging version of a name: slower and lower, an octave-down growl underneath, and a falling pitch on the tail."""
    n = int(len(x) / slow); u = np.linspace(0, 1, n); rate = slow * (1.08 - .24 * u ** 1.5); pos = np.cumsum(rate); pos *= (len(x) - 2) / pos[-1]
    y = np.interp(pos, np.arange(len(x)), x); t = np.arange(n) / SR; low = np.interp(pos * .5 + len(x) * .12, np.arange(len(x)), x)
    y = np.tanh((y * 1.0 + y * .5 * np.sign(np.sin(2 * np.pi * 34 * t)) * .6 + low * .55) * 5) / 5
    return y.astype(np.float32), [[float(np.searchsorted(pos, a * SR)) / SR, float(np.searchsorted(pos, b * SR)) / SR] for a, b in sp]


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--episode", default=str(ROOT / "episode.json")); a = ap.parse_args()
    epath = pathlib.Path(a.episode); ep = json.loads(epath.read_text("utf-8")); cfg = ep["voice"]; fps = ep["video"]["fps"]
    build = epath.parent / "build"; build.mkdir(exist_ok=True)
    own = epath.parent / "voice.mp3"
    if own.exists():
        source = "voice.mp3"; lines = from_file(own, ep["scenes"], cfg)
    else:
        source = cfg.get("engine", "kokoro"); S = ep["scenes"]
        if source == "elevenlabs":
            eng = ElevenVoice(cfg, epath.parent / "voice_cache"); tx = [s["voice"] for s in S]
            lines = [eng.line(t, tx[i - 1] if i else "", tx[i + 1] if i + 1 < len(tx) else "") for i, t in enumerate(tx)]
        else:
            eng = KokoroVoice(cfg); lines = [eng.line(s["voice"]) for s in S]
    lines = [monster_voice(x, sp) if s.get("monster") else (x, sp) for s, (x, sp) in zip(ep["scenes"], lines)]
    # same loudness for every line
    lines = [(x * (0.1 / (np.sqrt(np.mean(x[np.abs(x) > .01] ** 2)) + 1e-9)), sp) for x, sp in lines]

    frame, scenes = 0, []
    for sc, (x, sp) in zip(ep["scenes"], lines):
        lead, tail = sc.get("lead", .3), sc.get("tail", .4)
        n = math.ceil((lead + len(x) / SR + tail) * fps)
        words = [{"text": w, "start": round(lead + s, 3), "end": round(lead + e, 3)} for w, (s, e) in zip(sc["voice"].split(), sp)]
        scenes.append({"id": sc["id"], "start_frame": frame, "frames": n, "start": frame / fps, "duration": n / fps, "words": words})
        frame += n
    total = np.zeros(int(frame / fps * SR) + SR, np.float32)
    for sc, t, (x, sp) in zip(ep["scenes"], scenes, lines):
        i = int((t["start"] + sc.get("lead", .3)) * SR); total[i:i + len(x)] += x
        if "whisper" in sc:   # {"whisper": [first_word_index, last_word_index]}
            f, l = sc["whisper"]; wa, wb = int(sp[f][0] * SR), min(len(x), int((sp[l][1] + .1) * SR))
            g = whisper_layer(x[wa:wb]); total[i + wa:i + wb] = total[i + wa:i + wb] * .35 + g * 1.1
            for k in (1, 2, 3):
                d = int(.19 * k * SR); total[i + wa + d:i + wb + d] += g * .45 ** k
    total = total[:int(frame / fps * SR)]
    sf.write(build / "voice.wav", total, SR)
    (build / "timing.json").write_text(json.dumps({"fps": fps, "frames": frame, "duration": frame / fps, "source": source, "scenes": scenes}, indent=1, ensure_ascii=False), "utf-8")
    print(f"voice: {source}, {frame/fps:.2f}s total")
    for s in scenes:
        print(f"  {s['id']:<12} {s['start']:6.2f}s  +{s['duration']:.2f}s  " + " ".join(f"{w['text']}@{w['start']:.2f}" for w in s["words"]))


if __name__ == "__main__":
    main()
