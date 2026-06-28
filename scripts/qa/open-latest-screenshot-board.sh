#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(git rev-parse --show-toplevel)"

if [ -x "$ROOT/futurefunded-campaign-os-v1/scripts/qa/open-latest-screenshot-board.sh" ]; then
  exec "$ROOT/futurefunded-campaign-os-v1/scripts/qa/open-latest-screenshot-board.sh" "$@"
fi

exec "$ROOT/scripts/qa/open-latest-screenshot-board.sh" "$@"
