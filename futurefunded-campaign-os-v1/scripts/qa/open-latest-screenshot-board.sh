#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(git rev-parse --show-toplevel)"

if [ -d "$ROOT/futurefunded-campaign-os-v1/src/app" ]; then
  APP_DIR="$ROOT/futurefunded-campaign-os-v1"
else
  APP_DIR="$ROOT"
fi

QA_ARG="${1:-}"

python - "$APP_DIR" "$QA_ARG" <<'PY'
from __future__ import annotations

import html
import json
import os
import pathlib
import shutil
import subprocess
import sys
import tempfile

app_dir = pathlib.Path(sys.argv[1]).resolve()
qa_arg = sys.argv[2].strip() if len(sys.argv) > 2 else ""

qa_root = app_dir / "docs" / "qa"
if not qa_root.exists():
    raise SystemExit(f"ERROR: missing QA directory: {qa_root}")

def latest_qa_dir() -> pathlib.Path:
    candidates = []

    for child in qa_root.iterdir():
        shots = child / "screenshots"
        if not child.is_dir() or not shots.exists():
            continue

        images = [
            p for p in shots.rglob("*")
            if p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}
        ]

        if images:
            candidates.append((child.stat().st_mtime, child))

    if not candidates:
        raise SystemExit(f"ERROR: no QA screenshot folders found under {qa_root}")

    return sorted(candidates, reverse=True)[0][1]

qa_dir = pathlib.Path(qa_arg).resolve() if qa_arg else latest_qa_dir()

if not qa_dir.exists():
    raise SystemExit(f"ERROR: QA directory does not exist: {qa_dir}")

screenshots_dir = qa_dir / "screenshots"

if not screenshots_dir.exists():
    raise SystemExit(f"ERROR: QA screenshots directory does not exist: {screenshots_dir}")

def target_for(name: str) -> str:
    low = name.lower()
    if "homepage" in low:
        return "homepage"
    if "campaign" in low:
        return "campaign"
    return "other"

def viewport_for(name: str) -> str:
    low = name.lower()

    if "desktop" in low:
        return "desktop"
    if "tablet" in low:
        return "tablet"
    if "mobile-430" in low:
        return "mobile-430"
    if "mobile-390" in low:
        return "mobile-390"
    if "mobile" in low:
        return "mobile"

    return "other"

def order_for(path: pathlib.Path) -> tuple[int, int, str]:
    viewport = viewport_for(path.name)
    target = target_for(path.name)

    viewport_order = {
        "desktop": 0,
        "tablet": 1,
        "mobile-430": 2,
        "mobile-390": 3,
        "mobile": 4,
        "other": 9,
    }.get(viewport, 9)

    target_order = {
        "homepage": 0,
        "campaign": 1,
        "other": 9,
    }.get(target, 9)

    return viewport_order, target_order, path.name

images = sorted(
    [
        p for p in screenshots_dir.rglob("*")
        if p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}
    ],
    key=order_for,
)

if not images:
    raise SystemExit(f"ERROR: no screenshot images found in {screenshots_dir}")

report = None

for candidate in qa_dir.glob("*.json"):
    try:
        report = json.loads(candidate.read_text(encoding="utf-8"))
        break
    except Exception:
        pass

qa_name = qa_dir.name
board_root = pathlib.Path(tempfile.gettempdir()) / "futurefunded-screenshot-boards" / qa_name
assets_dir = board_root / "assets"

if board_root.exists():
    shutil.rmtree(board_root)

assets_dir.mkdir(parents=True, exist_ok=True)

def safe_asset_name(index: int, image: pathlib.Path) -> str:
    clean = "".join(ch if ch.isalnum() or ch in "._-" else "-" for ch in image.name)
    return f"{index:02d}-{clean}"

copied = []

for index, image in enumerate(images, start=1):
    asset_name = safe_asset_name(index, image)
    asset_path = assets_dir / asset_name
    shutil.copy2(image, asset_path)
    copied.append((image, asset_name))

route_pills = []

for check in (report or {}).get("routeChecks", []):
    status = str(check.get("status", ""))
    klass = "ok" if status.startswith(("2", "3")) else "bad"
    name = html.escape(str(check.get("name", "route")))
    route_pills.append(f'<span class="pill {klass}">{name} {html.escape(status)}</span>')

if not route_pills:
    route_pills.append('<span class="pill">No route JSON found</span>')

cards = []

for original, asset_name in copied:
    name = original.name
    target = target_for(name)
    viewport = viewport_for(name)
    frame = "phone" if viewport.startswith("mobile") else "tablet" if viewport == "tablet" else "desktop"
    src = f"assets/{html.escape(asset_name)}"

    cards.append(f"""
      <article class="card {frame}" data-target="{target}" data-viewport="{viewport}">
        <header>
          <div>
            <strong>{html.escape(viewport)}</strong>
            <span>{html.escape(target)}</span>
          </div>
          <a href="{src}" target="_blank" rel="noreferrer">Open image</a>
        </header>
        <div class="screen">
          <img src="{src}" alt="{html.escape(name)}" loading="eager" decoding="sync" />
        </div>
        <footer>{html.escape(name)}</footer>
      </article>
    """)

board_path = board_root / "index.html"

doc = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>FutureFunded Screenshot Board — {html.escape(qa_name)}</title>
<style>
:root {{
  color-scheme: dark;
  --bg:#090807;
  --panel:#15110e;
  --line:rgba(255,255,255,.12);
  --text:#fff7ed;
  --muted:rgba(255,255,255,.62);
  --orange:#ff732e;
}}
* {{ box-sizing:border-box; }}
body {{
  margin:0;
  color:var(--text);
  background:
    radial-gradient(circle at 20% 0%,rgba(255,115,46,.20),transparent 32rem),
    radial-gradient(circle at 88% 8%,rgba(255,115,46,.12),transparent 30rem),
    linear-gradient(180deg,#080807,#120d09 52%,#080807);
  font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
}}
.top {{
  position:sticky;
  top:0;
  z-index:10;
  padding:16px 18px;
  border-bottom:1px solid var(--line);
  background:rgba(8,8,7,.88);
  backdrop-filter:blur(18px);
}}
.topInner {{
  max-width:1580px;
  margin:auto;
  display:grid;
  grid-template-columns:1fr auto;
  gap:16px;
  align-items:center;
}}
h1 {{
  margin:0;
  font-size:clamp(1.2rem,2.2vw,2rem);
  line-height:.95;
  letter-spacing:-.055em;
}}
.meta {{
  margin-top:6px;
  color:var(--muted);
  font-size:.78rem;
  font-weight:750;
  overflow-wrap:anywhere;
}}
.actions {{
  display:flex;
  flex-wrap:wrap;
  justify-content:flex-end;
  gap:8px;
}}
button,a.button {{
  min-height:36px;
  padding:0 13px;
  border:1px solid var(--line);
  border-radius:999px;
  color:var(--text);
  background:rgba(255,255,255,.07);
  font:inherit;
  font-size:.76rem;
  font-weight:850;
  cursor:pointer;
  text-decoration:none;
}}
button.active {{
  border-color:rgba(255,115,46,.65);
  background:rgba(255,115,46,.2);
}}
.summary,.board {{
  max-width:1580px;
  margin:auto;
  padding:14px 18px 0;
}}
.summary {{
  display:flex;
  flex-wrap:wrap;
  gap:8px;
}}
.pill {{
  display:inline-flex;
  align-items:center;
  min-height:30px;
  padding:0 10px;
  border-radius:999px;
  border:1px solid var(--line);
  color:var(--muted);
  font-size:.72rem;
  font-weight:850;
}}
.pill.ok {{
  color:#d8ffe8;
  border-color:rgba(88,214,141,.38);
  background:rgba(88,214,141,.1);
}}
.pill.bad {{
  color:#ffe0e0;
  border-color:rgba(255,107,107,.38);
  background:rgba(255,107,107,.12);
}}
.grid {{
  display:grid;
  grid-template-columns:repeat(2,minmax(0,1fr));
  gap:18px;
  padding-bottom:28px;
}}
.card {{
  overflow:hidden;
  border:1px solid var(--line);
  border-radius:24px;
  background:linear-gradient(180deg,rgba(255,255,255,.08),rgba(255,255,255,.035));
  box-shadow:0 24px 90px rgba(0,0,0,.42);
}}
.card[hidden] {{ display:none; }}
.card header,.card footer {{
  display:flex;
  justify-content:space-between;
  gap:14px;
  align-items:center;
  padding:12px 14px;
  border-bottom:1px solid var(--line);
}}
.card footer {{
  border-top:1px solid var(--line);
  border-bottom:0;
  color:var(--muted);
  font-size:.72rem;
  font-weight:750;
}}
.card strong,.card span {{ display:block; }}
.card strong {{
  font-size:.82rem;
  text-transform:uppercase;
}}
.card span {{
  margin-top:2px;
  color:var(--orange);
  font-size:.7rem;
  font-weight:950;
  text-transform:uppercase;
  letter-spacing:.12em;
}}
.card header a {{
  color:var(--text);
  border:1px solid var(--line);
  border-radius:999px;
  padding:7px 10px;
  background:rgba(255,255,255,.06);
  text-decoration:none;
  font-size:.72rem;
  font-weight:850;
}}
.screen {{
  height:min(76vh,960px);
  min-height:420px;
  overflow:auto;
  overscroll-behavior:contain;
  background:
    linear-gradient(45deg,rgba(255,255,255,.035) 25%,transparent 25%),
    linear-gradient(-45deg,rgba(255,255,255,.035) 25%,transparent 25%);
  background-size:24px 24px;
}}
.screen img {{
  display:block;
  width:100%;
  height:auto;
  min-height:1px;
  margin:0 auto;
  content-visibility:visible;
}}
.phone .screen,.tablet .screen {{
  display:grid;
  justify-items:center;
  align-items:start;
}}

.phone .screen {{
  background:
    linear-gradient(180deg,rgba(255,255,255,.03),rgba(255,255,255,.015)),
    linear-gradient(45deg,rgba(255,255,255,.035) 25%,transparent 25%),
    linear-gradient(-45deg,rgba(255,255,255,.035) 25%,transparent 25%);
  background-size:auto,24px 24px,24px 24px;
}}
.phone .screen img {{ max-width:430px; }}
.tablet .screen img {{ max-width:768px; }}
.desktop .screen img {{ max-width:1120px; }}
.empty {{
  display:none;
  padding:36px;
  text-align:center;
  color:var(--muted);
  border:1px dashed var(--line);
  border-radius:24px;
}}
@media (max-width:980px) {{
  .topInner {{ grid-template-columns:1fr; }}
  .actions {{ justify-content:flex-start; }}
  .grid {{ grid-template-columns:1fr; }}
  .screen {{ height:72vh; }}
}}
</style>
</head>
<body>
  <section class="top">
    <div class="topInner">
      <div>
        <h1>FutureFunded Screenshot Board</h1>
        <div class="meta">QA: {html.escape(qa_name)} · {len(images)} screenshots · {html.escape(str(qa_dir))}</div>
      </div>
      <div class="actions">
        <button class="active" data-filter="all">All</button>
        <button data-filter="homepage">Homepage</button>
        <button data-filter="campaign">Campaign</button>
        <button data-filter="desktop">Desktop</button>
        <button data-filter="tablet">Tablet</button>
        <button data-filter="mobile">Mobile</button>
        <a class="button" href="{qa_dir.resolve().as_uri()}" target="_blank" rel="noreferrer">Open QA folder</a>
      </div>
    </div>
  </section>
  <section class="summary">{"".join(route_pills)}</section>
  <main class="board">
    <div class="empty" id="empty">No screenshots match this filter.</div>
    <section class="grid" id="grid">{"".join(cards)}</section>
  </main>
<script>
const buttons=[...document.querySelectorAll("[data-filter]")];
const cards=[...document.querySelectorAll(".card")];
const empty=document.getElementById("empty");

function applyFilter(filter){{
  let visible=0;
  for(const card of cards){{
    const target=card.dataset.target;
    const viewport=card.dataset.viewport;
    const show=filter==="all" || target===filter || viewport===filter || (filter==="mobile" && viewport.startsWith("mobile"));
    card.hidden=!show;
    if(show) visible++;
  }}
  empty.style.display=visible ? "none" : "block";
  for(const button of buttons) button.classList.toggle("active",button.dataset.filter===filter);
}}

for(const button of buttons) button.addEventListener("click",()=>applyFilter(button.dataset.filter));
</script>
</body>
</html>
"""

board_path.write_text(doc, encoding="utf-8")

print(str(board_path))
print(f"QA dir: {qa_dir}")
print(f"Screenshots: {len(images)}")
print(f"Assets copied to: {assets_dir}")

def open_file(path: pathlib.Path) -> None:
    try:
        proc_version = pathlib.Path("/proc/version")
        is_wsl = (
            "WSL_DISTRO_NAME" in os.environ
            or (
                proc_version.exists()
                and "microsoft" in proc_version.read_text(errors="ignore").lower()
            )
        )

        if is_wsl:
            win_path = subprocess.check_output(["wslpath", "-w", str(path)], text=True).strip()
            subprocess.Popen(["cmd.exe", "/c", "start", "", win_path], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        elif sys.platform == "darwin":
            subprocess.Popen(["open", str(path)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        elif os.name == "nt":
            os.startfile(str(path))  # type: ignore[attr-defined]
        else:
            subprocess.Popen(["xdg-open", str(path)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    except Exception as exc:
        print(f"Could not auto-open board: {exc}")

open_file(board_path)
PY
