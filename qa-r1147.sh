#!/usr/bin/env bash
set -uo pipefail
cd "$(dirname "$0")"
mkdir -p evidence-r1147
export NODE_PATH="$HOME/.local/share/futurefunded/R11.45-HF2R1-Precision-2m1dmgx2/.ff-qa/node_modules${NODE_PATH:+:$NODE_PATH}"
node -e "require('playwright')" || exit 1
status=0
node qa-structural.cjs "$@" || status=1
node qa-hf1r2-interactions.cjs "$@" || status=1
if [[ " ${*} " != *" --quick "* ]]; then node qa-hf1r2-scenes.cjs "$@" || status=1; fi
node qa-motion.cjs || status=1
node qa-release.cjs "$@" || status=1
exit "$status"
