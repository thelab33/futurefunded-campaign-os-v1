#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export NODE_PATH="$HOME/.local/share/futurefunded/R11.45-HF2R1-Precision-2m1dmgx2/.ff-qa/node_modules"
export PLAYWRIGHT_BROWSERS_PATH="$HOME/.cache/futurefunded-b2-browsers"
export FF_QA_URL=http://127.0.0.1:35148
exec node qa-c1r1.cjs "${1:---quick}"
