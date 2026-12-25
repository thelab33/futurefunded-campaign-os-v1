#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export FF_QA_URL=http://127.0.0.1:35135
export NODE_PATH="$HOME/.local/share/futurefunded/R11.45-HF2R1-Precision-2m1dmgx2/.ff-qa/node_modules${NODE_PATH:+:$NODE_PATH}"
mode=${1:---quick}
case "$mode" in --smoke|--quick|--full|--certify) ;; *) exit 2;; esac
trap 'echo "QA interrupted; incomplete"; exit 130' INT TERM
for route in / /editions/community/10 /editions/community/11; do
 for scene in story studio; do
  html=$(curl -fsS --max-time 10 "$FF_QA_URL$route?review=1&scene=$scene")
  grep -Fq 'data-signature48="b1r1"' <<< "$html"
  echo "PASS $route $scene"
 done
done
if [[ "$mode" != --smoke ]]; then node qa-b1r1.cjs "$mode"; fi
