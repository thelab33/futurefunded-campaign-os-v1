#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

PORT=35146
URL="http://127.0.0.1:$PORT"

if ss -ltn "sport = :$PORT" | grep -q LISTEN; then
  echo "STOP: Port $PORT is already occupied."
  exit 1
fi

echo "=============================================="
echo " FUTUREFUNDED R11.48-B2R1"
echo " PANORAMIC RECONCILIATION"
echo "=============================================="
echo "Directory: $PWD"
echo "Review: $URL"

./node_modules/.bin/next dev \
  --hostname 127.0.0.1 \
  --port "$PORT" &

pid=$!

trap 'kill "$pid" 2>/dev/null || true' EXIT

ready=0

for i in $(seq 1 90); do
  if curl -fsS "$URL/?review=1&scene=story" \
      >/dev/null 2>&1; then
    ready=1
    break
  fi

  kill -0 "$pid" 2>/dev/null || exit 1
  sleep 1
done

test "$ready" = 1

mkdir -p evidence-r1148-b2r1

for route in "/" \
  "/editions/community/10" \
  "/editions/community/11"; do

  for scene in story studio auto; do

    label="$(echo "$route" | tr '/' '_')-$scene"

    curl -fsS \
      "$URL$route?review=1&scene=$scene" \
      -o "evidence-r1148-b2r1/$label.html"

    grep -qi "FutureFunded" \
      "evidence-r1148-b2r1/$label.html"

    echo "HTTP + brand PASS: $route $scene"

  done
done

echo
echo "Review: $URL/"
echo "Browser QA: node qa-r1148-b2r1.cjs"
echo "Leave this terminal running."

wait "$pid"
