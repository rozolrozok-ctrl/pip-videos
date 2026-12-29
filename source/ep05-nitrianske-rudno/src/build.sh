#!/bin/bash
# full render: 4 parallel parts, then join and add the mix
set -e; cd "$(dirname "$0")/.."; for i in 0 1 2 3; do node src/render.mjs part $i 4 out/p$i.mp4 & P[$i]=$!; done; for i in 0 1 2 3; do wait ${P[$i]}; done
for i in 0 1 2 3; do echo "file 'p$i.mp4'"; done > out/list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/list.txt -i audio/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart out/final.mp4; ffprobe -v error -show_entries format=duration,size -of csv=p=0 out/final.mp4; echo DONE
