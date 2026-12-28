#!/usr/bin/env bash
# One command release: production build, then the three zips.
#   bash tools/package.sh 77      ->  out/pixel-royale-play-v77.zip  (open index.html, everything included)
#                                     out/pixel-royale-v77-source.zip (scripts only)
#                                     out/pixel-royale-v77-assets.zip (images / music only)
set -euo pipefail
V=${1:?usage: package.sh <version number>}
HERE=$(cd "$(dirname "$0")/.." && pwd); SRC=$HERE/src; OUT=$HERE/out; mkdir -p "$OUT"
cd "$SRC"; unset PR_DEV PR_NOMIN; node build.mjs
rm -f "$OUT"/pixel-royale-*v$V*.zip
(cd dist && zip -qr "$OUT/pixel-royale-play-v$V.zip" .)
zip -qr "$OUT/pixel-royale-play-v$V.zip" server -x "server/data/*"   # so the playable zip can host accounts too: node server/server.mjs
zip -q "$OUT/pixel-royale-v$V-source.zip" *.js *.mjs *.json *.css *.html *.md
(cd "$HERE" && zip -q "$OUT/pixel-royale-v$V-source.zip" tools/smoke.js tools/package.sh tools/account-test.js tools/friends-test.js tools/edit-test.js tools/results-test.js tools/multiplayer-test.js tools/achievements-test.js tools/account-switch-test.js); (cd "$SRC" && zip -qr "$OUT/pixel-royale-v$V-source.zip" server -x "server/data/*")   # dev tools ride along with the scripts
zip -q "$OUT/pixel-royale-v$V-assets.zip" *.png *.mp3 *.mp4
# sanity: the play zip must contain index.html and no dev handles
unzip -p "$OUT/pixel-royale-play-v$V.zip" index.html | grep -q "__W=" && { echo "dev build leaked into release"; exit 1; } || true
ls -la "$OUT"/pixel-royale-*v$V*.zip
