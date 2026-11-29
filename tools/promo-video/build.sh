#!/usr/bin/env bash
# Pipeline complet : captures réelles → composition → audio → MP4 9:16.
#   SHOTS=<dossier des captures>  OUT=<dossier de sortie>  ./build.sh
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$HERE/../.."
SHOTS="${SHOTS:?dossier des captures (capture.mjs)}"; OUT="${OUT:-$HERE/out}"
B="$OUT/build"; mkdir -p "$B/shots" "$B/fonts"
cp "$SHOTS"/*.png "$B/shots/"; cp "$ROOT"/src/app/fonts/*.woff2 "$B/fonts/"; cp "$ROOT/public/icon.png" "$B/logo.png"
cp "$HERE/index.html" "$HERE/timeline.json" "$B/"
python3 "$HERE/audio.py" "$HERE/timeline.json" "$OUT/lkdv-audio.wav"
node "$HERE/render.mjs" "$B" "$OUT/lkdv-video.mp4"
ffmpeg -y -loglevel error -i "$OUT/lkdv-video.mp4" -i "$OUT/lkdv-audio.wav" -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart "$OUT/lkdv-pub-9x16.mp4"
echo "→ $OUT/lkdv-pub-9x16.mp4"
