#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export FF_QA_URL=http://127.0.0.1:35134
export NODE_PATH="$HOME/.local/share/futurefunded/R11.45-HF2R1-Precision-2m1dmgx2/.ff-qa/node_modules${NODE_PATH:+:$NODE_PATH}"
mode=${1:---quick}
trap 'echo "QA interrupted; remaining checks not executed"; exit 130' INT TERM
for route in / /editions/community/10 /editions/community/11; do
 for scene in story studio; do
  html=$(curl -fsS --max-time 10 "$FF_QA_URL$route?review=1&scene=$scene")
  grep -Fq 'data-signature48="b1"' <<< "$html"
  echo "PASS $route $scene"
 done
done
case "$mode" in
 --smoke) exit 0;;
 --quick) timeout 90s node qa-b1-rapid.cjs;;
 --full) for f in qa-structural.cjs qa-hf1r2-interactions.cjs qa-motion.cjs qa-release.cjs; do echo "RUN $f"; node "$f" --quick; done;;
 --certify) for f in qa-structural.cjs qa-hf1r2-interactions.cjs qa-hf1r2-scenes.cjs qa-motion.cjs qa-release.cjs; do echo "RUN $f"; node "$f"; done;;
 *) echo 'Use --smoke, --quick, --full or --certify'; exit 2;;
esac
