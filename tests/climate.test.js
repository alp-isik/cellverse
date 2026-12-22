// The seasons of each month come from the mean temperature of each month of the place.
// The temperatures are 10-year means (2010-2019) from the Open-Meteo climate API.

import { afterEach, describe, expect, it, vi } from "vitest";
import { getPlaceSeasons } from "../src/place/climate.js";
import {
  hasCoolSummerWith,
  isLeafyForestWith,
  getBeachTreesWith,
  hasCoconutPalmsWith,
  hasDrySummer,
  isHighLandWith,
  getMiddleMonthOf,
  isHotDesertWith,
  isMediterraneanWith,
  isMildWinterWith,
  isRainforestWith,
  isOliveLandWith,
  isRiceLandWith,
  isSavannaWith,
  isSteppeWith,
  isTundraWith,
  getUsualClouds,
  isWeatherPossibleWith,
  pickSeasonOfEachMonth,
} from "../src/place/climate-rules.js";

// The offline climate grid has no file for any place here, so the climate comes from the stubbed
// Open-Meteo answers (see climate-grid.test.js for the grid).
vi.mock("../src/place/climate-grid.js", async (importOriginal) => {
  const { NO_FILE } = await import("../src/place/block-files.js");
  return { ...(await importOriginal()), getGridClimateAt: () => NO_FILE };
});

const MONTH_TEMPERATURES = {
  singapore: [26.0, 26.5, 27.1, 27.4, 28.0, 27.8, 27.4, 27.3, 27.3, 27.1, 26.7, 26.4],
  oslo: [-5.5, -4.4, 0.5, 5.3, 11.5, 15.6, 17.5, 16.7, 13.6, 7.5, 0.2, -3.8],
  istanbul: [6.5, 6.7, 9.0, 11.7, 18.0, 22.0, 24.6, 25.2, 21.3, 16.9, 11.9, 7.5],
  tromso: [-8.5, -10.0, -4.4, 1.6, 4.9, 10.4, 13.3, 12.6, 9.0, 3.0, -6.4, -6.5],
  sydney: [22.5, 22.2, 21.1, 19.1, 15.3, 12.9, 12.1, 13.0, 15.0, 17.6, 19.2, 21.2],
  antarctica: [-25, -30, -40, -50, -55, -57, -58, -58, -55, -45, -32, -25],
};

// One letter for each month from January: S summer, a autumn, W winter, p spring.
function getSeasonLetters(monthTemperatures) {
  const letters = { summer: "S", autumn: "a", winter: "W", spring: "p" };
  return pickSeasonOfEachMonth(monthTemperatures)
    .map((season) => letters[season])
    .join("");
}

describe("pickSeasonOfEachMonth", () => {
  it("gives Oslo all 4 seasons", () => {
    expect(getSeasonLetters(MONTH_TEMPERATURES.oslo)).toBe("WWpppSSSaaaW");
  });

  it("gives Singapore summer all year", () => {
    expect(getSeasonLetters(MONTH_TEMPERATURES.singapore)).toBe("SSSSSSSSSSSS");
  });

  it("gives Istanbul no snowy winter", () => {
    expect(getSeasonLetters(MONTH_TEMPERATURES.istanbul)).toBe("appppSSSSaaa");
  });

  it("gives Tromsø a long winter", () => {
    expect(getSeasonLetters(MONTH_TEMPERATURES.tromso)).toBe("WWWppSSSaaWW");
  });

  it("follows the temperature south of the equator", () => {
    expect(getSeasonLetters(MONTH_TEMPERATURES.sydney)).toBe("SSSaaaappppS");
  });

  it("gives a place that never thaws winter all year", () => {
    expect(getSeasonLetters(MONTH_TEMPERATURES.antarctica)).toBe("WWWWWWWWWWWW");
  });
});

// ERA5 means of 2010-2019, and the mean snow days of each month (days with 0.2 cm of snow or more).
const ERA5_CLIMATES = {
  istanbul: {
    temperatures: [7.1, 7.8, 9.4, 12.8, 17.9, 22.6, 25.1, 25.5, 22.3, 17.1, 13.8, 9.2],
    snowDays: [5.3, 2.7, 0.8, 0, 0, 0, 0, 0, 0, 0, 0, 1.9],
  },
  vancouver: {
    temperatures: [5.2, 5.1, 7.4, 9.9, 13.9, 16.2, 19.1, 19.5, 16.1, 11.5, 7.2, 4.6],
    snowDays: [0.8, 1.9, 0.1, 0, 0, 0, 0, 0, 0, 0, 0.3, 0.4],
  },
};

describe("pickSeasonOfEachMonth with snow days", () => {
  function getSnowSeasonLetters(climate) {
    const letters = { summer: "S", autumn: "a", winter: "W", spring: "p" };
    return pickSeasonOfEachMonth(climate.temperatures, climate.snowDays)
      .map((season) => letters[season])
      .join("");
  }

  it("gives Istanbul a winter from December to February, where snow falls", () => {
    expect(getSnowSeasonLetters(ERA5_CLIMATES.istanbul)).toBe("WWpppSSSSaaW");
  });

  it("gives Vancouver December to February: the snowy February and the cold months before it", () => {
    expect(getSnowSeasonLetters(ERA5_CLIMATES.vancouver)).toBe("WWpppSSSaaaW");
  });

  it("gives a place with no snow no winter", () => {
    const sydney = { temperatures: MONTH_TEMPERATURES.sydney, snowDays: new Array(12).fill(0) };
    expect(getSnowSeasonLetters(sydney)).toBe("SSSaaaappppS");
  });

  it("keeps a month of spring and autumn between winter and summer, also where it snows long", () => {
    // Tromsø: snow from September to June, but summer is June to August.
    const tromso = {
      temperatures: MONTH_TEMPERATURES.tromso,
      snowDays: [15, 16, 21, 17, 7, 1.2, 0, 0, 1.1, 10, 16, 20],
    };
    expect(getSnowSeasonLetters(tromso)).toBe("WWWWpSSSaWWW");
  });
});

describe("isMildWinterWith", () => {
  it("gives Istanbul and Vancouver a mild winter, where the coldest month stays above 0 °C", () => {
    expect(isMildWinterWith(ERA5_CLIMATES.istanbul.temperatures)).toBe(true);
    expect(isMildWinterWith(ERA5_CLIMATES.vancouver.temperatures)).toBe(true);
  });

  it("gives Oslo and Tromsø a cold winter, with a frozen lake", () => {
    expect(isMildWinterWith(MONTH_TEMPERATURES.oslo)).toBe(false);
    expect(isMildWinterWith(MONTH_TEMPERATURES.tromso)).toBe(false);
  });
});

// The ERA5 rain of each month in mm, means of 2010-2019 (Open-Meteo, the same data the app asks for).
const ERA5_RAIN = {
  istanbul: [104, 69, 67, 42, 40, 35, 33, 18, 45, 88, 56, 106],
  vancouver: [283, 192, 291, 188, 98, 84, 44, 49, 168, 257, 337, 293],
};
// The ERA5 month means and rain of Tokyo, for the same years.
const TOKYO = {
  temperatures: [4.3, 5.4, 9.1, 14.0, 19.2, 22.1, 26.3, 27.5, 23.7, 18.2, 12.4, 7.0],
  rain: [47, 85, 108, 116, 115, 157, 134, 108, 191, 219, 102, 66],
};

describe("hasDrySummer", () => {
  it("finds the dry summer of Istanbul, and not the wet one of Tokyo", () => {
    expect(hasDrySummer(ERA5_CLIMATES.istanbul.temperatures, ERA5_RAIN.istanbul)).toBe(true);
    expect(hasDrySummer(TOKYO.temperatures, TOKYO.rain)).toBe(false);
  });

  it("is false while the rain is not known", () => {
    expect(hasDrySummer(ERA5_CLIMATES.istanbul.temperatures, null)).toBe(false);
  });
});

describe("hasCoconutPalmsWith", () => {
  it("grows coconuts in Singapore, and none in Sydney or Istanbul", () => {
    expect(hasCoconutPalmsWith(MONTH_TEMPERATURES.singapore)).toBe(true);
    expect(hasCoconutPalmsWith(MONTH_TEMPERATURES.sydney)).toBe(false);
    expect(hasCoconutPalmsWith(MONTH_TEMPERATURES.istanbul)).toBe(false);
  });
});

describe("getBeachTreesWith", () => {
  it("gives palms to Singapore and Sydney, where the coldest month is 8 °C or warmer", () => {
    expect(getBeachTreesWith(MONTH_TEMPERATURES.singapore)).toBe("palms");
    expect(getBeachTreesWith(MONTH_TEMPERATURES.sydney)).toBe("palms");
  });

  it("gives leafy trees to Istanbul and Vancouver, with a mild winter, while the rain is not known", () => {
    expect(getBeachTreesWith(ERA5_CLIMATES.istanbul.temperatures)).toBe("leafyTrees");
    expect(getBeachTreesWith(ERA5_CLIMATES.vancouver.temperatures)).toBe("leafyTrees");
  });

  it("gives a stone pine to Istanbul, with a hot, dry summer", () => {
    expect(getBeachTreesWith(ERA5_CLIMATES.istanbul.temperatures, ERA5_RAIN.istanbul)).toBe(
      "stonePines",
    );
  });

  it("gives leafy trees to Vancouver (a cool summer) and Tokyo (a wet summer)", () => {
    expect(getBeachTreesWith(ERA5_CLIMATES.vancouver.temperatures, ERA5_RAIN.vancouver)).toBe(
      "leafyTrees",
    );
    expect(getBeachTreesWith(TOKYO.temperatures, TOKYO.rain)).toBe("leafyTrees");
  });

  it("gives a birch to Oslo and Tromsø, with a cold winter", () => {
    expect(getBeachTreesWith(MONTH_TEMPERATURES.oslo)).toBe("birch");
    expect(getBeachTreesWith(MONTH_TEMPERATURES.tromso)).toBe("birch");
  });
});

describe("isRainforestWith", () => {
  const SINGAPORE_RAIN = [240, 160, 185, 180, 170, 135, 150, 150, 140, 165, 255, 290];
  // Niamey in Niger is hot all year, but dry for half of it.
  const NIAMEY = {
    temperatures: [24.5, 27.5, 31.5, 34, 33.5, 31, 28.5, 27.5, 28.5, 30.5, 28.5, 25.5],
    rain: [0, 0, 3, 8, 35, 75, 140, 190, 90, 15, 1, 0],
  };

  it("gives a rainforest to Singapore, where every month is warm and wet", () => {
    expect(isRainforestWith(MONTH_TEMPERATURES.singapore, SINGAPORE_RAIN)).toBe(true);
  });

  it("gives no rainforest to dry Niamey, to cool Oslo, or when the rain is not known", () => {
    expect(isRainforestWith(NIAMEY.temperatures, NIAMEY.rain)).toBe(false);
    expect(isRainforestWith(MONTH_TEMPERATURES.oslo, SINGAPORE_RAIN)).toBe(false);
    expect(isRainforestWith(MONTH_TEMPERATURES.singapore, null)).toBe(false);
  });
});

// The month means and month rain in mm of the offline climate grid (ERA5, see climate-grid.js).
const GRID_CLIMATES = {
  cairo: {
    temperatures: [14.5, 16.4, 19.3, 22.6, 26.8, 29.3, 30.1, 30.6, 28.7, 25.3, 20.7, 16.2],
    rain: [4, 4, 0, 0, 0, 0, 0, 0, 0, 0, 4, 4],
  },
  phoenix: {
    temperatures: [12.7, 14.7, 19.3, 23.6, 27.2, 34, 35.3, 34.7, 31.4, 24.7, 17.6, 12.4],
    rain: [36, 28, 16, 4, 4, 4, 28, 32, 28, 24, 24, 28],
  },
  rome: {
    temperatures: [8, 8.8, 11.7, 15.2, 18.3, 23.7, 26.5, 26.6, 22.2, 17.9, 13.3, 8.9],
    rain: [88, 104, 96, 72, 80, 36, 32, 20, 88, 112, 160, 76],
  },
  oslo: {
    temperatures: [-4.1, -2.4, 1.5, 6.4, 11.9, 15.6, 18.4, 16.2, 12.7, 7.2, 2.6, -1.5],
    rain: [76, 68, 52, 56, 96, 108, 108, 140, 112, 96, 96, 72],
  },
  singapore: {
    temperatures: [26.3, 26.4, 27, 27.5, 27.8, 28, 27.6, 27.4, 27.4, 27.1, 26.8, 26.5],
    rain: [160, 112, 136, 208, 252, 196, 176, 180, 152, 220, 328, 256],
  },
  seattle: {
    temperatures: [5.7, 6, 8.2, 10.3, 13.7, 16.2, 19, 19.4, 16.3, 11.8, 7.8, 5.4],
    rain: [164, 140, 172, 132, 76, 60, 24, 24, 84, 156, 184, 184],
  },
};

// Köppen gives Cairo and Phoenix BWh (hot desert), Rome Csa (hot, dry summer), Seattle Csb (dry,
// cool summer), Oslo Dfb and Singapore Af.
describe("isHotDesertWith", () => {
  it("gives the hot desert to Cairo and Phoenix", () => {
    expect(isHotDesertWith(GRID_CLIMATES.cairo.temperatures, GRID_CLIMATES.cairo.rain)).toBe(true);
    const phoenix = GRID_CLIMATES.phoenix;
    expect(isHotDesertWith(phoenix.temperatures, phoenix.rain)).toBe(true);
  });

  it("gives no desert to Rome, Oslo or Singapore, or when the rain is not known", () => {
    for (const name of ["rome", "oslo", "singapore"]) {
      const climate = GRID_CLIMATES[name];
      expect(isHotDesertWith(climate.temperatures, climate.rain)).toBe(false);
    }
    expect(isHotDesertWith(GRID_CLIMATES.cairo.temperatures, null)).toBe(false);
  });
});

describe("isMediterraneanWith", () => {
  it("gives Rome its hot, dry summer", () => {
    expect(isMediterraneanWith(GRID_CLIMATES.rome.temperatures, GRID_CLIMATES.rome.rain)).toBe(
      true,
    );
  });

  it("gives it not to cool Seattle, Oslo, Singapore, the desert of Cairo, or when the rain is not known", () => {
    for (const name of ["seattle", "oslo", "singapore", "cairo"]) {
      const climate = GRID_CLIMATES[name];
      expect(isMediterraneanWith(climate.temperatures, climate.rain)).toBe(false);
    }
    expect(isMediterraneanWith(GRID_CLIMATES.rome.temperatures, null)).toBe(false);
  });
});

describe("getMiddleMonthOf", () => {
  it("finds the middle of a winter that runs over the new year", () => {
    // Tromsø's winter runs from November to March, so its middle is January (0).
    const seasons = pickSeasonOfEachMonth(MONTH_TEMPERATURES.tromso);
    expect(getMiddleMonthOf(seasons, "winter")).toBe(0);
  });

  it("gives null for a season the place does not have, or one that lasts all year", () => {
    expect(getMiddleMonthOf(pickSeasonOfEachMonth(MONTH_TEMPERATURES.istanbul), "winter")).toBe(
      null,
    );
    expect(getMiddleMonthOf(pickSeasonOfEachMonth(MONTH_TEMPERATURES.singapore), "summer")).toBe(
      null,
    );
  });
});

describe("isWeatherPossibleWith", () => {
  it("gives snow to a place with a cool winter, also a mild one like Istanbul", () => {
    expect(isWeatherPossibleWith(MONTH_TEMPERATURES.oslo, "snow")).toBe(true);
    expect(isWeatherPossibleWith(MONTH_TEMPERATURES.istanbul, "snow")).toBe(true);
  });

  it("gives no snow to a place that is warm all year, or to Sydney", () => {
    expect(isWeatherPossibleWith(MONTH_TEMPERATURES.singapore, "snow")).toBe(false);
    expect(isWeatherPossibleWith(MONTH_TEMPERATURES.sydney, "snow")).toBe(false);
  });

  it("gives no rain or storm to a place that never thaws", () => {
    expect(isWeatherPossibleWith(MONTH_TEMPERATURES.antarctica, "rain")).toBe(false);
    expect(isWeatherPossibleWith(MONTH_TEMPERATURES.antarctica, "storm")).toBe(false);
    expect(isWeatherPossibleWith(MONTH_TEMPERATURES.antarctica, "snow")).toBe(true);
  });

  it("gives hail only where a month is warm enough for hail storms", () => {
    expect(isWeatherPossibleWith(MONTH_TEMPERATURES.oslo, "hail")).toBe(true);
    expect(isWeatherPossibleWith(MONTH_TEMPERATURES.sydney, "hail")).toBe(true);
    expect(isWeatherPossibleWith(MONTH_TEMPERATURES.tromso, "hail")).toBe(false);
    expect(isWeatherPossibleWith(MONTH_TEMPERATURES.antarctica, "hail")).toBe(false);
  });

  it("gives snow where snow days happen, from the snow days when they are known", () => {
    expect(
      isWeatherPossibleWith(
        ERA5_CLIMATES.vancouver.temperatures,
        "snow",
        ERA5_CLIMATES.vancouver.snowDays,
      ),
    ).toBe(true);
    expect(isWeatherPossibleWith(MONTH_TEMPERATURES.sydney, "snow", new Array(12).fill(0))).toBe(
      false,
    );
  });

  it("gives snow only in the months when it falls", () => {
    const { temperatures, snowDays } = ERA5_CLIMATES.vancouver;
    expect(isWeatherPossibleWith(temperatures, "snow", snowDays, 0)).toBe(true);
    expect(isWeatherPossibleWith(temperatures, "snow", snowDays, 6)).toBe(false);
    expect(isWeatherPossibleWith(MONTH_TEMPERATURES.oslo, "snow", null, 6)).toBe(false);
    expect(isWeatherPossibleWith(MONTH_TEMPERATURES.antarctica, "snow", null, 0)).toBe(true);
  });

  it("gives clear, cloudy, overcast and fog to every place", () => {
    for (const kind of ["clear", "cloudy", "overcast", "fog"]) {
      expect(isWeatherPossibleWith(MONTH_TEMPERATURES.singapore, kind)).toBe(true);
      expect(isWeatherPossibleWith(MONTH_TEMPERATURES.antarctica, kind)).toBe(true);
    }
  });
});

describe("getUsualClouds", () => {
  it("gives a nearly empty sky to a desert, and clouds to a wet or a cold month", () => {
    expect(getUsualClouds(30, 0)).toBeLessThan(0.1);
    expect(getUsualClouds(27, 200)).toBeGreaterThan(0.3);
    expect(getUsualClouds(1, 50)).toBeGreaterThan(getUsualClouds(19, 50));
  });

  it("never closes the sky", () => {
    expect(getUsualClouds(-20, 500)).toBeLessThan(0.6);
  });
});

describe("getPlaceSeasons when the climate API fails", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  // Asks for the place, and waits until the failed answer is handled.
  async function askOnce() {
    expect(getPlaceSeasons(12.34, 56.78)).toBe(null);
    await new Promise((resolve) => setImmediate(resolve));
  }

  it("waits 1 minute after the first failure, then 2 minutes after the second", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-09T12:00:00Z"));
    const fetchStub = vi.fn().mockResolvedValue({ ok: false, status: 429 });
    vi.stubGlobal("fetch", fetchStub);

    await askOnce();
    expect(fetchStub).toHaveBeenCalledTimes(1);
    vi.setSystemTime(new Date("2026-12-09T12:01:01Z"));
    await askOnce();
    expect(fetchStub).toHaveBeenCalledTimes(2);
    // 1 minute after the second failure is too early.
    vi.setSystemTime(new Date("2026-12-09T12:02:02Z"));
    await askOnce();
    expect(fetchStub).toHaveBeenCalledTimes(2);
    vi.setSystemTime(new Date("2026-12-09T12:03:02Z"));
    await askOnce();
    expect(fetchStub).toHaveBeenCalledTimes(3);
  });
});

describe("getPlaceSeasons on the next visit", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  // An answer of the climate API with only the mean temperature: one year of days at 10 °C.
  function answerWithOnlyTemperatures() {
    const time = [];
    for (
      let day = new Date("2019-01-01T00:00:00Z");
      day.getUTCFullYear() === 2019;
      day.setUTCDate(day.getUTCDate() + 1)
    ) {
      time.push(day.toISOString().slice(0, 10));
    }
    const daily = { time, temperature_2m_mean: time.map(() => 10) };
    return { ok: true, json: async () => ({ daily }) };
  }

  it("reads a saved climate without snow and rain data, and does not ask again", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(answerWithOnlyTemperatures()));
    expect(getPlaceSeasons(21.43, 65.87)).toBe(null);
    await new Promise((resolve) => setImmediate(resolve));
    expect(getPlaceSeasons(21.43, 65.87)).not.toBe(null);

    // The next visit: the page loads again, with only what the browser saved.
    vi.resetModules();
    const nextVisit = await import("../src/place/climate.js");
    const nextFetch = vi.fn().mockResolvedValue(answerWithOnlyTemperatures());
    vi.stubGlobal("fetch", nextFetch);
    expect(nextVisit.getPlaceSeasons(21.43, 65.87)).not.toBe(null);
    expect(nextFetch).not.toHaveBeenCalled();
  });
});

describe("the climate of a painted view", () => {
  const OSLO_RAIN = [55, 40, 48, 48, 60, 75, 85, 95, 85, 90, 80, 60];

  it("grows leafy forests in Oslo, not in a rainforest, on dry hills or in a desert", () => {
    expect(isLeafyForestWith(MONTH_TEMPERATURES.oslo, OSLO_RAIN)).toBe(true);
    expect(isLeafyForestWith(MONTH_TEMPERATURES.singapore, OSLO_RAIN)).toBe(false);
    for (const { temperatures, rain } of [GRID_CLIMATES.rome, GRID_CLIMATES.cairo]) {
      expect(isLeafyForestWith(temperatures, rain)).toBe(false);
    }
    expect(isLeafyForestWith(MONTH_TEMPERATURES.oslo, null)).toBe(false);
  });

  it("has no leafy forest in the taiga, where the winter is long and hard", () => {
    const yakutsk = [-38, -33, -20, -5, 7, 16, 19, 15, 6, -8, -28, -37];
    expect(isLeafyForestWith(yakutsk, OSLO_RAIN)).toBe(false);
  });

  it("finds a cool summer in Oslo, not in Rome, and not on a coast of ice", () => {
    expect(hasCoolSummerWith(MONTH_TEMPERATURES.oslo)).toBe(true);
    expect(hasCoolSummerWith(GRID_CLIMATES.rome.temperatures)).toBe(false);
    expect(hasCoolSummerWith(new Array(12).fill(-2))).toBe(false);
  });
});

// The place, the month means and the month rain in mm of the offline climate grid.
const WARM_PLACES = {
  nairobi: {
    at: { latitude: -1.29, longitude: 36.82 },
    temperatures: [20.6, 21.1, 21.4, 20.4, 19.4, 18.3, 17.7, 17.9, 19, 20.2, 19.5, 19.6],
    rain: [28, 40, 72, 148, 100, 60, 20, 32, 24, 60, 104, 68],
  },
  niamey: {
    at: { latitude: 13.51, longitude: 2.11 },
    temperatures: [24.1, 27.6, 31.4, 34.3, 34.8, 32.6, 30, 28.3, 29.7, 31.3, 28.8, 24.7],
    rain: [0, 0, 0, 4, 8, 28, 60, 148, 52, 12, 0, 0],
  },
  harare: {
    at: { latitude: -17.83, longitude: 31.05 },
    temperatures: [20.8, 20.7, 20.3, 18.4, 16.4, 14.3, 14.1, 16.8, 20.2, 22.3, 22.2, 21.4],
    rain: [240, 160, 100, 52, 8, 0, 0, 0, 0, 16, 92, 188],
  },
  khartoum: {
    at: { latitude: 15.55, longitude: 32.53 },
    temperatures: [23.5, 26.5, 29.5, 32.5, 35, 34.8, 33, 31.3, 33.1, 32.8, 28.4, 24.6],
    rain: [0, 0, 0, 0, 4, 4, 12, 28, 4, 8, 0, 0],
  },
  kampala: {
    at: { latitude: 0.32, longitude: 32.58 },
    temperatures: [23, 23.4, 23, 22.1, 22, 21.8, 21.5, 21.5, 21.7, 21.9, 21.8, 22.2],
    rain: [84, 100, 156, 228, 196, 120, 72, 112, 128, 152, 176, 132],
  },
  addisAbaba: {
    at: { latitude: 9.02, longitude: 38.75 },
    temperatures: [15.3, 16.8, 17.8, 17.8, 17.3, 16.2, 15.1, 14.9, 15.1, 15.5, 15.6, 14.7],
    rain: [8, 24, 60, 160, 240, 288, 396, 384, 280, 36, 12, 4],
  },
  brasilia: {
    at: { latitude: -15.78, longitude: -47.93 },
    temperatures: [22.3, 22.3, 22.2, 22.1, 21.1, 20.2, 20, 21.8, 23.9, 23.9, 22.1, 22.2],
    rain: [196, 180, 212, 104, 20, 4, 0, 4, 20, 116, 240, 236],
  },
  ubud: {
    at: { latitude: -8.51, longitude: 115.26 },
    temperatures: [26.4, 26.4, 26.6, 26.7, 26.3, 25.4, 24.5, 24.3, 24.8, 25.9, 26.4, 26.4],
    rain: [416, 356, 304, 232, 152, 100, 88, 48, 84, 96, 280, 428],
  },
  chiangMai: {
    at: { latitude: 18.79, longitude: 98.98 },
    temperatures: [22.6, 25.1, 28, 30.8, 30.8, 29.6, 28.6, 28, 28, 26.9, 25.3, 22.7],
    rain: [16, 4, 16, 20, 100, 128, 220, 268, 224, 144, 28, 12],
  },
  sapa: {
    at: { latitude: 22.34, longitude: 103.84 },
    temperatures: [10.2, 12.1, 15.2, 18.5, 20.7, 21.3, 21.1, 21, 20.2, 17.8, 15, 10.9],
    rain: [116, 64, 112, 168, 220, 320, 392, 412, 208, 120, 68, 100],
  },
};
const getPlacesOf = (rule) =>
  Object.entries(WARM_PLACES)
    .filter(([, { at, temperatures, rain }]) => rule(temperatures, rain, at))
    .map(([name]) => name);

describe("isSavannaWith", () => {
  it("finds the savanna in Africa, not in its desert, its rainforest, its highlands or in Brazil", () => {
    expect(getPlacesOf(isSavannaWith)).toEqual(["nairobi", "niamey", "harare"]);
  });

  it("gives none when the rain is not known", () => {
    const { at, temperatures } = WARM_PLACES.nairobi;
    expect(isSavannaWith(temperatures, null, at)).toBe(false);
  });
});

describe("isHighLandWith", () => {
  // From the climate grid and the heights of the land files.
  const PLACES = {
    laPaz: {
      at: { latitude: -16.5, longitude: -68.15, heightM: 4020 },
      temperatures: [9, 9, 9, 8, 8, 7, 6, 7, 8, 9, 10, 10],
      rain: [144, 132, 108, 52, 24, 16, 20, 24, 40, 68, 64, 132],
    },
    lhasa: {
      at: { latitude: 29.65, longitude: 91.1, heightM: 3700 },
      temperatures: [-4, 0, 3, 7, 12, 17, 17, 16, 14, 8, 1, -1],
      rain: [12, 12, 32, 60, 80, 120, 200, 172, 144, 68, 20, 16],
    },
    // Low, but a cold desert at the foot of the Pamirs.
    kashgar: {
      at: { latitude: 39.47, longitude: 75.99, heightM: 1300 },
      temperatures: [-5, 0, 9, 18, 22, 26, 28, 25, 21, 14, 5, -3],
      rain: [8, 16, 12, 8, 24, 16, 20, 36, 28, 8, 8, 8],
    },
    // The grass land north of the mountains is the steppe.
    urumqi: {
      at: { latitude: 43.8, longitude: 87.6, heightM: 1000 },
      temperatures: [-12, -9, 2, 11, 16, 22, 24, 22, 17, 8, -1, -9],
      rain: [8, 16, 28, 56, 48, 36, 24, 40, 32, 36, 32, 16],
    },
    // High, but green and with trees.
    addisAbaba: {
      at: { latitude: 9.03, longitude: 38.7, heightM: 2400 },
      temperatures: [15, 17, 18, 18, 17, 16, 15, 15, 15, 16, 16, 15],
      rain: [8, 24, 60, 160, 240, 288, 396, 384, 280, 36, 12, 4],
    },
    // In the Andes, but in a warm valley.
    salta: {
      at: { latitude: -24.79, longitude: -65.41, heightM: 1220 },
      temperatures: [22, 22, 20, 18, 15, 13, 12, 14, 17, 19, 20, 22],
      rain: [292, 324, 300, 228, 140, 64, 48, 48, 72, 172, 208, 276],
    },
  };

  it("finds the high dry land in La Paz, Lhasa and Kashgar only", () => {
    const found = Object.entries(PLACES)
      .filter(([, { at, temperatures, rain }]) => isHighLandWith(temperatures, rain, at))
      .map(([name]) => name);
    expect(found).toEqual(["laPaz", "lhasa", "kashgar"]);
  });

  it("needs only the height where the rain is not known", () => {
    const { laPaz, kashgar } = PLACES;
    expect(isHighLandWith(laPaz.temperatures, null, laPaz.at)).toBe(true);
    expect(isHighLandWith(kashgar.temperatures, null, kashgar.at)).toBe(false);
  });
});

describe("isTundraWith", () => {
  // From the climate grid too.
  const PLACES = {
    nuuk: [64.18, [-11, -11, -9, -3, 2, 7, 9, 9, 5, 0, -6, -9]],
    longyearbyen: [78.22, [-9, -10, -12, -8, -2, 3, 7, 6, 3, -3, -7, -9]],
    // A bit too warm in July for the tundra of the climate books, but no tree grows in Norilsk either.
    norilsk: [69.35, [-27, -25, -17, -10, -2, 11, 15, 11, 5, -7, -21, -22]],
    mcmurdo: [-77.85, [-4, -9, -17, -22, -21, -24, -26, -24, -24, -17, -10, -4]],
    tromso: [69.65, [-6, -5, -2, 2, 7, 10, 13, 12, 10, 4, 0, -3]],
    reykjavik: [64.14, [1, 1, 2, 4, 7, 11, 12, 12, 9, 6, 3, 0]],
    yakutsk: [62.03, [-37, -33, -18, -2, 9, 17, 20, 16, 6, -6, -26, -36]],
    // As cold as the tundra, but it is a high mountain near the equator.
    laRinconada: [-14.63, [3, 3, 3, 3, 2, 1, 1, 1, 2, 3, 4, 3]],
  };

  it("finds the tundra near both poles, not in Tromsø, Reykjavik, Yakutsk or the Andes", () => {
    const found = Object.entries(PLACES)
      .filter(([, [latitude, temperatures]]) =>
        isTundraWith(temperatures, null, { latitude, longitude: 0 }),
      )
      .map(([name]) => name);
    expect(found).toEqual(["nuuk", "longyearbyen", "norilsk", "mcmurdo"]);
  });
});

describe("isSteppeWith", () => {
  // From the climate grid too.
  const PLACES = {
    ankara: {
      at: { latitude: 39.92, longitude: 32.85 },
      temperatures: [1.9, 4.6, 7.5, 12.3, 17, 21.2, 25, 25.1, 20.7, 13.7, 7.6, 3.1],
      rain: [76, 48, 60, 36, 60, 44, 4, 12, 12, 36, 32, 60],
    },
    astana: {
      at: { latitude: 51.18, longitude: 71.45 },
      temperatures: [-16.7, -15.3, -5.8, 6.8, 13.5, 19.4, 19.9, 19, 12.2, 3.9, -6.3, -12.5],
      rain: [20, 16, 32, 28, 32, 44, 64, 32, 24, 36, 36, 32],
    },
    ulaanbaatar: {
      at: { latitude: 47.91, longitude: 106.88 },
      temperatures: [-22.4, -18.4, -7.1, 2.7, 9.7, 16.2, 18.5, 15.9, 9.3, 0.4, -11.8, -19.7],
      rain: [4, 4, 12, 16, 36, 52, 68, 64, 36, 16, 12, 4],
    },
    // As much rain for its warmth as Astana in the grid, but in the green middle of Europe.
    berlin: {
      at: { latitude: 52.52, longitude: 13.4 },
      temperatures: [0.4, 1.2, 4.9, 10.1, 14.3, 18.2, 20.1, 19.5, 15.1, 10.2, 5.6, 2.9],
      rain: [60, 32, 44, 36, 60, 68, 96, 60, 52, 52, 52, 56],
    },
    // The monsoon brings 184 mm in July.
    beijing: {
      at: { latitude: 39.9, longitude: 116.4 },
      temperatures: [-4.2, -0.8, 6.8, 15.2, 22.7, 26.5, 27.8, 26.2, 20.9, 13.2, 4, -2.4],
      rain: [4, 4, 8, 20, 28, 64, 184, 108, 60, 32, 20, 4],
    },
    madrid: {
      at: { latitude: 40.42, longitude: -3.7 },
      temperatures: [5.9, 6.9, 10.1, 13.5, 17.7, 23.1, 26.8, 26.2, 21.6, 15.9, 9.8, 6.5],
      rain: [40, 36, 52, 56, 32, 16, 8, 8, 24, 56, 60, 40],
    },
  };

  it("finds the steppe in Ankara, Astana and Ulaanbaatar, not in Berlin, Beijing or Madrid", () => {
    const found = Object.entries(PLACES)
      .filter(([, { at, temperatures, rain }]) => isSteppeWith(temperatures, rain, at))
      .map(([name]) => name);
    expect(found).toEqual(["ankara", "astana", "ulaanbaatar"]);
  });

  it("gives none when the rain is not known", () => {
    const { at, temperatures } = PLACES.ankara;
    expect(isSteppeWith(temperatures, null, at)).toBe(false);
  });
});

describe("isOliveLandWith", () => {
  // From the climate grid too.
  const PLACES = {
    izmir: {
      at: { latitude: 38.42, longitude: 27.14 },
      temperatures: [8.7, 10.8, 13, 16.8, 21.5, 26.1, 29.4, 29.6, 25.1, 19.1, 14.7, 9.8],
      rain: [156, 112, 84, 68, 52, 36, 4, 4, 24, 76, 84, 104],
    },
    // Its driest summer month has 40 mm, just too much for Köppen's dry summer.
    siena: {
      at: { latitude: 43.32, longitude: 11.33 },
      temperatures: [5.5, 6.5, 9.7, 13.3, 16.3, 21.4, 24.2, 24.1, 19.8, 15.2, 10.6, 6.4],
      rain: [76, 100, 84, 72, 96, 52, 48, 40, 92, 112, 156, 60],
    },
    perth: {
      at: { latitude: -31.95, longitude: 115.86 },
      temperatures: [25.2, 25.4, 23.6, 20.2, 16.8, 14.2, 13.4, 13.9, 15.1, 17.9, 21, 23.6],
      rain: [32, 20, 20, 32, 64, 80, 100, 96, 56, 32, 16, 20],
    },
    bilbao: {
      at: { latitude: 43.26, longitude: -2.93 },
      temperatures: [9.5, 9.3, 11.3, 13.1, 15, 18, 20.3, 20.6, 19.1, 16.6, 12.8, 10.7],
      rain: [160, 152, 112, 96, 80, 84, 60, 52, 60, 80, 160, 100],
    },
    milan: {
      at: { latitude: 45.46, longitude: 9.19 },
      temperatures: [3.8, 5.4, 10, 14.6, 17.9, 22.9, 25.3, 24.6, 19.8, 14.5, 9.3, 4.4],
      rain: [64, 96, 92, 104, 140, 116, 92, 116, 112, 132, 184, 64],
    },
  };

  it("finds the olive trees around the Mediterranean Sea and in Perth, not in Bilbao or Milan", () => {
    const found = Object.entries(PLACES)
      .filter(([, { at, temperatures, rain }]) => isOliveLandWith(temperatures, rain, at))
      .map(([name]) => name);
    expect(found).toEqual(["izmir", "siena", "perth"]);
  });

  it("gives none when the rain is not known", () => {
    const { at, temperatures } = PLACES.izmir;
    expect(isOliveLandWith(temperatures, null, at)).toBe(false);
  });
});

describe("isRiceLandWith", () => {
  it("finds the warm, wet lands of Asia, and not the cool mountains of Sapa", () => {
    expect(getPlacesOf(isRiceLandWith)).toEqual(["ubud", "chiangMai"]);
  });
});
