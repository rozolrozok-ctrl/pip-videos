# CELL BREACH episodes

Everything about an episode is in `episode.json`: story text, characters, scenes, camera, sound.

## Make an episode

    bash make.sh preview    # voice, captions and one test picture per scene (build/stills)
    bash make.sh            # the whole video

The full render takes about 45 minutes on 4 cores without a graphics card.
Finished clips are kept, and a scene is redrawn only when its settings, timing, characters or the code change.

Needs Node, Python 3 and ffmpeg. The first run installs the rest. Outside Claude Code also run `npx playwright install chromium` once.

## Next episode

1. Copy the finished video somewhere safe and change `output` in `episode.json`.
2. Change the `voice` text of each scene. Scene length follows the voice.
3. Words used as time marks, like `"@lifts"` or `"@ribbon:end+0.15"`, must exist in that scene's text. Update them when you change the text.
4. Change `characters` (colours, hair, clothes) and each scene's `actors`, `camera`, `events` and `sound`.
5. Scenes can use three sets: `lab`, `lake` and `house`. A new place needs a new `src/set_*.js`.

## Voice

- Your own recording: put `voice.mp3` next to `episode.json`.
- `voice.engine: "elevenlabs"` reads the key from the environment variable `ELEVENLABS_API_KEY`. Never write it in a file.
- `voice.engine: "kokoro"` is free and runs offline.

Paid takes are kept in `voice_cache/`, so rebuilding without changing the text costs no credits.

Font: Montserrat, SIL Open Font License (`fonts/OFL.txt`).
