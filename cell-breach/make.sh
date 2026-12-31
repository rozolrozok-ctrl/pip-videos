#!/bin/bash
# Make a whole episode from episode.json.   bash make.sh          everything
#                                           bash make.sh preview  voice + captions + one test picture per scene
set -e; cd "$(dirname "$0")"
[ -d node_modules/three ] || npm install
PY=${PYTHON:-.venv/bin/python}; [ -x "$PY" ] || { python3 -m venv .venv; .venv/bin/pip install -q -r requirements.txt; PY=.venv/bin/python; }
"$PY" tools/voice.py; "$PY" tools/captions.py
if [ "$1" = preview ]; then node tools/render.mjs --stills; echo "Look at build/stills"; exit; fi
node tools/render.mjs --scenes --workers "${WORKERS:-3}"
"$PY" tools/audio.py; "$PY" tools/assemble.py
