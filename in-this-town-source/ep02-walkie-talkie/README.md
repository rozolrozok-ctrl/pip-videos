# Episode 2: The Walkie-Talkie

- `kit.js`: blocky people, cloth, hair, faces, walkie-talkies, particles
- `cast.js`: every character
- `places.js`: sky, light and all the sets
- `shots.js`: every shot, timed to the narration
- `post.js`: soft shading, background blur, glow, color
- `main.js`: captions, sound waves, split screen
- `retime.py`: opens the two gaps in the narration
- `mix.py`: music, effects and narration mix

To render:

```
npm i three @fontsource/fredoka
mkdir -p frames out
ffmpeg -i audio/voice_raw.mp3 -af "asetrate=44100*1.3,aresample=48000" audio/voice0.wav
python3 retime.py
python3 mix.py
node render.cjs 30 0 1884 8301
ffmpeg -framerate 30 -i frames/f/%05d.jpg -i audio/mix.wav -vf format=yuv420p -c:v libx264 -crf 20 -c:a aac -b:a 192k -shortest out/final.mp4
```
