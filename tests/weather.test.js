// @vitest-environment jsdom
// The real weather: it asks again after a minute when the request fails, it shows only the weather of
// the place that shows now, and the test temperature in the address.

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getShownTemperature,
  getShownWeatherKind,
  getTomorrowKind,
  getWeatherLook,
  isWeatherKnown,
  refreshWeather,
  startWeather,
  weather,
} from "../src/world/weather/weather.js";
import { place } from "../src/place/place.js";
import { setTestValue } from "../src/core/test-values.js";
import { getShownUtcOffsetMinutes, setShownTimeZone } from "../src/core/time.js";

// The weather line of a screen reader, as in index.html, so the weather can show.
document.body.insertAdjacentHTML(
  "beforeend",
  '<span id="weather-line"><svg class="weather-icon"><path></path></svg></span><span id="weather-text"></span>',
);

const OSLO = { latitude: 59.91, longitude: 10.75 };
const TOKYO = { latitude: 35.69, longitude: 139.69 };
const SYDNEY = { latitude: -33.87, longitude: 151.21 };
const BERLIN = { latitude: 52.52, longitude: 13.41 };

function moveTo(city) {
  place.latitude = city.latitude;
  place.longitude = city.longitude;
}

// An answer of Open-Meteo, like the real one.
function weatherAnswer(temperature, weatherCode) {
  return {
    ok: true,
    json: async () => ({
      current: { temperature_2m: temperature, weather_code: weatherCode, wind_speed_10m: 10 },
    }),
  };
}

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  setTestValue("temperature", null);
  moveTo(OSLO);
});

describe("the weather of the next day", () => {
  // The answer of the service, with the codes of today and tomorrow. The codes: 3 is overcast, 61 is rain.
  async function getTomorrow(daily) {
    const answer = await weatherAnswer(8, 3).json();
    vi.stubGlobal("fetch", async () => ({ ok: true, json: async () => ({ ...answer, daily }) }));
    await refreshWeather();
    return getTomorrowKind();
  }

  it("comes with the weather of now", async () => {
    expect(await getTomorrow({ weather_code: [3, 61] })).toBe("rain");
    expect(getShownWeatherKind()).toBe("overcast");
  });

  it("is not known when the answer has none", async () => {
    expect(await getTomorrow(undefined)).toBe(null);
  });
});

describe("refreshWeather", () => {
  it("asks again after a minute when the request fails", async () => {
    vi.useFakeTimers();
    const failingFetch = vi.fn().mockRejectedValue(new Error("No network"));
    vi.stubGlobal("fetch", failingFetch);

    await refreshWeather();
    expect(failingFetch).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(59000);
    expect(failingFetch).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1000);
    expect(failingFetch).toHaveBeenCalledTimes(2);
    // The second failure in a row waits twice as long, so a limited API is not asked every minute.
    await vi.advanceTimersByTimeAsync(119000);
    expect(failingFetch).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1000);
    expect(failingFetch).toHaveBeenCalledTimes(3);
  });

  it("leaves out a late answer for a place the page has left", async () => {
    // The answer for Tokyo comes only when the test lets it.
    let answerTokyo = null;
    const fakeFetch = vi.fn((address) => {
      if (address.includes("latitude=35.69")) {
        return new Promise((resolve) => {
          answerTokyo = () => resolve(weatherAnswer(11.5, 2));
        });
      }
      return Promise.resolve(weatherAnswer(24.6, 0));
    });
    vi.stubGlobal("fetch", fakeFetch);

    moveTo(TOKYO);
    const tokyoRequest = refreshWeather();
    moveTo(SYDNEY);
    await refreshWeather();
    answerTokyo();
    await tokyoRequest;

    expect(weather.temperature).toBe(24.6);
    expect(weather.kind).toBe("clear");
  });

  it("takes away the weather of the old place at once on a new place, also when the new answer fails", async () => {
    vi.useFakeTimers();
    moveTo(OSLO);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(weatherAnswer(-3.4, 71)));
    await refreshWeather();
    expect(weather.kind).toBe("snow");

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
    moveTo(TOKYO);
    await refreshWeather();
    expect(weather.kind).toBe("clear");
    expect(weather.temperature).toBe(null);
    expect(document.getElementById("weather-text").textContent).toBe("");
  });

  it("keeps the last weather when a refresh for the same place fails", async () => {
    vi.useFakeTimers();
    moveTo(OSLO);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(weatherAnswer(-3.4, 71)));
    await refreshWeather();

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
    await refreshWeather();
    expect(weather.kind).toBe("snow");
    expect(weather.temperature).toBe(-3.4);
  });

  it("keeps the last weather when the answer has gaps", async () => {
    vi.useFakeTimers();
    moveTo(OSLO);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(weatherAnswer(-3.4, 71)));
    await refreshWeather();

    // Open-Meteo can answer with null for a value it has no data for.
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(weatherAnswer(null, null)));
    await refreshWeather();
    expect(weather.kind).toBe("snow");
    expect(weather.temperature).toBe(-3.4);
    expect(document.getElementById("weather-text").textContent).not.toContain("NaN");
  });

  it("is only a guess until the first answer for the place, or its failure", async () => {
    vi.useFakeTimers();
    let answer;
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise((resolve) => (answer = resolve))),
    );
    moveTo(TOKYO);
    const refreshing = refreshWeather();
    expect(isWeatherKnown()).toBe(false);
    answer(weatherAnswer(20, 61));
    await refreshing;
    expect(isWeatherKnown()).toBe(true);

    moveTo(SYDNEY);
    expect(isWeatherKnown()).toBe(false);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
    await refreshWeather();
    expect(isWeatherKnown()).toBe(true);
  });

  it("still knows the weather of the new place when the answer for the old one comes late", async () => {
    let answerTokyo;
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise((resolve) => (answerTokyo = resolve))),
    );
    moveTo(TOKYO);
    const tokyoRequest = refreshWeather();
    moveTo(SYDNEY);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(weatherAnswer(24.6, 0)));
    await refreshWeather();
    answerTokyo(weatherAnswer(11.5, 2));
    await tokyoRequest;
    expect(isWeatherKnown()).toBe(true);
  });

  it("shows hail for a thunderstorm with hail (WMO codes 96 and 99), and a storm without it", async () => {
    const expected = [
      { code: 95, kind: "storm", words: "Storm" },
      { code: 96, kind: "hail", words: "Hail" },
      { code: 99, kind: "hail", words: "Hail" },
    ];
    for (const { code, kind, words } of expected) {
      vi.stubGlobal("fetch", vi.fn().mockResolvedValue(weatherAnswer(18, code)));
      await refreshWeather();
      expect(weather.kind).toBe(kind);
      expect(document.getElementById("weather-text").textContent).toContain(words);
    }
  });
});

describe("the weather after a sleep of the computer", () => {
  // While it sleeps, the clock goes on and no timer runs.
  const sleep = (hours) => vi.setSystemTime(Date.now() + hours * 3600 * 1000);

  function stubFetch(answer) {
    const fakeFetch = vi.fn(answer);
    vi.stubGlobal("fetch", fakeFetch);
    return fakeFetch;
  }

  it("is asked again at once when the page shows again, and not when it is still new", async () => {
    vi.useFakeTimers();
    const fakeFetch = stubFetch(async () => weatherAnswer(3, 0));
    startWeather();
    await vi.advanceTimersByTimeAsync(0);
    expect(fakeFetch).toHaveBeenCalledTimes(1);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(fakeFetch).toHaveBeenCalledTimes(1);
    sleep(8);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(fakeFetch).toHaveBeenCalledTimes(2);
  });

  it("is asked again at once when the clock of the computer was set back", async () => {
    vi.useFakeTimers();
    const fakeFetch = stubFetch(async () => weatherAnswer(3, 0));
    startWeather();
    await vi.advanceTimersByTimeAsync(0);
    sleep(-5);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(fakeFetch).toHaveBeenCalledTimes(2);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(fakeFetch).toHaveBeenCalledTimes(2);
  });

  it("is asked again within a minute when the page was there all the time", async () => {
    vi.useFakeTimers();
    const fakeFetch = stubFetch(async () => weatherAnswer(3, 0));
    startWeather();
    await vi.advanceTimersByTimeAsync(0);
    sleep(8);
    await vi.advanceTimersByTimeAsync(60 * 1000);
    expect(fakeFetch).toHaveBeenCalledTimes(2);
  });

  it("is asked again as soon as the network is back, when the last try failed", async () => {
    vi.useFakeTimers();
    stubFetch(async () => {
      throw new Error("No network");
    });
    startWeather();
    await vi.advanceTimersByTimeAsync(0);
    const fakeFetch = stubFetch(async () => weatherAnswer(3, 0));
    window.dispatchEvent(new Event("online"));
    await vi.advanceTimersByTimeAsync(0);
    expect(fakeFetch).toHaveBeenCalledTimes(1);
    // The answer is new now, so the network that comes and goes does not ask again.
    window.dispatchEvent(new Event("online"));
    expect(fakeFetch).toHaveBeenCalledTimes(1);
  });
});

// A place of a link that the search does not know has a guessed time zone (see place/share-link.js).
describe("the time zone of a place", () => {
  const askAt = async (city) => {
    moveTo(city);
    const oldCity = place.city;
    place.city = city;
    const fakeFetch = vi.fn(async () => {
      const answer = await weatherAnswer(3, 0).json();
      return { ok: true, json: async () => ({ ...answer, timezone: "Asia/Kathmandu" }) };
    });
    vi.stubGlobal("fetch", fakeFetch);
    await refreshWeather();
    const offset = getShownUtcOffsetMinutes(new Date());
    setShownTimeZone(null);
    place.city = oldCity;
    return { offset, address: fakeFetch.mock.calls[0][0] };
  };

  it("comes with the weather only when it was a guess", async () => {
    const guessed = await askAt({ latitude: 27.71, longitude: 85.31, hasGuessedZone: true });
    expect(guessed.offset).toBe(345);
    // The day of tomorrow, too, goes from midnight to midnight at the place.
    expect(guessed.address).toContain("timezone=auto");
    const known = await askAt({ latitude: 27.72, longitude: 85.32 });
    expect(known.offset).not.toBe(345);
  });
});

describe("the sky while the service does not answer", () => {
  it("is calm, with the usual clouds of the month, and says no weather", async () => {
    vi.useFakeTimers();
    moveTo(BERLIN);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("No network")));
    await refreshWeather();
    const look = getWeatherLook();
    expect(look.cloudCover).toBeGreaterThan(0);
    expect(look.cloudCover).toBeLessThan(0.6);
    expect([look.rain, look.snow, look.hail, look.fog]).toEqual([0, 0, 0, 0]);
    expect(document.getElementById("weather-text").textContent).toBe("");
  });

  it("is as clear as the service says when it answers", async () => {
    moveTo(OSLO);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(weatherAnswer(3, 0)));
    await refreshWeather();
    expect(getWeatherLook().cloudCover).toBe(0);
  });
});

describe("getShownTemperature", () => {
  it("shows a test temperature from the address", () => {
    setTestValue("temperature", "-3");
    expect(getShownTemperature()).toBe(-3);
  });

  it("leaves out a test temperature that is not a number or not possible on Earth", () => {
    weather.temperature = 5;
    for (const testText of ["abc", "1e400", "-999", "Infinity", "", " "]) {
      setTestValue("temperature", testText);
      expect(getShownTemperature()).toBe(5);
    }
  });
});
