// The files of the sharp Earth: their addresses, the open sea, and a way back that loads nothing.
import { afterEach, beforeEach, expect, test, vi } from "vitest";

const SEA = { level: { source: "land", zoom: 6 }, row: 1, column: 0 };
const CORNER = { level: { source: "deep", zoom: 2, columns: 4, rows: 4 }, row: 1, column: 1 };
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

// Level 2 has 4 x 4 parts, so the four parts in its north-west corner are a quarter of the world: from -20037508.343 to 0 meters, and
// from 0 to 20037508.343.
test("four parts of Sentinel-2 are one picture, and each one gets its corner", async () => {
  const cut = vi.fn(async (file) => file);
  vi.stubGlobal("createImageBitmap", cut);
  const { lights } = await loadTile(CORNER, signal);
  await Promise.all([loadTile(CORNER, signal), loadTile({ ...CORNER, row: 0 }, signal)]);
  const { host, searchParams } = new URL(asked[0]);
  expect(asked).toHaveLength(1);
  expect(host).toBe("tiles.maps.eox.at");
  expect(searchParams.get("bbox")).toBe("-20037508.343,0.000,0.000,20037508.343");
  expect([searchParams.get("width"), searchParams.get("height")]).toEqual(["1024", "1024"]);
  expect(cut.mock.calls.map(([, ...box]) => box)).toEqual([
    [512, 512, 512, 512],
    [512, 512, 512, 512],
    [512, 0, 512, 512],
  ]);
  expect(lights).toBeNull();
});

test("a question goes on while one of its parts still needs it", async () => {
  const signals = [];
  vi.stubGlobal("fetch", (address, { signal: stop }) => {
    signals.push(stop);
    return new Promise(() => {});
  });
  const [first, second] = [new AbortController(), new AbortController()];
  loadTile(CORNER, first.signal);
  loadTile({ ...CORNER, row: 0 }, second.signal);
  first.abort();
  expect(signals.map(({ aborted }) => aborted)).toEqual([false]);
  second.abort();
  expect(signals.map(({ aborted }) => aborted)).toEqual([true]);
});

test("a picture that does not come is an error, and it is asked again", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 503 }));
  await expect(loadTile(CORNER, signal)).rejects.toThrow("503");
  vi.stubGlobal("fetch", async () => new Response("a picture"));
  expect((await loadTile(CORNER, signal)).picture).toBeInstanceOf(Blob);
});
