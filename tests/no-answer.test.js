// @vitest-environment jsdom
// A service or a file that takes the request and never answers: the page gives up after a while, says so where the visitor
// waits for it, and asks again.

import fs from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const PAGE_HTML = fs.readFileSync("index.html", "utf8").match(/<body>([\s\S]*)<\/body>/)[1];
const MINUTE_MS = 60 * 1000;

let fetchStub;

// Only the time limit of the page ends a request here. The limit runs on the timers of the test.
beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  document.body.innerHTML = PAGE_HTML;
  vi.spyOn(AbortSignal, "timeout").mockImplementation((ms) => {
    const controller = new AbortController();
    setTimeout(() => controller.abort(new DOMException("Too late", "TimeoutError")), ms);
    return controller.signal;
  });
  fetchStub = vi.fn(
    (address, { signal } = {}) =>
      new Promise((resolve, reject) => {
        signal?.addEventListener("abort", () => reject(signal.reason));
      }),
  );
  vi.stubGlobal("fetch", fetchStub);
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  history.replaceState(null, "", "/");
});

const countAsked = (part) => fetchStub.mock.calls.filter(([url]) => url.includes(part)).length;
const getMessage = () => document.getElementById("city-message").textContent;

describe("a city search with no answer", () => {
  it("does not say Searching for ever", async () => {
    await import("../src/ui/city-search.js");
    document.getElementById("place").click();
    const input = document.getElementById("city-input");
    input.value = "Tokyo";
    input.dispatchEvent(new Event("input"));
    await vi.advanceTimersByTimeAsync(1000);
    expect(getMessage()).toBe("Searching...");
    await vi.advanceTimersByTimeAsync(10 * 1000);
    expect(getMessage()).toMatch(/Could not search/);
  });

  it("says so for a link to a city, with the name ready to try again", async () => {
    history.replaceState(null, "", "/?city=Tokyo");
    await import("../src/ui/city-search.js");
    await vi.advanceTimersByTimeAsync(20 * 1000);
    expect(document.getElementById("city-search").hidden).toBe(false);
    expect(document.getElementById("city-input").value).toBe("Tokyo");
    expect(getMessage()).toMatch(/Could not search/);
  });
});

describe("a fact of the place with no answer", () => {
  it("is asked again: its name", async () => {
    const { findPlaceName } = await import("../src/place/geocoding.js");
    const lookup = expect(findPlaceName(60.39, 5.32)).rejects.toThrow("Too late");
    await vi.advanceTimersByTimeAsync(10 * 1000);
    await lookup;
  });

  it("is asked again: its weather, long before the next refresh", async () => {
    const { startWeather } = await import("../src/world/weather/weather.js");
    startWeather();
    await vi.advanceTimersByTimeAsync(2 * MINUTE_MS);
    expect(countAsked("api.open-meteo.com/v1/forecast")).toBe(2);
  });

  it("is asked again: its land", async () => {
    const { getGridLandAt } = await import("../src/place/land.js");
    getGridLandAt(60.39, 5.32);
    await vi.advanceTimersByTimeAsync(3 * MINUTE_MS);
    getGridLandAt(60.39, 5.32);
    expect(countAsked("land/N60E000.png")).toBe(2);
  });

  it("is asked again: its climate on the open sea, where the page has no file", async () => {
    const { getPlaceSeasons } = await import("../src/place/climate.js");
    fetchStub.mockResolvedValueOnce({ ok: false, status: 404 });
    getPlaceSeasons(-62.5, -172.5);
    await vi.advanceTimersByTimeAsync(0);
    getPlaceSeasons(-62.5, -172.5);
    await vi.advanceTimersByTimeAsync(3 * MINUTE_MS);
    getPlaceSeasons(-62.5, -172.5);
    expect(countAsked("archive-api.open-meteo.com")).toBe(2);
  });
});

describe("the map of the coarse globe with no answer", () => {
  it("is asked again", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { getWorldMapCells } = await import("../src/world/globe/world-map.js");
    getWorldMapCells();
    await vi.advanceTimersByTimeAsync(3 * MINUTE_MS);
    getWorldMapCells();
    expect(countAsked("globe/world-map.png")).toBe(2);
  });
});
