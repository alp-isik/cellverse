// @vitest-environment jsdom
// What a visitor picks in the menu, and what is left of it after the page loads again.

import fs from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const PAGE_HTML = fs.readFileSync("index.html", "utf8").match(/<body>([\s\S]*)<\/body>/)[1];

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
  document.body.innerHTML = PAGE_HTML;
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  history.replaceState(null, "", "/");
});

const pick = (selector) => document.querySelector(selector).click();
const isLit = (selector) =>
  document.querySelector(selector).getAttribute("aria-pressed") === "true";

// The hour is not in the address either: a summer day beside the clock of now would be left.
describe("a pick in the menu", () => {
  it("is not in the address, so the page shows now after a reload", async () => {
    await import("../src/ui/menu/menu.js");
    const address = window.location.href;
    pick('[data-season="summer"]');
    pick('[data-weather="storm"]');
    pick('[data-tour="slow"]');
    expect(isLit('[data-weather="storm"]')).toBe(true);
    expect(isLit('[data-tour="slow"]')).toBe(true);
    expect(window.location.href).toBe(address);
  });

  // The weather of now under a day in July is not a live picture.
  it("calls the real weather Now, like the hour, so the word is true in another season", async () => {
    await import("../src/ui/menu/menu.js");
    pick("#menu-button");
    pick('[data-season="summer"]');
    const lit = document.querySelector('#weather-row [aria-pressed="true"]');
    expect(lit.textContent.trim()).toBe("Now");
  });

  it("takes the place of a value in the address, and Back to now takes both away", async () => {
    history.replaceState(null, "", "/?season=winter&weather=fog&quality=pixel");
    const { getTestValue } = await import("../src/core/test-values.js");
    await import("../src/ui/menu/menu.js");
    pick('[data-season="summer"]');
    expect(getTestValue("season")).toBe("summer");
    expect(window.location.search).toBe("?weather=fog&quality=pixel");
    pick("#menu-now");
    expect(getTestValue("season")).toBe(null);
    expect(getTestValue("weather")).toBe(null);
    expect(window.location.search).toBe("?quality=pixel");
  });
});

describe("a pause", () => {
  it("goes on at the speed of before it, and after a searched city that is the real one", async () => {
    await import("../src/ui/menu/menu.js");
    const { getPageSpeed } = await import("../src/core/time.js");
    const { showNow } = await import("../src/world/now.js");
    const pressSpace = () => document.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
    pick('[data-speed="600"]');
    pressSpace();
    expect(getPageSpeed()).toBe(0);
    pressSpace();
    expect(getPageSpeed()).toBe(600);
    showNow();
    pressSpace();
    pressSpace();
    expect(getPageSpeed()).toBe(1);
  });
});

describe("a season that the next place does not have", () => {
  const YEAR = { winter: [0, 1, 11], spring: [2, 3, 4], summer: [5, 6, 7], autumn: [8, 9, 10] };
  const getSeasons = (latitude) =>
    Array.from({ length: 12 }, (_, month) =>
      latitude < 15 ? "summer" : Object.keys(YEAR).find((name) => YEAR[name].includes(month)),
    );

  const SINGAPORE = {
    name: "Singapore",
    country: "Singapore",
    latitude: 1.29,
    longitude: 103.85,
    timezone: "Asia/Singapore",
  };

  // It is winter time in Oslo now. The middle of its autumn has summer time, and the one of its winter not.
  for (const season of ["autumn", "winter"]) {
    it(`goes from a page of now, and the page is on now again (${season})`, async () => {
      // Late in a second: each jump of the date leaves out the part of a second.
      vi.useFakeTimers({ now: new Date("2026-12-23T11:00:00.950Z") });
      vi.doMock("../src/place/climate.js", async (importOriginal) => ({
        ...(await importOriginal()),
        getPlaceSeasons: getSeasons,
      }));
      await import("../src/ui/menu/menu.js");
      await import("../src/ui/not-now.js");
      const time = await import("../src/core/time.js");
      const { pickCity } = await import("../src/ui/city-search.js");
      time.setShownTimeZone("Europe/Oslo");
      pick(`[data-season="${season}"]`);
      vi.advanceTimersByTime(990);
      // A second jump to a season, like at a place whose winter has another middle month.
      pick(`[data-season="${season}"]`);
      vi.advanceTimersByTime(970);
      expect(document.getElementById("not-now").hidden).toBe(false);
      pickCity(SINGAPORE);
      vi.advanceTimersByTime(600);
      expect(time.isRealTime()).toBe(true);
      expect(time.getCurrentHour(time.getPageTime())).toBeCloseTo(19, 2);
      expect(document.getElementById("not-now").hidden).toBe(true);
      vi.doUnmock("../src/place/climate.js");
    });
  }

  it("goes together with its date: the page shows today, at the same hour", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-23T11:00:00Z") });
    vi.doMock("../src/place/climate.js", async (importOriginal) => ({
      ...(await importOriginal()),
      getPlaceSeasons: getSeasons,
    }));
    await import("../src/ui/menu/menu.js");
    const { setShownTimeZone } = await import("../src/core/time.js");
    const { pickCity } = await import("../src/ui/city-search.js");
    setShownTimeZone("Europe/Oslo");
    pick("#menu-button");
    pick('[data-season="winter"]');
    const getDate = () => document.getElementById("menu-date").textContent;
    vi.advanceTimersByTime(300);
    expect(getDate()).toBe("Thu 15 January");
    pickCity(SINGAPORE);
    vi.advanceTimersByTime(300);
    expect(getDate()).toBe("Wed 23 December");
    // 12:00 in Oslo is 19:00 in Singapore.
    expect(document.getElementById("menu-hour").getAttribute("aria-valuetext")).toMatch(
      /19:00|7:00 PM/,
    );
    vi.doUnmock("../src/place/climate.js");
  });
});
