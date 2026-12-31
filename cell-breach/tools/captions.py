#!/usr/bin/env python3
"""Turn build/timing.json into build/captions.ass: 2-3 words at a time, matched to the voice."""
import argparse, json, pathlib, re
from PIL import ImageFont
ROOT = pathlib.Path(__file__).resolve().parent.parent


def chunks(words, cfg, width):
    out, cur = [], []
    clean = lambda w: re.sub(r"[.,:;!…]+", "", w).strip()
    text = lambda ws: " ".join(clean(w["text"]) for w in ws).upper()
    for w in words:
        if cur and (len(cur) >= cfg["max_words"] or width(text(cur + [w])) > cfg["_max"]):
            out.append(cur); cur = []
        cur.append(w)
        if re.search(r"[.,:;!?…]$", w["text"]): out.append(cur); cur = []
    if cur: out.append(cur)
    # a lone little word joins its neighbour when it fits and belongs to the same phrase
    i = 0
    while i < len(out) - 1:
        a, b = out[i], out[i + 1]; ends = re.search(r"[.:;!?…]$", a[-1]["text"])
        if not ends and (len(a) == 1 or len(b) == 1):
            if len(a) + len(b) <= cfg["max_words"] and width(text(a + b)) <= cfg["_max"]: out[i:i + 2] = [a + b]; continue
            if len(b) == 1 and len(a) == 3 and width(text([a[-1]] + b)) <= cfg["_max"]: out[i], out[i + 1] = a[:-1], [a[-1]] + b
        i += 1
    return [(text(c), c[0]["start"], c[-1]["end"]) for c in out]


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--episode", default=str(ROOT / "episode.json")); a = ap.parse_args(); ep = pathlib.Path(a.episode)
    e = json.loads(ep.read_text("utf-8")); t = json.loads((ep.parent / "build/timing.json").read_text("utf-8")); c = e["captions"]; W, H = e["video"]["width"], e["video"]["height"]
    px = c["size"]; font = ImageFont.truetype(str(ROOT / "fonts/Montserrat_800ExtraBold.ttf"), px); c["_max"] = W - 2 * c["margin"]; width = lambda s: font.getlength(s)
    # libass sizes a font by its full line height, Pillow by the em square
    asc, desc = font.getmetrics(); fs = round(px * (asc + desc) / px)
    ts = lambda s: f"{int(s//3600)}:{int(s%3600//60):02d}:{s%60:05.2f}"
    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 2
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Brand,{c['font']},96,&H002A20E6,&H00FFFFFF,&H00100018,&H00000000,0,0,0,0,100,100,2,0,1,5,0,5,0,0,0,1
Style: Sub,{c['font']},56,&H00F0F0F0,&H00FFFFFF,&H00000000,&H90000000,0,0,0,0,100,100,9,0,1,5,3,5,0,0,0,1
Style: Cap,{c['font']},{fs},&H00FFFFFF,&H00FFFFFF,&H00000000,&H90000000,0,0,0,0,100,100,0,0,1,{c['outline']},4,5,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    rows, X, Y = [], round(W * c.get("x", .5)), round(H * c["y"])
    for sc in t["scenes"]:
        cs = chunks(sc["words"], c, width); cut = next((s for s in e["scenes"] if s["id"] == sc["id"]), {}).get("caption_end")
        es = next((s for s in e["scenes"] if s["id"] == sc["id"]), {}); red = {re.sub(r"[^\w']", "", w).upper() for w in es.get("red", [])}; end = sc["start"] + sc["duration"]
        paint = lambda x: " ".join(("{\\c&H2A20E6&}" + w + "{\\c&HFFFFFF&}") if "*" in es.get("red", []) or re.sub(r"[^\w']", "", w) in red else w for w in x.split())
        if es.get("brand"): rows.append(f"Dialogue: 1,{ts(sc['start'])},{ts(end)},Brand,,0,0,0,,{{\\pos({X},{round(H*.115)})\\blur1}}{e['channel']}"); rows.append(f"Dialogue: 0,{ts(sc['start'])},{ts(end)},Brand,,0,0,0,,{{\\pos({X},{round(H*.115)})\\bord9\\3c&H2A20E6&\\3a&H70&\\blur16}}{e['channel']}")
        if es.get("title"):
            q = es["title"]; big = ImageFont.truetype(str(ROOT / "fonts/Montserrat_800ExtraBold.ttf"), 190); z = min(190, int(190 * (W - 110) / big.getlength(q["white"] + q["red"]))); z = round(z * (asc + desc) / px); sp = max(4, min(16, int((W - 160 - 40 * len(q["sub"])) / len(q["sub"]))))
            rows.append(f"Dialogue: 3,{ts(sc['start'])},{ts(end)},Cap,,0,0,0,,{{\\pos({X},{round(H*.715)})\\fs{z}\\bord13\\fscx150\\fscy150\\t(0,140,\\fscx100\\fscy100)}}{q['white']}{{\\c&H2A20E6&}}{q['red']}")
            rows.append(f"Dialogue: 3,{ts(sc['start']+.15)},{ts(end)},Sub,,0,0,0,,{{\\pos({X},{round(H*.79)})\\fsp{sp}\\fad(150,0)}}{q['sub']}")
            rows.append(f"Dialogue: 9,{ts(sc['start'])},{ts(sc['start']+.3)},Cap,,0,0,0,,{{\\pos(0,0)\\an7\\bord0\\shad0\\c&HFFFFFF&\\fad(0,280)\\p1}}m 0 0 l {W} 0 {W} {H} 0 {H}{{\\p0}}"); continue
        for i, (txt, s, en) in enumerate(cs):
            nxt = cs[i + 1][1] if i + 1 < len(cs) else sc["duration"]
            s0 = max(0, s - .04); e0 = min(en + .3, nxt - .04, sc["duration"])
            if cut: e0 = min(e0, sc["duration"] + cut)
            fit = min(100, int(100 * c["_max"] / max(1, width(txt)))); a0 = int(fit * .86)
            rows.append(f"Dialogue: 0,{ts(sc['start']+s0)},{ts(sc['start']+e0)},Cap,,0,0,0,,{{\\pos({X},{Y})\\fscx{a0}\\fscy{a0}\\t(0,90,\\fscx{fit+3}\\fscy{fit+3})\\t(90,160,\\fscx{fit}\\fscy{fit})}}{paint(txt)}")
            print(f"  {sc['start']+s0:6.2f}  {txt}")
    (ep.parent / "build/captions.ass").write_text(head + "\n".join(rows) + "\n", "utf-8")


if __name__ == "__main__":
    main()
