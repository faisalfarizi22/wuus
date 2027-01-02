import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { collection, collectionCover, featuredHome, tourTitle, tourUrl, validUnit } from "../components/property/collection.ts";

const estate = collection.find(home => home.slug === "serambi-grove");
const route = "/tur/kawasan/serambi-grove";
const assets = "/tours/kawasan/serambi-grove/";
const file = path => new URL("../public" + path, import.meta.url);

test("estate links and images match the twelve published lots", () => {
  assert.equal(estate.example, true);
  assert.equal(tourUrl(estate), route);
  assert.equal(new Set(estate.units).size, 12);
  for (const unit of estate.units) {
    assert.match(unit, /^[AB][1-6]$/);
    assert.equal(tourUrl(estate, unit), route + "?unit=" + unit);
    assert.ok(tourTitle(estate, unit).includes("Kavling " + unit));
    assert.ok(statSync(file(collectionCover(estate, unit))).size > 0);
  }
  for (const invalid of ["B7", "A10", "a3", "", ["A3", "A4"], "../"]) {
    assert.equal(validUnit(estate, invalid), false);
    assert.equal(tourUrl(estate, invalid), route);
    assert.equal(collectionCover(estate, invalid), estate.cover);
  }
});

test("the four original tours keep their own routes and covers", () => {
  assert.equal(tourUrl(featuredHome), "/tur/rumah/72-120");
  for (const slug of ["72-120", "72", "36-72", "30-60"]) {
    const item = collection.find(home => home.project === "rumah" && home.slug === slug);
    assert.equal(tourUrl(item, "A3"), "/tur/rumah/" + slug);
    assert.ok(statSync(file(collectionCover(item))).size > 0);
  }
});

test("the player has its compressed geometry, textures and panorama fallback", () => {
  const config = (filename, key) => {
    const html = readFileSync(file(assets + filename), "utf8");
    return JSON.parse(html.split("<script>const " + key + "=")[1].split(";")[0]);
  };
  const player = config("index.html", "cfg");
  const bytes = gunzipSync(readFileSync(file(assets + "jalan.bin"))).length;
  for (const part of player.parts) {
    assert.ok(part.start + part.verts * 16 + part.count * (part.verts < 65536 ? 2 : 4) <= bytes);
  }
  for (const name of [...player.images, "transport-hp.webp", "sampul.webp"]) {
    assert.ok(statSync(file(assets + name)).size > 0);
  }
  const { poses } = config("panorama.html", "config");
  assert.equal(Object.keys(poses).length, 15);
  for (const key of Object.keys(poses)) {
    for (const dir of ["detail", "pano", "malam"]) {
      assert.ok(statSync(file(assets + dir + "/" + key + ".webp")).size > 0);
    }
  }
});
