#!/usr/bin/env bash
# Pipeline complet : captures réelles → découpes DOM → cues → audio → rendu parallèle → MP4 9:16.
#   SHOTS=<dossier des captures (capture.mjs)> OUT=<sortie> JOBS=3 ./build.sh
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$HERE/../.." && pwd)"
SHOTS="${SHOTS:?dossier des captures}"; OUT="${OUT:-$HERE/out}"; JOBS="${JOBS:-3}"
B="$OUT/build"; mkdir -p "$B"
python3 "$HERE/prep.py" "$SHOTS" "$B" "$ROOT"
node "$HERE/crops.mjs" "$SHOTS" "$B/crops.json"
cp "$HERE/index.html" "$B/"
node "$HERE/render.mjs" "$B" cues "$OUT/cues.json"
python3 "$HERE/audio.py" "$OUT/cues.json" "$OUT/audio.wav"
for k in $(seq 0 $((JOBS - 1))); do node "$HERE/render.mjs" "$B" video "$OUT/part$k.mp4" "$k/$JOBS" & done; wait
: > "$OUT/parts.txt"; for k in $(seq 0 $((JOBS - 1))); do echo "file '$OUT/part$k.mp4'" >> "$OUT/parts.txt"; done
ffmpeg -y -loglevel error -f concat -safe 0 -i "$OUT/parts.txt" -c copy "$OUT/video.mp4"
ffmpeg -y -loglevel error -i "$OUT/video.mp4" -i "$OUT/audio.wav" -c:v libx264 -preset slow -crf 18 -maxrate 14M -bufsize 28M \
  -pix_fmt yuv420p -profile:v high -c:a aac -b:a 256k -shortest -movflags +faststart "$OUT/lkdv-film-9x16.mp4"
echo "→ $OUT/lkdv-film-9x16.mp4"
