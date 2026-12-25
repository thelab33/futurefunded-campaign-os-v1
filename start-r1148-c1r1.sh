#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
PORT=35148
if ss -ltn "sport = :$PORT" | grep -q LISTEN; then echo "STOP: port occupied"; exit 1; fi
if [[ ! -x node_modules/.bin/next ]]; then npm ci --no-audit --no-fund; fi
exec ./node_modules/.bin/next dev --hostname 127.0.0.1 --port "$PORT"
