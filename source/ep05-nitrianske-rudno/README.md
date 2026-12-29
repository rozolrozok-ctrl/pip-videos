# Epizóda 5: Nitrianske Rudno (zdroj)

Text je v `src/script.json`. Po zmene spusti v tomto priečinku:

```
npm install                      # canvas, písma
apt install ffmpeg fluidsynth fluid-soundfont-gm
pip install edge-tts mido numpy scipy soundfile

mkdir -p audio/raw audio/voice out
python3 src/voice_edge.py        # hlasy (treba internet)
node src/timeline.mjs            # časovanie podľa hlasov
python3 src/music.py && python3 src/sfx.py && python3 src/mix.py
./src/build.sh                   # výsledok: out/final.mp4
```
