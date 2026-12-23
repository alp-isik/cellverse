// The small art that a painting and the globe show first: each view has it, and it is small enough to be there early.

import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const VIEWS = "src/painted/views";
const views = fs
  .readdirSync(VIEWS)
  .filter((view) => fs.existsSync(path.join(VIEWS, view, "fine/mask.webp")));

// The width and height of a WebP picture (the format: https://developers.google.com/speed/webp/docs/riff_container).
function readSize(file) {
  const bytes = fs.readFileSync(file);
  const kind = bytes.toString("latin1", 12, 16);
  if (kind === "VP8X") {
    return [bytes.readUIntLE(24, 3) + 1, bytes.readUIntLE(27, 3) + 1];
  }
  if (kind === "VP8L") {
    const bits = bytes.readUInt32LE(21);
    return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
  }
  return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
}

const getBytes = (folder) =>
  fs.readdirSync(folder).reduce((sum, name) => sum + fs.statSync(path.join(folder, name)).size, 0);

describe("the first art", () => {
  it.each(views)("of %s has a small copy of each picture", (view) => {
    const at = (folder, name) => path.join(VIEWS, view, folder, name);
    const pictures = fs.readdirSync(at("fine", "")).filter((name) => name.endsWith(".webp"));
    expect(fs.readdirSync(at("first", "")).sort()).toEqual(pictures.sort());
    for (const name of pictures.filter((picture) => picture !== "sprites.webp")) {
      expect(readSize(at("first", name)), name).toEqual([640, 360]);
    }
    // Half the size of the sheet, rounded up.
    const half = readSize(at("fine", "sprites.webp")).map((side) => Math.ceil(side / 2));
    expect(readSize(at("first", "sprites.webp"))).toEqual(half);
    // 400 KB take 2 seconds on Slow 4G.
    expect(getBytes(at("first", ""))).toBeLessThan(400 * 1024);
  });

  it("of the globe has a small copy of each map", () => {
    for (const map of ["earth", "relief", "seasons"]) {
      const quarter = readSize(`public/globe/${map}.webp`).map((side) => side / 4);
      expect(readSize(`public/globe/first/${map}.webp`), map).toEqual(quarter);
    }
    expect(getBytes("public/globe/first")).toBeLessThan(100 * 1024);
  });
});
