"""Capture the interactive model, including the enhanced suite, for photo fallback."""
import json
from pathlib import Path
import subprocess

from playwright.sync_api import sync_playwright

project = Path(__file__).resolve().parents[2]
out = project / "public/tours/koleksi"
raw = project.parent / "outputs/properti-3d/koleksi-uji/posters-raw"
raw.mkdir(parents=True, exist_ok=True)
meta = json.loads((out / "paksara.json").read_text(encoding="utf-8"))
convert = """
const sharp = require('sharp');
const [name, target, width] = process.argv.slice(1);
sharp(name).resize(Number(width)).webp({quality:90, effort:5}).toFile(target)
  .catch(e => { console.error(e); process.exitCode = 1; });
"""
shots = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 1600, "height": 1000})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto("http://127.0.0.1:43187/tours/koleksi/index.html?id=aksara&scale=1.25&detail=tinggi")
    page.wait_for_function("window.__koleksi?.ready", timeout=40000)
    if not page.evaluate("__koleksi.health().gpu && !__koleksi.health().failure"):
        raise RuntimeError("WebGL2 required to capture Aksara")
    for i, room in enumerate(meta["rooms"]):
        page.evaluate("i => __koleksi.go(i, {ui:false, mood:2, time:3.15})", i)
        page.wait_for_load_state("networkidle")
        page.wait_for_timeout(500 if room["id"] == "kamar-utama" else 200)
        name = f"room-aksara-{i}" if i else "aksara"
        frame = raw / (name + ".png")
        page.screenshot(path=frame)
        shots.append((frame, out / (name + ".webp"), "1280" if i else "1600"))
    browser.close()
if errors:
    raise RuntimeError(errors[:3])
for frame, target, width in shots:
    subprocess.run(["node", "-e", convert, str(frame), str(target), width], cwd=project, check=True)
print("Captured", len(shots), "views of Aksara")
