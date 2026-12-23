// @vitest-environment jsdom
// How open the sea is at real places, from the files of the page: only an ocean has big waves.

import { existsSync, readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OPEN_OCEAN } from "../src/painted/whole/shaders/surf.js";
import { getOpenSeaAt } from "../src/place/waves.js";

const ROW = 200;

// The bytes of a file of tools/land/build-waves.py: grey, with no filter on its rows.
function readGrey(path) {
  const file = readFileSync(path);
  const start = file.indexOf("IDAT");
  const length = file.readUInt32BE(start - 4);
  const rows = inflateSync(file.subarray(start + 4, start + 4 + length));
  return Uint8Array.from(rows.filter((_, i) => i % (ROW + 1) !== 0));
}

vi.mock("../src/core/grey-png.js", () => ({ readGreyPngBytes: (response) => response.bytes }));

async function getOpenSea(latitude, longitude) {
  vi.stubGlobal("fetch", async (address) => {
    const path = "public/" + address;
    return existsSync(path)
      ? { ok: true, status: 200, bytes: readGrey(path) }
      : { ok: false, status: 404 };
  });
  getOpenSeaAt(latitude, longitude);
  await vi.waitFor(() => expect(getOpenSeaAt(latitude, longitude)).not.toBe(null));
  return getOpenSeaAt(latitude, longitude);
}

afterEach(() => {
  vi.unstubAllGlobals();
  history.replaceState(null, "", "/");
});

describe("getOpenSeaAt", () => {
  it.each([
    ["Lisbon", 38.72, -9.14],
    ["Sydney", -33.87, 151.21],
    ["Rio de Janeiro", -22.91, -43.18],
    ["Biarritz", 43.48, -1.56],
  ])("finds an open ocean at %s", async (_, latitude, longitude) => {
    expect(await getOpenSea(latitude, longitude)).toBeGreaterThanOrEqual(OPEN_OCEAN);
  });

  it.each([
    ["Oslo, in its fjord", 59.91, 10.75, 0.15],
    ["Bergen, behind its islands", 60.39, 5.32, 0.4],
    ["Istanbul, at its strait", 41.01, 28.95, 0.3],
    ["Izmir, in its gulf", 38.41, 27.14, 0.2],
    ["Dubai, at an inner sea", 25.27, 55.3, 0.45],
    ["Tel Aviv, at the end of the Mediterranean", 32.08, 34.78, 0.6],
  ])("finds small waves at %s", async (_, latitude, longitude, most) => {
    const openSea = await getOpenSea(latitude, longitude);
    expect(openSea).toBeGreaterThan(0);
    expect(openSea).toBeLessThan(most);
  });

  it("gives some waves at an island that is on no map, and takes ?waves=", async () => {
    // The middle of the Pacific.
    expect(await getOpenSea(-45, -120)).toBe(0.5);
    history.replaceState(null, "", "/?waves=0.1");
    expect(getOpenSeaAt(-45, -120)).toBe(0.1);
    history.replaceState(null, "", "/?waves=wild");
    expect(getOpenSeaAt(-45, -120)).toBe(0.5);
  });
});
