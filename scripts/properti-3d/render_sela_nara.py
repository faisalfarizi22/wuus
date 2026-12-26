"""Render Sela & Nara previews from the local tour, without publishing test controls."""
from pathlib import Path
import subprocess
import sys

from playwright.sync_api import sync_playwright


WEB = Path(__file__).resolve().parents[2]
TOURS = WEB / "public/tours"
OUTPUT = Path(sys.argv[1]) if len(sys.argv) > 1 else WEB.parent / "outputs/properti-3d/uji/posters"
OUTPUT.mkdir(parents=True, exist_ok=True)
BASE = "http://127.0.0.1:43187/tours/"
RENDER = """
window.previewReady = () => view?.gpu && model && !loading && live;
window.previewFrame = ([index, hero]) => {
  window.holdPreview = true;
  fly = null;
  auto = false;
  resetInput();
  enhanced = true;
  camera = spot(index);
  if (hero) {
    story = true;
    progress = 0;
    buildTour();
    frame();
    story = false;
  }
  opening = doorTarget();
  slide = slideTarget();
  day = hero ? 3 : 2;
  lights = true;
  updateLight();
};
"""


def intercept(route):
    source = (TOURS / "main.js").read_text(encoding="utf-8")
    guard = "if (!model || loading || document.hidden) return;"
    assert source.count(guard) == 1, "Check the camera loop before capturing new previews"
    source = source.replace(guard, "if (window.holdPreview) return;\n  " + guard)
    route.fulfill(content_type="text/javascript", body=source + RENDER)


def views(home):
    nara = home == 72
    wide = (1600, 900) if nara else (1280, 800)
    phone = (720, 1280) if nara else (720, 1392)
    yield str(home), wide, 0, False
    yield f"m{home}", phone, 0, False
    if nara:
        yield "fasad-malam", wide, 0, True
        yield "fasad-malam-ponsel", phone, 0, True
    for i in range(1, 7 if nara else 6):
        yield f"room-{home}-{i}", (960, 620) if nara else (940, 588), i, False


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader"])
    for home in (72, 36, 30):
        page = browser.new_page(reduced_motion="reduce", device_scale_factor=1)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.route("**/tours/main.js*", intercept)
        page.goto(f"{BASE}index.html?type={home}&detail=tinggi")
        page.locator("#enter").click()
        page.wait_for_function("window.previewReady?.()")
        page.add_style_tag(content="""
          body *:not(#world *):not(#world):not(:has(#world)){visibility:hidden!important}
          #world{visibility:visible!important;opacity:1!important}
          *::before,*::after{content:none!important}
        """)
        for name, (w, h), i, hero in views(home):
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("args => previewFrame(args)", [i, hero])
            page.wait_for_timeout(180)
            assert not errors, errors
            page.screenshot(path=OUTPUT / f"{name}.png")
        page.close()
    browser.close()

# Keep review copies separate from the viewer until angles and lighting are checked.
subprocess.run(["node", "-e", """
    const sharp = require('sharp'), path = require('node:path');
    (async () => {
      for (const name of process.argv.slice(2)) {
        const stem = path.join(process.argv[1], name);
        const quality = name.startsWith('fasad') ? 82 : 88;
        await sharp(stem+'.png').webp({quality, effort:5}).toFile(stem+'.webp');
      }
    })().catch(e=>{ console.error(e); process.exitCode=1 });
""", str(OUTPUT.resolve()), *[v[0] for t in (72, 36, 30) for v in views(t)]], cwd=WEB, check=True)
print("Previews saved to", OUTPUT)
