// The files of the sharp Earth: their addresses, the open sea, and a way back that loads nothing.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const SEA = { level: { source: "land", zoom: 6 }, row: 1, column: 0 };
const DEEP = { level: { source: "deep", zoom: 7 }, row: 30, column: 69 };
const { signal } = new AbortController();

let loadTile;
let asked;

// Each test starts with no files in memory.
beforeEach(async () => {
  vi.resetModules();
  ({ loadTile } = await import("../src/data/ground-tiles.js"));
  asked = [];
  vi.stubGlobal("createImageBitmap", async (file) => file);
  vi.stubGlobal("fetch", async (address) => {
    asked.push(address);
    return new Response(address.endsWith("tiles.json") ? '{"6":["11","01"]}' : "a picture");
  });
});

afterEach(() => vi.unstubAllGlobals());

test("open sea asks for no picture", async () => {
  expect(await loadTile(SEA, signal)).toBeNull();
  expect(asked).toEqual(["./globe/land/tiles.json"]);
});

test("a part of Sentinel-2 is four pictures of the next zoom, each in its corner", async () => {
  const { pictures, lights } = await loadTile(DEEP, signal);
  const start = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/8/";
  expect(asked).toEqual(["60/138", "60/139", "61/138", "61/139"].map((at) => `${start}${at}.jpg`));
  expect(pictures.map(({ x, y }) => [x, y])).toEqual([
    [0, 0],
    [256, 0],
    [0, 256],
    [256, 256],
  ]);
  expect(lights).toBeNull();
});

test("a way back loads nothing", async () => {
  await loadTile(DEEP, signal);
  await loadTile(DEEP, signal);
  expect(asked).toHaveLength(4);
});

test("a picture that does not come is an error, and it is asked again", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 503 }));
  await expect(loadTile(DEEP, signal)).rejects.toThrow("503");
  vi.stubGlobal("fetch", async () => new Response("a picture"));
  expect((await loadTile(DEEP, signal)).pictures).toHaveLength(4);
});
