# "In this town" source

The blocky town, characters, shots and sound mix for the "In this town" episodes.

- `world.js`: town, characters, props
- `shots.js`: every shot, timed to the narration
- `main.js`: captions, timer, arrows
- `mix.py`: music, effects and narration mix

To render:

```
npm i three @fontsource/montserrat
mkdir -p frames out
ffmpeg -i audio/voice_raw.mp3 -af "asetrate=44100*1.3,aresample=48000" audio/voice.wav
python3 mix.py
node render.cjs 30 0 1647 8301
ffmpeg -framerate 30 -i frames/f/%05d.jpg -i audio/mix.wav -vf "eq=saturation=1.1:contrast=1.03,format=yuv420p" -c:v libx264 -crf 21 -c:a aac -b:a 192k -shortest out/final.mp4
```
