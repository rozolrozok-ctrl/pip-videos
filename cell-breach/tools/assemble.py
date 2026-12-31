#!/usr/bin/env python3
"""Join the rendered scenes, burn in the captions, add the soundtrack."""
import argparse, json, pathlib, subprocess
ROOT = pathlib.Path(__file__).resolve().parent.parent
ap = argparse.ArgumentParser(); ap.add_argument("--episode", default=str(ROOT / "episode.json")); a = ap.parse_args(); ep = pathlib.Path(a.episode).resolve(); b = ep.parent / "build"
e = json.loads(ep.read_text("utf-8")); v = e["video"]; files = [b / "scenes" / f"{i+1:02d}_{s['id']}.mp4" for i, s in enumerate(e["scenes"])]
missing = [f.name for f in files if not f.exists()]
if missing: raise SystemExit("Not rendered yet: " + ", ".join(missing))
(b / "join.txt").write_text("".join(f"file '{f}'\n" for f in files))
vf = f"tpad=stop_mode=add:stop_duration={v.get('end_hold', 0)}:color=black,ass={b/'captions.ass'}:fontsdir={ROOT/'fonts'},format=yuv420p"
out = ep.parent / e["output"]
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(b / "join.txt"), "-i", str(b / "mix.wav"), "-map", "0:v", "-map", "1:a", "-vf", vf, "-r", str(v["fps"]),
                "-c:v", "libx264", "-preset", "medium", "-crf", str(v.get("crf", 17)), "-profile:v", "high", "-level", "4.2", "-maxrate", v.get("maxrate", "9M"), "-bufsize", "18M", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv",
                "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "-movflags", "+faststart", str(out)], check=True)
print(out, f"{out.stat().st_size/1e6:.1f} MB")
