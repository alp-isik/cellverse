// @vitest-environment jsdom
// What the page asks for before the app is there: the files that its first picture needs, and nothing else.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

async function getEarlyFiles(address = "/") {
  history.replaceState(null, "", address);
  vi.resetModules();
  await import("../src/start.js");
  return [...document.head.querySelectorAll("link")].map((link) => link.getAttribute("href"));
}

beforeEach(() => vi.stubGlobal("ENGINE_FILES", ["assets/engine.js"]));

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  document.head.replaceChildren();
  history.replaceState(null, "", "/");
});

describe("the early files", () => {
  it("are the facts, the weather and the engine for a visitor whose place is known", async () => {
    localStorage.setItem("digitalClockPlace", '{"latitude":59.913,"longitude":10.746}');
    const files = await getEarlyFiles();
    expect(files).toContain("land/N50E010.png");
    expect(files).toContain("climate/N50E010.png");
    expect(files).toContain("waves/N50E010.png");
    expect(files).toContain("assets/engine.js");
    const weather = new URL(files.find((file) => file.startsWith("https://api.open-meteo.com/")));
    expect(weather.searchParams.get("latitude")).toBe("59.91");
    expect(weather.searchParams.get("current")).toContain("weather_code");
  });

  it("are the small maps of the globe on a first visit, and after a no to the location", async () => {
    const maps = ["earth", "relief", "seasons"].map((name) => `globe/first/${name}.webp`);
    expect(await getEarlyFiles()).toEqual(maps);
    document.head.replaceChildren();
    localStorage.setItem("digitalClockPlace", '"declined"');
    expect(await getEarlyFiles()).toEqual(maps);
  });

  it("are none for an address with test values, which can show anything", async () => {
    localStorage.setItem("digitalClockPlace", '{"latitude":59.913,"longitude":10.746}');
    expect(await getEarlyFiles("/?city=Paris")).toEqual([]);
  });
});
