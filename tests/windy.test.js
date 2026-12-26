// The webcams of Windy: the server part, the boxes, and what the app makes of the answers. All with saved answers of Windy.
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { MOST_BOXES, chooseBoxes, getBox } from "../src/windy/boxes.js";
import { createWindy, isWindyAddress } from "../src/windy/windy.js";
import worker, { getQuestion } from "../windy/worker.js";
import clusters from "./saved-answers/windy/clusters.json";
import webcam from "./saved-answers/windy/webcam.json";

const HOME = "https://meanwhile.isik.no";
const KEY = "a-secret";

const answer = (content, status = 200) => new Response(JSON.stringify(content), { status });
const ask = (path, origin = HOME, method = "GET") =>
  worker.fetch(new Request(`https://worker.test${path}`, { method, headers: { origin } }), {
    WINDY_KEY: KEY,
  });

beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (address) => answer(address.includes("/map/clusters") ? clusters : webcam)),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("the Worker asks Windy with the key for one box, and gives back only what the app needs", async () => {
  const given = await ask("/clusters/4/6/4");
  const [address, { headers }] = fetch.mock.calls[0];
  const params = new URL(address).searchParams;
  expect(headers["x-windy-api-key"]).toBe(KEY);
  // The second box from the top, that begins in Greenwich.
  expect(["northLat", "southLat", "westLon", "eastLon"].map((name) => +params.get(name))).toEqual([
    67.5, 45, 0, 45,
  ]);
  const rows = await given.json();
  expect(rows[0]).toEqual([
    1793909348,
    "Zagreb: Gyps Webcam - Zoo Live",
    "Zagreb",
    "Croatia",
    45.8263,
    16.01994,
  ]);
  // Windy does not know the town, so it is the region.
  expect(rows.at(-1).slice(2, 4)).toEqual(["Koshi Province", "Nepal"]);
  expect(given.headers.get("access-control-allow-origin")).toBe(HOME);
  expect(given.headers.get("cache-control")).toBe("public, max-age=300");
});

test("the Worker gives one webcam with the player of its last day, and no link to change it", async () => {
  expect(await (await ask("/webcams/1793912935")).json()).toEqual({
    id: 1793912935,
    title: "Starnberg › South-east: Starnberger See",
    city: "Starnberg",
    country: "Germany",
    latitude: 47.99119,
    longitude: 11.33863,
    player: "https://webcams.windy.com/webcams/public/embed/player/1793912935/day",
  });
});

test("the Worker asks nothing for other pages and for addresses that are not right", async () => {
  for (const origin of ["", "https://example.com", "https://meanwhile.isik.no.example.com"]) {
    expect((await ask("/clusters/4/6/4", origin)).status).toBe(403);
  }
  const wrong = [
    "/",
    "/clusters/3/0/0",
    "/clusters/19/0/0",
    "/clusters/4/8/0",
    "/clusters/4/0/8",
    "/clusters/4/-1/0",
    "/clusters/4/1.5/0",
    "/webcams/abc",
    "/webcams/1/../2x",
    "/webcams?limit=50",
  ];
  for (const path of wrong) {
    expect((await ask(path)).status, path).toBe(400);
  }
  expect((await ask("/webcams/1", HOME, "POST")).status).toBe(400);
  expect(fetch).not.toHaveBeenCalled();
});

test("the Worker passes on that Windy had too many questions, and says when a webcam is gone", async () => {
  fetch.mockResolvedValueOnce(new Response("", { status: 429, headers: { "retry-after": "17" } }));
  const busy = await ask("/webcams/1");
  expect([busy.status, busy.headers.get("retry-after")]).toEqual([429, "17"]);
  fetch.mockResolvedValueOnce(answer({}, 404));
  expect((await ask("/webcams/1")).status).toBe(404);
  fetch.mockResolvedValueOnce(answer({ ...webcam, status: "inactive" }));
  expect((await ask("/webcams/1")).status).toBe(404);
  fetch.mockRejectedValueOnce(new Error("no line"));
  expect((await ask("/webcams/1")).status).toBe(502);
});

test("the Worker keeps an answer in the cache of Cloudflare, and never one that failed", async () => {
  const kept = new Map();
  vi.stubGlobal("caches", {
    default: {
      match: async (name) => kept.get(name)?.clone(),
      put: async (name, response) => kept.set(name, response),
    },
  });
  fetch.mockResolvedValueOnce(answer({}, 500));
  expect((await ask("/clusters/4/6/4")).status).toBe(502);
  await ask("/clusters/4/6/4");
  // Another page, and an address with something behind it: still the same question.
  const again = await ask("/clusters/4/6/4?a=1", "http://127.0.0.1:5173");
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(again.headers.get("access-control-allow-origin")).toBe("http://127.0.0.1:5173");
  expect(await again.json()).toHaveLength(clusters.length);
});

test("the box of a place holds that place, at each zoom and at the edges of the map", () => {
  const places = [
    { latitude: 59.91, longitude: 10.75 },
    { latitude: -33.9, longitude: 18.4 },
    { latitude: 90, longitude: 180 },
    { latitude: -90, longitude: -180 },
  ];
  for (const place of places) {
    for (let zoom = 4; zoom <= 18; zoom++) {
      const params = new URLSearchParams(getQuestion(getBox(zoom, place)).split("?")[1]);
      const [north, south, east, west] = ["northLat", "southLat", "eastLon", "westLon"].map(
        (name) => +params.get(name),
      );
      expect(place.latitude).toBeGreaterThanOrEqual(south);
      expect(place.latitude).toBeLessThanOrEqual(north);
      const longitude = place.longitude === 180 ? -180 : place.longitude;
      expect(longitude).toBeGreaterThanOrEqual(west);
      expect(longitude).toBeLessThan(east);
      expect(north - south).toBeLessThanOrEqual(22.5 / 2 ** (zoom - 4));
    }
  }
});

test("a view asks at most 8 boxes, small ones from near", () => {
  const spread = (degrees) =>
    Array.from({ length: 144 }, (_, i) => ({
      latitude: 47 + ((i % 12) / 11 - 0.5) * degrees,
      longitude: 11 + (Math.floor(i / 12) / 11 - 0.5) * 2 * degrees,
    }));
  const getZoom = (boxes) => Number(boxes[0].split("/")[2]);
  const [far, near] = [chooseBoxes(spread(80)), chooseBoxes(spread(1))];
  expect(far).toHaveLength(MOST_BOXES);
  expect(getZoom(far)).toBe(4);
  expect(near.length).toBeLessThanOrEqual(MOST_BOXES);
  expect(getZoom(near)).toBeGreaterThan(8);
  expect(chooseBoxes([])).toEqual([]);
});

// The app and the Worker together.
function startApp(saved = null) {
  const store = new Map([["meanwhile-windy", saved]]);
  const asked = [];
  const askWindy = fetch;
  vi.stubGlobal("fetch", (address, options) => {
    if (address.startsWith("https://api.windy.com")) {
      return askWindy(address, options);
    }
    asked.push(address);
    return ask(address.replace("/service", ""));
  });
  const windy = createWindy({
    service: "/service",
    getZone: () => "Europe/Berlin",
    getStorage: () => ({
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, text) => store.set(key, text),
    }),
  });
  return { windy, asked, store };
}

test("a webcam is a camera for the app, and its line does not say the town again", async () => {
  const { windy } = startApp();
  const [zagreb, , , nepal] = await windy.askBox("/clusters/4/6/4");
  expect(zagreb).toMatchObject({
    id: "windy-1793909348",
    name: "Zagreb, Croatia",
    spot: "Gyps Webcam - Zoo Live",
    zone: "Europe/Berlin",
    isGood: false,
  });
  expect(nepal.name).toBe("Koshi Province, Nepal");
  expect(windy.find("windy-1793909348")).toBe(zagreb);
});

test("the same box is not asked twice in 5 minutes, but again at once when it failed", async () => {
  vi.useFakeTimers();
  const { windy, asked } = startApp();
  fetch.mockClear?.();
  await windy.askBox("/clusters/4/6/4");
  await windy.askBox("/clusters/4/6/4");
  expect(asked).toHaveLength(1);
  vi.advanceTimersByTime(5 * 60 * 1000 + 1);
  await windy.askBox("/clusters/4/6/4");
  expect(asked).toHaveLength(2);
  await expect(windy.askBox("/clusters/3/0/0")).rejects.toThrow();
  await expect(windy.askBox("/clusters/3/0/0")).rejects.toThrow();
  expect(asked).toHaveLength(4);
});

test("of a saved webcam only its number, its name and its place are kept, and it is asked again", async () => {
  const first = startApp();
  await first.windy.askWebcam("windy-1793912935");
  first.windy.keep(["teide", "windy-1793912935"]);
  const saved = first.store.get("meanwhile-windy");
  expect(JSON.parse(saved)).toEqual([[1793912935, "Starnberg, Germany", 47.99119, 11.33863]]);

  const { windy, asked } = startApp(saved);
  const camera = windy.find("windy-1793912935");
  expect(camera).toMatchObject({ name: "Starnberg, Germany", spot: "" });
  const { player } = await windy.askWebcam(camera.id);
  expect(asked).toEqual(["/service/webcams/1793912935"]);
  expect(player).toMatch(/^https:\/\/webcams\.windy\.com\//);
  expect(camera.spot).toBe("South-east: Starnberger See");
});

test("a webcam that is gone gives null, and a broken store changes nothing", async () => {
  const { windy } = startApp('[["x"],3,[1,"A"],[1,"A",null,2]]');
  expect(windy.find("windy-1")).toBeNull();
  vi.stubGlobal("fetch", async () => answer(null, 404));
  expect(await windy.askWebcam("windy-1")).toBeNull();
  vi.stubGlobal("fetch", async () => answer(null, 429));
  await expect(windy.askWebcam("windy-2")).rejects.toThrow();
});

test("only a number behind the first word is an address of Windy", () => {
  expect(
    ["windy-1793912935", "windy-", "windy-1a", "windy-0", "road-1"].map(isWindyAddress),
  ).toEqual([true, false, false, false, false]);
});
