// The files of the page (climate, land and waves) for a unit test, read from public/ the way the page reads them. jsdom
// has no pictures, so a small reader takes their bytes. Use it with:
//   vi.mock("../src/core/grey-png.js", () => ({ readGreyPngBytes: async (response) => response.bytes }));

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

// The bytes of a grey PNG with 8 bits for a pixel, as the tools write it (filter 0 or 2, see tools/climate/check-climate.js).
function readGreyPng(file) {
  const png = fs.readFileSync(file);
  const [width, height] = [png.readUInt32BE(16), png.readUInt32BE(20)];
  const parts = [];
  for (let at = 8; at < png.length; at += png.readUInt32BE(at) + 12) {
    if (png.toString("latin1", at + 4, at + 8) === "IDAT") {
      parts.push(png.subarray(at + 8, at + 8 + png.readUInt32BE(at)));
    }
  }
  const rows = zlib.inflateSync(Buffer.concat(parts));
  const bytes = new Uint8Array(width * height);
  for (let i = 0; i < bytes.length; i++) {
    const row = Math.floor(i / width);
    const above = row > 0 && rows[row * (width + 1)] === 2 ? bytes[i - width] : 0;
    bytes[i] = (rows[row * (width + 1) + 1 + (i % width)] + above) & 255;
  }
  return bytes;
}

// For globalThis.fetch: gives the files of public/, and nothing else.
export async function fetchPageFile(address) {
  const file = path.resolve("public", String(address));
  if (!fs.existsSync(file)) {
    return { ok: false, status: 404 };
  }
  return { ok: true, status: 200, bytes: readGreyPng(file) };
}
