// The season the page shows, the date the sun follows for a test season, and the scenes of the world
// for the shown place: one scene for each season it has, and more summer scenes for a place with summer
// all year.

import { afterEach, describe, expect, it, vi } from "vitest";
import { setTestValue } from "../src/core/test-values.js";
import { place } from "../src/place/place.js";
import { getPlaceSceneRing, getSeason, getSunDate } from "../src/background/world/season.js";
import { SCENES, getScenesOfSeason } from "../src/background/world/scenes.js";

const OSLO = { latitude: 59.91, longitude: 10.75 };

const START_CITY = place.city;

afterEach(() => {
  setTestValue("climate", null);
  setTestValue("land", null);
  place.city = START_CITY;
  place.latitude = OSLO.latitude;
  place.longitude = OSLO.longitude;
  vi.unstubAllGlobals();
});

describe("getPlaceSceneRing", () => {
  it("gives a place with no snowy winter its 3 seasons", () => {
    setTestValue("climate", "mild");
    expect(getPlaceSceneRing("summer")).toEqual(["summer", "autumn", "spring"]);
  });

  it("gives a place with summer all year the beach, the bay, the harbour and the rainforest, all summer", () => {
    setTestValue("climate", "tropical");
    const ring = getPlaceSceneRing("summer");
    expect(ring).toEqual(["summer", "bay", "harbour", "rainforest"]);
    expect(ring.map((sceneName) => SCENES[sceneName].season)).toEqual(["summer", "summer", "summer", "summer"]);
  });
});

describe("the mild winter", () => {
  it("gives a place with a short, mild winter the park in place of the frozen lake", () => {
    setTestValue("climate", "wet");
    expect(getPlaceSceneRing("winter")).toEqual(["summer", "autumn", "mildWinter", "spring"]);
    expect(SCENES.mildWinter.season).toBe("winter");
    expect(getScenesOfSeason("winter")).toEqual(["mildWinter"]);
  });

  it("gives a test winter in the tropics the mild winter too", () => {
    setTestValue("climate", "tropical");
    expect(getPlaceSceneRing("winter")).toEqual(["summer", "mildWinter"]);
  });

  it("keeps the frozen lake while the climate is not known, away from the equator", () => {
    vi.stubGlobal("fetch", () => Promise.reject(new Error("no network")));
    place.latitude = 51.51;
    place.longitude = -0.13;
    expect(getPlaceSceneRing("winter")).toEqual(["summer", "autumn", "winter", "spring"]);
  });
});

describe("the summer scenes by place", () => {
  it("leaves out the harbour in a small place", () => {
    setTestValue("climate", "tropical");
    place.city = { name: "Paraty", country_code: "BR", population: 30000 };
    expect(getPlaceSceneRing("summer")).toEqual(["summer", "bay", "rainforest"]);
  });
});

describe("getScenesOfSeason", () => {
  it("gives the 4 summer scenes in the tropics, and one scene elsewhere", () => {
    setTestValue("climate", "tropical");
    expect(getScenesOfSeason("summer")).toEqual(["summer", "bay", "harbour", "rainforest"]);
    setTestValue("climate", "mild");
    expect(getScenesOfSeason("summer")).toEqual(["summer"]);
  });
});

describe("the guess while the climate is not known", () => {
  it("gives a place near the equator summer all year, and the calendar further away", () => {
    // The climate request fails, so the climate stays unknown.
    vi.stubGlobal("fetch", () => Promise.reject(new Error("no network")));
    // Singapore, with a place no other test uses.
    place.latitude = 1.35;
    place.longitude = 103.82;
    expect(getSeason(new Date("2026-01-15T12:00:00Z"))).toBe("summer");
    // The rain is not known yet, so the rainforest waits. The start city, Oslo, is big: the harbour shows.
    expect(getPlaceSceneRing("summer")).toEqual(["summer", "bay", "harbour"]);
    // Oslo in January, also with a new place.
    place.latitude = 59.95;
    place.longitude = 10.71;
    expect(getSeason(new Date("2026-01-15T12:00:00Z"))).toBe("winter");
  });
});

describe("the summer scenes by the land", () => {
  it("gives a place away from the sea the summer lake in place of the beach", () => {
    setTestValue("climate", "mild");
    setTestValue("land", "hills");
    expect(getPlaceSceneRing("summer")).toEqual(["summerLake", "autumn", "spring"]);
    expect(SCENES.summerLake.season).toBe("summer");
  });

  it("keeps the beach by the sea", () => {
    setTestValue("climate", "mild");
    setTestValue("land", "steep");
    expect(getPlaceSceneRing("summer")).toEqual(["summer", "autumn", "spring"]);
  });

  it("keeps the beach while the land is not known", () => {
    vi.stubGlobal("fetch", () => Promise.reject(new Error("no network")));
    setTestValue("climate", "mild");
    expect(getPlaceSceneRing("summer")).toEqual(["summer", "autumn", "spring"]);
  });
});

describe("getSeason", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("follows the calendar while the climate is not known: summer in July in the north, winter in the south", () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
    const july = new Date(2026, 6, 15, 12);
    place.latitude = OSLO.latitude;
    expect(getSeason(july)).toBe("summer");
    place.latitude = -33.87;
    expect(getSeason(july)).toBe("winter");
  });

  it("follows the climate of the place once it is known: a place warm all year is summer in January", async () => {
    // A year of days at 27 degrees C: summer all year.
    const days = [];
    for (let month = 1; month <= 12; month++) {
      days.push("2015-" + String(month).padStart(2, "0") + "-15");
    }
    const answer = { daily: { time: days, temperature_2m_mean: days.map(() => 27) } };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => answer }));
    // 25 degrees north, outside the guess near the equator (see season.js), so the calendar gives
    // winter until the answer comes.
    place.latitude = 25.3;
    place.longitude = 55.3;
    const january = new Date(2026, 0, 15, 12);

    expect(getSeason(january)).toBe("winter");
    await vi.waitFor(() => expect(getSeason(january)).toBe("summer"));
  });
});

describe("getSunDate", () => {
  afterEach(() => {
    setTestValue("season", null);
    vi.unstubAllGlobals();
  });

  it("gives a test summer a summer day south of the equator too", () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
    setTestValue("season", "summer");
    const now = new Date(2026, 10, 21, 12);
    place.latitude = 59.91;
    place.longitude = 10.75;
    expect(getSunDate(now).getMonth()).toBe(6);
    // Sydney, with a place no other test uses, so its climate is not known.
    place.latitude = -33.87;
    place.longitude = 151.21;
    expect(getSunDate(now).getMonth()).toBe(0);
  });
});
