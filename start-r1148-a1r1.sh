#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if [ ! -x node_modules/.bin/next ]; then npm ci --prefer-offline --no-audit --no-fund; fi
if curl -s --connect-timeout 1 http://127.0.0.1:35132/ >/dev/null; then echo "FAIL: port 35132 already in use"; exit 1; fi
node_modules/.bin/next dev --hostname 127.0.0.1 --port 35132 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
url=http://127.0.0.1:35132
for i in $(seq 1 90); do curl -fsS "$url/?review=1&scene=story" >/dev/null 2>&1 && break; kill -0 "$pid"; sleep 1; done
for route in / /editions/community/10 /editions/community/11; do
 for scene in story studio auto; do
  html=$(curl -fsS "$url$route?review=1&scene=$scene")
  grep -q 'data-spatial-grow=' <<< "$html"
  grep -q 'data-spatial-operate=' <<< "$html"
  grep -q 'data-spatial-desk=' <<< "$html"
  grep -q 'data-closing45="true"' <<< "$html"
  grep -q 'data-commercial44="connect"' <<< "$html"
  if grep -q 'data-commercial44="partner"' <<< "$html"; then echo "FAIL: standalone partner remains"; exit 1; fi
  echo "HTTP + content PASS: $route $scene"
 done
done
echo "Review: $url/"
echo "QA: bash qa-r1148-a1r1.sh (second terminal, candidate directory)"
wait "$pid"
