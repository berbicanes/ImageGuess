#!/usr/bin/env bash
# JLVT launcher — starts a small local HTTP server and opens the game in a browser.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
PORT=8765

cd "$HERE"
python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1 &
SRV=$!
trap 'kill $SRV 2>/dev/null || true' EXIT

# Wait for server to be ready (max ~2s)
for _ in 1 2 3 4 5 6 7 8 9 10; do
  if curl -s -o /dev/null "http://127.0.0.1:$PORT/"; then break; fi
  sleep 0.2
done

URL="http://127.0.0.1:$PORT/"
echo "JLVT pokrenut na $URL"

# Try kiosk-style fullscreen first, else open in default browser
if command -v chromium-browser >/dev/null; then
  chromium-browser --app="$URL" --start-fullscreen >/dev/null 2>&1
elif command -v google-chrome >/dev/null; then
  google-chrome --app="$URL" --start-fullscreen >/dev/null 2>&1
elif command -v chromium >/dev/null; then
  chromium --app="$URL" --start-fullscreen >/dev/null 2>&1
elif command -v firefox >/dev/null; then
  firefox --new-window "$URL"
elif command -v xdg-open >/dev/null; then
  xdg-open "$URL"
else
  echo "Otvori ručno u browseru: $URL"
  read -rp "Pritisni Enter za izlaz..." _
fi
