#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="docs/qa/v7-1-viewport-edit-board/screenshots"

FILES=(
  "390-mobile-01-full-page.png"
  "390-mobile-05-drawer-open.png"
  "768-tablet-01-full-page.png"
  "1024-edge-01-full-page.png"
  "1280-desktop-01-full-page.png"
)

echo "== Opening key V7.2 viewport screenshots =="

missing=0

for file in "${FILES[@]}"; do
  path="$ROOT/$file"

  if [ ! -f "$path" ]; then
    echo "Missing: $path"
    missing=1
    continue
  fi

  echo "Opening: $path"

  if command -v wslpath >/dev/null 2>&1 && command -v explorer.exe >/dev/null 2>&1; then
    explorer.exe "$(wslpath -w "$path")" >/dev/null 2>&1 &
  elif command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$path" >/dev/null 2>&1 &
  elif command -v open >/dev/null 2>&1; then
    open "$path" >/dev/null 2>&1 &
  else
    echo "No opener found for: $path"
    missing=1
  fi

  sleep 0.35
done

if [ "$missing" -ne 0 ]; then
  echo
  echo "One or more screenshots were missing or could not be opened."
  echo "Folder:"
  echo "$ROOT"
  exit 1
fi

echo
echo "Opened ${#FILES[@]} screenshots."
