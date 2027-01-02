// Import the standalone R12 web export. Run manually when its assets change.
// The committed player is self-contained and Next builds do not need Blender.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import assert from "node:assert/strict";

const src = resolve(process.argv[2] || "../outputs/properti-3d/Serambi-Grove-A3-R12/tur");
const dest = fileURLToPath(new URL("../../../public/tours/kawasan/serambi-grove/", import.meta.url));
const shared = ["manrope.woff2", "newsreader.woff2", "sky.webp"];
for (const file of shared) {
  assert.deepEqual(readFileSync(join(src, file)), readFileSync(join(dest, "../..", file)), file);
}
const include = (source, name = source) => {
  mkdirSync(resolve(dest, name, ".."), { recursive: true });
  copyFileSync(join(src, source), join(dest, name));
};
const read = name => readFileSync(join(src, name), "utf8").replaceAll("\r\n", "\n");
const inline = (html, key) => JSON.parse(html.split("<script>const " + key + "=")[1].split(";")[0]);
const player = read("index.html");
const pano = read("panorama.html");
const cfg = inline(player, "cfg");
const config = inline(pano, "config");
assert.ok(!config.inline && config.hd && config.night && config.focus);
assert.equal(Object.keys(config.poses).length, 15);
assert.ok(cfg.parts.length > 0 && !cfg.mesh);
const raw = gunzipSync(readFileSync(join(src, "jalan.gz")));
for (const part of cfg.parts) {
  assert.ok(part.start + part.verts * 16 + part.count * (part.verts < 65536 ? 2 : 4) <= raw.length);
}
// The renderer decompresses this payload itself. Do not serve with Content-Encoding: gzip.
include("jalan.gz", "jalan.bin");
for (const name of [...cfg.images, "transport-hp.webp"]) {
  assert.match(name, /^[\w-]+\.webp$/);
  if (!shared.includes(name)) include(name);
}
for (const key of Object.keys(config.poses)) {
  assert.match(key, /^\w+$/);
  for (const dir of ["detail", "pano", "malam"]) include(dir + "/" + key + ".webp");
}
for (const key of ["Anyaman", "Bantal", "BantalSofa", "Detail", "Palem"]) include("fokus/" + key + ".jpg");

function adapt(html, before, after) {
  assert.equal(html.split(before).length, 2, "Check adapter for " + before);
  return html.replace(before, () => after);
}
function common(html) {
  for (const file of shared.slice(0, 2)) html = adapt(html, "url(" + file + ")", "url(../../" + file + ")");
  return adapt(html, "<head>", '<head>\n<meta name="robots" content="noindex">');
}
let web = common(player);
web = adapt(web, '"sky.webp"', '"../../sky.webp"');
web = adapt(web, "fetch('jalan.gz')", "fetch('jalan.bin')");
web = adapt(web, "Menyiapkan rumah A3…", "Memuat Serambi Grove…");
web = adapt(web, "<main>", '<main aria-busy="true">');
web = adapt(web, "</style>", `main[aria-busy="true"]{background:linear-gradient(#10253644,#10253666),url(sampul.webp) center/cover}
main[aria-busy="true"] #scene{visibility:hidden}
@media(max-height:275px) and (orientation:landscape){
 #stick{bottom:auto;top:64px;width:60px;height:60px;min-width:0}
}
</style>`);
web = adapt(web, "triangles=renderer.paint(frame(w/h),night);", "triangles=renderer.paint(frame(w/h),night);\n if(canvas.parentElement.hasAttribute('aria-busy'))canvas.parentElement.removeAttribute('aria-busy');");
web = adapt(web, "const link=new URL(location.href);", "const link=new URL('/tur/kawasan/serambi-grove',location.origin);");
web = adapt(web, "if(!offline)history.replaceState(null,'',plotLink());", "history.replaceState(null,'','?unit='+chosenPlot);");
web = adapt(web, "\ninit();", [
  "",
  "window.addEventListener('wuus:properti',({detail})=>{",
  " if(parent!==window)parent.postMessage({tour:'kawasan',...detail},location.origin);",
  "});",
  "init();",
].join("\n"));
writeFileSync(join(dest, "index.html"), web.replace(/[ \t]+$/gm, ""));
writeFileSync(join(dest, "panorama.html"), common(pano).replace(/[ \t]+$/gm, ""));
