#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export FF_QA_URL=http://127.0.0.1:35132
html=$(curl -fsS "$FF_QA_URL/?review=1&scene=story")
grep -Fq 'data-signature48="a1r1"' <<< "$html" || { echo "FAIL: wrong candidate"; exit 1; }
bash qa-r1147.sh "$@"
