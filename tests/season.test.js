// The season the page shows, and the scenes of the world for the shown place: one scene for each season
// it has, and more summer scenes for a place with summer all year.

import { afterEach, describe, expect, it, vi } from "vitest";
import { setTestValue } from "../src/core/test-values.js";
import { place } from "../src/place/place.js";
import { DESERT_SCENE_OF_SEASON, getPlaceSceneRing, getSeason } from "../src/world/season.js";
import { SCENES, getScenesOfSeason } from "../src/world/scenes/scene-table.js";

// The offline climate grid has no file for any place here, so the climate comes from the stubbed
// Open-Meteo answers (see climate-grid.test.js for the grid).
vi.mock("../src/place/climate-grid.js", async (importOriginal) => {
  const { NO_FILE } = await import("../src/place/block-files.js");
  return { ...(await importOriginal()), getGridClimateAt: () => NO_FILE };
});

const OSLO = { latitude: 59.91, longitude: 10.75 };

const START_CITY = place.city;

afterEach(() => {
  setTestValue("climate", null);
  setTestValue("land", null);
  setTestValue("painted", null);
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

  it("gives a place with summer all year the beach, the harbour and the rainforest, all summer", () => {
    setTestValue("climate", "tropical");
    const ring = getPlaceSceneRing("summer");
    expect(ring).toEqual(["summer", "harbour", "rainforest"]);
    expect(ring.map((sceneName) => SCENES[sceneName].season)).toEqual([
      "summer",
      "summer",
      "summer",
    ]);
  });
});

describe("the mild winter", () => {
  it("gives a place with a short, mild winter the park in place of the frozen lake", () => {
    setTestValue("climate", "wet");
    expect(getPlaceSceneRing("winter")).toEqual([
      "summer",
      "dryHills",
      "autumn",
      "mildWinter",
      "spring",
    ]);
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
    expect(getPlaceSceneRing("summer")).toEqual(["summer", "rainforest"]);
  });
});

describe("getScenesOfSeason", () => {
  it("gives the 3 summer scenes in the tropics, and one scene elsewhere", () => {
    setTestValue("climate", "tropical");
    expect(getScenesOfSeason("summer")).toEqual(["summer", "harbour", "rainforest"]);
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
    expect(getPlaceSceneRing("summer")).toEqual(["summer", "harbour"]);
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

// Answers the climate request with one day in each month of one year: monthTemperatures in °C and
// monthRain in mm (see getPlaceClimate in climate.js).
function stubClimateAnswer(monthTemperatures, monthRain) {
  const days = monthTemperatures.map(
    (_, month) => "2015-" + String(month + 1).padStart(2, "0") + "-15",
  );
  const answer = {
    daily: {
      time: days,
      temperature_2m_mean: monthTemperatures,
      snowfall_sum: days.map(() => 0),
      precipitation_sum: monthRain,
    },
  };
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => answer }));
}

// The month means and rain of the offline climate grid (ERA5), for places no other test uses.
const CAIRO = {
  latitude: 30.05,
  longitude: 31.25,
  temperatures: [14.5, 16.4, 19.3, 22.6, 26.8, 29.3, 30.1, 30.6, 28.7, 25.3, 20.7, 16.2],
  rain: [4, 4, 0, 0, 0, 0, 0, 0, 0, 0, 4, 4],
};
const ROME = {
  latitude: 41.9,
  longitude: 12.5,
  temperatures: [8, 8.8, 11.7, 15.2, 18.3, 23.7, 26.5, 26.6, 22.2, 17.9, 13.3, 8.9],
  rain: [88, 104, 96, 72, 80, 36, 32, 20, 88, 112, 160, 76],
};
const OSLO_CLIMATE = {
  latitude: 59.92,
  longitude: 10.74,
  temperatures: [-4.1, -2.4, 1.5, 6.4, 11.9, 15.6, 18.4, 16.2, 12.7, 7.2, 2.6, -1.5],
  rain: [76, 68, 52, 56, 96, 108, 108, 140, 112, 96, 96, 72],
};
const SINGAPORE = {
  latitude: 1.29,
  longitude: 103.85,
  temperatures: [26.3, 26.4, 27, 27.5, 27.8, 28, 27.6, 27.4, 27.4, 27.1, 26.8, 26.5],
  rain: [160, 112, 136, 208, 252, 196, 176, 180, 152, 220, 328, 256],
};

// Moves the page to a place with this climate, and waits until the climate is known.
async function goToClimate(climate) {
  stubClimateAnswer(climate.temperatures, climate.rain);
  place.latitude = climate.latitude;
  place.longitude = climate.longitude;
  getPlaceSceneRing("summer");
  await vi.waitFor(() => expect(getSeason(new Date(2026, 6, 15, 12))).toBe("summer"));
}

describe("the dry scenes by the climate", () => {
  it("gives Cairo the desert in every season, and no lake, park or rainforest", async () => {
    await goToClimate(CAIRO);
    const ring = getPlaceSceneRing("summer");
    expect(ring).toContain("desert");
    for (const sceneName of ring) {
      expect(Object.values(DESERT_SCENE_OF_SEASON)).toContain(sceneName);
    }
  });

  // Rome has no winter in the grid (its coldest month is 8 °C), so its world has 3 seasons.
  it("gives Rome the dry hills in place of the summer lake, and keeps its other seasons", async () => {
    setTestValue("land", "hills");
    await goToClimate(ROME);
    expect(getPlaceSceneRing("summer")).toEqual(["dryHills", "autumn", "spring"]);
    expect(getScenesOfSeason("summer")).toEqual(["dryHills"]);
  });

  it("keeps the beach by the sea, with the dry hills after it", async () => {
    setTestValue("land", "steep");
    await goToClimate(ROME);
    expect(getPlaceSceneRing("summer")).toEqual(["summer", "dryHills", "autumn", "spring"]);
  });

  it("gives Oslo neither the desert nor the dry hills", async () => {
    await goToClimate(OSLO_CLIMATE);
    expect(getPlaceSceneRing("summer")).toEqual(["summer", "autumn", "winter", "spring"]);
  });

  it("keeps the rainforest of Singapore", async () => {
    await goToClimate(SINGAPORE);
    expect(getPlaceSceneRing("summer")).toEqual(["summer", "harbour", "rainforest"]);
  });
});

describe("the savanna", () => {
  const goToMali = (land) => {
    setTestValue("climate", "wetdry");
    setTestValue("land", land);
    Object.assign(place, { latitude: 12.65, longitude: -8 });
    place.city = { name: "Bamako", country_code: "ML", population: 2000000 };
  };

  it("has no harbour and no desert away from the sea", () => {
    goToMali("flat");
    expect(getPlaceSceneRing("summer")).toEqual(["summerLake"]);
  });

  it("keeps the beach and the harbour by the sea", () => {
    goToMali("steep");
    expect(getPlaceSceneRing("summer")).toEqual(["summer", "harbour"]);
  });
});

describe("the harbour and the bay", () => {
  // Bangkok and Rio: summer all year, with no rainforest and no savanna.
  const goTo = (land) => {
    setTestValue("climate", "wetdry");
    setTestValue("land", land);
    Object.assign(place, { latitude: 13.75, longitude: 100.5 });
    place.city = { name: "Big", country_code: "TH", population: 5000000 };
  };

  it("shows a harbour only by the sea", () => {
    goTo("river");
    expect(getPlaceSceneRing("summer")).toEqual(["summerLake"]);
    goTo("steep");
    expect(getPlaceSceneRing("summer")).toEqual(["summer", "harbour"]);
  });

  it("shows the bay, which is not painted, only when all scenes are drawn", () => {
    goTo("steep");
    setTestValue("painted", "off");
    expect(getPlaceSceneRing("summer")).toEqual(["summer", "bay", "harbour"]);
  });
});

describe("the rainforest", () => {
  const goToManaus = (land, population) => {
    setTestValue("climate", "tropical");
    setTestValue("land", land);
    Object.assign(place, { latitude: -3.1, longitude: -60.02 });
    place.city = { name: "Manaus", country_code: "BR", population };
  };

  it("is the only scene of a place far from the sea, also of a big city", () => {
    goToManaus("flat", 2200000);
    expect(getPlaceSceneRing("summer")).toEqual(["rainforest"]);
    goToManaus("river", 59000);
    expect(getPlaceSceneRing("summer")).toEqual(["rainforest"]);
  });

  it("keeps the drawn bay by the sea only when all scenes are drawn", () => {
    goToManaus("steep", 30000);
    expect(getPlaceSceneRing("summer")).toEqual(["summer", "rainforest"]);
    setTestValue("painted", "off");
    expect(getPlaceSceneRing("summer")).toEqual(["summer", "bay", "rainforest"]);
  });
});

describe("the rice lands", () => {
  it("has no harbour in the hills, also in a big city", () => {
    setTestValue("climate", "tropical");
    setTestValue("land", "hills");
    Object.assign(place, { latitude: -8.51, longitude: 115.26 });
    place.city = { name: "Ubud", country_code: "ID", population: 74000 };
    expect(getPlaceSceneRing("summer")).toEqual(["summerLake", "rainforest"]);
    place.city = { name: "Bandung", country_code: "ID", population: 1700000 };
    expect(getPlaceSceneRing("summer")).toEqual(["summerLake", "rainforest"]);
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
