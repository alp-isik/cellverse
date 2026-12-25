// The files of the sharp Earth: their addresses, the open sea, and a way back that loads nothing.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const SEA = { level: { source: "land", zoom: 6 }, row: 1, column: 0 };
const QUARTER = { level: { source: "deep", zoom: 1, columns: 2, rows: 2 }, row: 0, column: 0 };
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
  expect(asked).toEqual(["/globe/land/tiles.json"]);
});

// Part 0/0 of zoom 1 is the north-west quarter of the world: from -20037508.343 to 0 meters, and from 0 to 20037508.343.
test("a part of Sentinel-2 is one picture of its place", async () => {
  const { picture, lights } = await loadTile(QUARTER, signal);
  const { host, searchParams } = new URL(asked[0]);
  expect(asked).toHaveLength(1);
  expect(host).toBe("tiles.maps.eox.at");
  expect(searchParams.get("bbox")).toBe("-20037508.343,0.000,0.000,20037508.343");
  expect([searchParams.get("width"), searchParams.get("height")]).toEqual(["512", "512"]);
  expect(await picture.text()).toBe("a picture");
  expect(lights).toBeNull();
});

test("a way back loads nothing", async () => {
  await loadTile(QUARTER, signal);
  await loadTile(QUARTER, signal);
  expect(asked).toHaveLength(1);
});

test("a picture that does not come is an error, and it is asked again", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 503 }));
  await expect(loadTile(QUARTER, signal)).rejects.toThrow("503");
  vi.stubGlobal("fetch", async () => new Response("a picture"));
  expect((await loadTile(QUARTER, signal)).picture).toBeInstanceOf(Blob);
});
