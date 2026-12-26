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

test("a picture that came cut off is asked again at once, past the memory of the browser", async () => {
  const kinds = [];
  vi.stubGlobal("fetch", async (address, { cache }) => {
    kinds.push(cache);
    return new Response(kinds.length === 1 ? "half a pic" : "a picture");
  });
  vi.stubGlobal("createImageBitmap", async (file) => {
    if ((await file.text()) !== "a picture") {
      throw new Error("The source image could not be decoded.");
    }
    return file;
  });
  expect((await loadTile(DEEP, signal)).pictures).toHaveLength(4);
  expect(kinds).toEqual(["default", "default", "default", "default", "reload"]);
});

test("a list of the land that came broken is asked again", async () => {
  vi.stubGlobal("fetch", async () => new Response('{"6":["1'));
  await expect(loadTile(SEA, signal)).rejects.toThrow();
  vi.stubGlobal("fetch", async () => new Response('{"6":["11","01"]}'));
  expect(await loadTile(SEA, signal)).toBeNull();
});

test("a worker that stops is an error for all that waits, and the next question starts a new one", async () => {
  const workers = [];
  class SilentWorker extends EventTarget {
    constructor() {
      super();
      workers.push(this);
    }
    postMessage({ id }) {
      this.lastId = id;
    }
    terminate() {}
  }
  vi.stubGlobal("Worker", SilentWorker);
  const land = { ...SEA, column: 1 };
  const other = { ...SEA, row: 0 };
  const loads = [loadTile(land, signal), loadTile(other, signal)];
  const answers = Promise.allSettled(loads);
  await vi.waitFor(() => expect(workers[0]?.lastId).toBe(2));
  workers[0].dispatchEvent(new Event("error"));
  expect((await answers).map(({ status }) => status)).toEqual(["rejected", "rejected"]);

  const again = loadTile(land, signal);
  await vi.waitFor(() => expect(workers[1]?.lastId).toBe(3));
  const data = { id: 3, pictures: ["the land", "the lights"] };
  workers[1].dispatchEvent(Object.assign(new Event("message"), { data }));
  expect((await again).lights).toBe("the lights");
});

// An answer that never comes, but ends with its signal, as in a browser.
const hang = (address, { signal: ending }) =>
  new Promise((_, reject) => {
    ending?.addEventListener("abort", () => reject(ending.reason));
  });

test("a file that never comes is an error after 30 seconds, for our own list too", async () => {
  const limit = new AbortController();
  const setLimit = vi.spyOn(AbortSignal, "timeout").mockReturnValue(limit.signal);
  vi.stubGlobal("fetch", hang);
  const answers = Promise.allSettled([loadTile(DEEP, signal), loadTile(SEA, signal)]);
  expect(setLimit).toHaveBeenCalledWith(30_000);
  limit.abort(new DOMException("Too late", "TimeoutError"));
  const reasons = (await answers).map(({ reason }) => reason.name);
  expect(reasons).toEqual(["TimeoutError", "TimeoutError"]);
  setLimit.mockRestore();
});

test("a view that moves on still ends its questions at once", async () => {
  vi.stubGlobal("fetch", hang);
  const stop = new AbortController();
  const answer = loadTile(DEEP, stop.signal);
  stop.abort();
  await expect(answer).rejects.toMatchObject({ name: "AbortError" });
});

test("a browser that cannot join two signals still loads the land, and ends it with the view", async () => {
  const join = AbortSignal.any;
  AbortSignal.any = undefined;
  try {
    expect((await loadTile(DEEP, signal)).pictures).toHaveLength(4);
    vi.stubGlobal("fetch", hang);
    const stop = new AbortController();
    const answer = loadTile({ ...DEEP, row: 31 }, stop.signal);
    stop.abort();
    await expect(answer).rejects.toMatchObject({ name: "AbortError" });
  } finally {
    AbortSignal.any = join;
  }
});
