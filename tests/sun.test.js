// Sunrise and sunset, and the season north and south of the equator.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setShownTimeZone } from "../src/core/time.js";
import {
  askForRealLocation,
  findMissingPlaceName,
  findRealPlaceName,
  getSkyLightPosition,
  getSunDate,
  getSunHeight,
  getSunTimes,
  getTimeOfDay,
  isSunUp,
  place,
} from "../src/background/sky/sun.js";
import { getSkyColors } from "../src/background/sky/sky.js";
import { HORIZON_Y } from "../src/background/drawing/canvas.js";
import { setTestValue } from "../src/core/test-values.js";
import { getSeason } from "../src/background/world/season.js";

const OSLO = { latitude: 59.91, longitude: 10.75 };
const TROMSO = { latitude: 69.65, longitude: 18.96 };
const LONGYEARBYEN = { latitude: 78.22, longitude: 15.64 };
// The sunrise equation is correct to within a few minutes, so the tests allow 10 minutes.
const TEN_MINUTES_IN_HOURS = 10 / 60;

afterEach(() => {
  setShownTimeZone(null);
  place.latitude = OSLO.latitude;
});

describe("getSunTimes", () => {
  // Anchorage at the equinox: sunrise moves about 3 minutes a day. 23:00 on 19 March there is already
  // 20 March on a computer in Europe, but the sun must follow the day of the searched city.
  it("follows the date of the searched city, not of the computer", () => {
    setShownTimeZone("America/Anchorage");
    const lateEvening = getSunTimes(new Date("2026-03-20T07:00:00Z"), 61.22, -149.9);
    const midday = getSunTimes(new Date("2026-03-19T20:00:00Z"), 61.22, -149.9);
    expect(Math.abs(lateEvening.sunrise - midday.sunrise)).toBeLessThan(0.01);
  });

  it("gives a short day in Oslo in midwinter", () => {
    setShownTimeZone("Europe/Oslo");
    const times = getSunTimes(new Date("2026-12-21T12:00:00Z"), OSLO.latitude, OSLO.longitude);
    // Sunrise about 09:18 and sunset about 15:12.
    expect(Math.abs(times.sunrise - 9.3)).toBeLessThan(TEN_MINUTES_IN_HOURS);
    expect(Math.abs(times.sunset - 15.2)).toBeLessThan(TEN_MINUTES_IN_HOURS);
  });

  it("gives a long day in Oslo in midsummer, in summer time", () => {
    setShownTimeZone("Europe/Oslo");
    const times = getSunTimes(new Date("2026-06-21T12:00:00Z"), OSLO.latitude, OSLO.longitude);
    // Sunrise about 03:54 and sunset about 22:44.
    expect(Math.abs(times.sunrise - 3.9)).toBeLessThan(TEN_MINUTES_IN_HOURS);
    expect(Math.abs(times.sunset - 22.73)).toBeLessThan(TEN_MINUTES_IN_HOURS);
    expect(times.polar).toBe(null);
  });
  // Apia is at 171.8 degrees west, but its clock is UTC+13, a day ahead of its longitude.
  it("puts midday at noon in Apia, where the time zone is far from the longitude", () => {
    setShownTimeZone("Pacific/Apia");
    const times = getSunTimes(new Date("2026-06-21T00:00:00Z"), -13.83, -171.76);
    // Midday about 12:30, sunrise about 07:00 and sunset about 18:00.
    expect(times.solarNoon).toBeGreaterThan(12);
    expect(times.solarNoon).toBeLessThan(13);
    expect(isSunUp(12, times)).toBe(true);
    expect(isSunUp(2, times)).toBe(false);
  });
});

describe("a polar night", () => {
  // Tromsø on 2 December: the sun does not rise, but it is only a little under the horizon at midday.
  function getTromsoWinterTimes() {
    setShownTimeZone("Europe/Oslo");
    return getSunTimes(new Date("2026-12-02T11:00:00Z"), TROMSO.latitude, TROMSO.longitude);
  }

  it("has no sunrise, so it is night all day with no sun", () => {
    const times = getTromsoWinterTimes();
    expect(times.polar).toBe("night");
    expect(isSunUp(12, times)).toBe(false);
    expect(getTimeOfDay(12, times)).toBe("night");
  });

  it("gets some twilight around midday, and a dark night at midnight", () => {
    const times = getTromsoWinterTimes();
    expect(getSunHeight(times.solarNoon, times)).toBeLessThan(0);
    expect(getSkyColors(times.solarNoon, times).starBrightness).toBeLessThan(0.5);
    expect(getSkyColors(0, times).starBrightness).toBe(1);
  });

  it("stays dark at midday where the sun is far under the horizon", () => {
    setShownTimeZone("Europe/Oslo");
    const times = getSunTimes(new Date("2026-12-02T11:00:00Z"), LONGYEARBYEN.latitude, LONGYEARBYEN.longitude);
    expect(times.polar).toBe("night");
    expect(getSkyColors(times.solarNoon, times).starBrightness).toBe(1);
  });
});

describe("a midnight sun", () => {
  // Tromsø on 21 June: the sun does not set.
  function getTromsoSummerTimes() {
    setShownTimeZone("Europe/Oslo");
    return getSunTimes(new Date("2026-06-21T10:00:00Z"), TROMSO.latitude, TROMSO.longitude);
  }

  it("has no sunset, so it is day all day", () => {
    const times = getTromsoSummerTimes();
    expect(times.polar).toBe("day");
    expect(isSunUp(0.5, times)).toBe(true);
    expect(getTimeOfDay(0.5, times)).toBe("day");
  });

  it("has a low sun at midnight and a high sun at midday, at its real height", () => {
    const times = getTromsoSummerTimes();
    // About 3 degrees over the horizon at midnight, and 44 at midday.
    expect(Math.abs(getSunHeight(times.solarNoon + 12, times) - 3.1)).toBeLessThan(0.5);
    expect(Math.abs(getSunHeight(times.solarNoon, times) - times.highestAngle)).toBeLessThan(0.01);
    expect(getSkyLightPosition(0.5, times).y).toBeGreaterThan(HORIZON_Y - 15);
    expect(getSkyLightPosition(times.solarNoon, times).y).toBeLessThan(HORIZON_Y - 50);
  });

  it("gets the warm light of dusk around midnight and a blue sky at midday", () => {
    const times = getTromsoSummerTimes();
    expect(getSkyColors(0.5, times).tintAmount).toBeGreaterThan(0);
    expect(getSkyColors(times.solarNoon, times).tintAmount).toBe(0);
  });
});

describe("a sunset after midnight", () => {
  // Tromsø on 18 May, 2 days before the midnight sun: the sun sets at about 00:18 and rises at about
  // 01:03, so it is only under the horizon for 45 minutes.
  function getTromsoMayTimes() {
    setShownTimeZone("Europe/Oslo");
    return getSunTimes(new Date("2026-05-18T10:00:00Z"), TROMSO.latitude, TROMSO.longitude);
  }

  it("keeps the sun up just after midnight, low in the west", () => {
    const times = getTromsoMayTimes();
    expect(isSunUp(0.05, times)).toBe(true);
    expect(getTimeOfDay(0.05, times)).toBe("dusk");
    const beforeMidnight = getSkyLightPosition(23.95, times);
    const afterMidnight = getSkyLightPosition(0.05, times);
    expect(Math.abs(afterMidnight.x - beforeMidnight.x)).toBeLessThan(5);
    expect(afterMidnight.x).toBeGreaterThan(beforeMidnight.x);
  });

  it("has twilight, not night, in the short time the sun is down", () => {
    const times = getTromsoMayTimes();
    expect(isSunUp(0.6, times)).toBe(false);
    expect(getTimeOfDay(0.6, times)).not.toBe("night");
  });

  it("has the same sky just before and just after midnight", () => {
    const times = getTromsoMayTimes();
    expect(getSkyColors(0.01, times)).toEqual(getSkyColors(23.99, times));
  });
});

describe("findMissingPlaceName", () => {
  const BERGEN = { name: "Bergen", country: "Norway", country_code: "NO", latitude: 60.39, longitude: 5.32, population: 285911 };

  // A fetch with the answers of BigDataCloud and the Open-Meteo city search for Bergen.
  function fetchForBergen() {
    return vi.fn(async (address) => {
      if (address.includes("bigdatacloud")) {
        return { ok: true, json: async () => ({ city: "Bergen", countryName: "Norway", countryCode: "NO" }) };
      }
      return { ok: true, json: async () => ({ results: [BERGEN] }) };
    });
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
    place.longitude = OSLO.longitude;
    place.isSearchedCity = false;
  });

  it("asks again for the name of the own place after a failed lookup, until it is known", async () => {
    place.latitude = BERGEN.latitude;
    place.longitude = BERGEN.longitude;
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
    await findRealPlaceName();
    expect(place.name).toBe("60.39° N, 5.32° E");

    const fakeFetch = fetchForBergen();
    vi.stubGlobal("fetch", fakeFetch);
    findMissingPlaceName();
    await vi.waitFor(() => expect(place.name).toBe("Bergen, Norway"));
    const callCount = fakeFetch.mock.calls.length;
    findMissingPlaceName();
    expect(fakeFetch).toHaveBeenCalledTimes(callCount);
  });

  it("does not ask while a searched city shows", async () => {
    place.latitude = BERGEN.latitude;
    place.longitude = BERGEN.longitude;
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
    await findRealPlaceName();

    const fakeFetch = fetchForBergen();
    vi.stubGlobal("fetch", fakeFetch);
    place.isSearchedCity = true;
    findMissingPlaceName();
    expect(fakeFetch).not.toHaveBeenCalled();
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

describe("askForRealLocation", () => {
  // The weather widget under the clock, as in index.html: a real location asks for its weather.
  beforeEach(() => {
    document.body.insertAdjacentHTML(
      "beforeend",
      '<div id="weather-widget" hidden><canvas id="weather-icon"></canvas><canvas id="weather-pixels"></canvas><span id="weather-text"></span></div>',
    );
  });

  afterEach(() => {
    document.getElementById("weather-widget").remove();
    delete navigator.geolocation;
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  // Nothing on the page needs more than about 100 m (OpenStreetMap gets 3 decimals), so the browser
  // keeps no more than that of where the visitor lives.
  it("saves the location rounded to about 100 m", () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
    localStorage.clear();
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: (onLocation) => onLocation({ coords: { latitude: 60.391234, longitude: 5.324567 } }),
      },
    });
    askForRealLocation();
    expect(JSON.parse(localStorage.getItem("digitalClockPlace"))).toEqual({ latitude: 60.391, longitude: 5.325 });
  });
});
