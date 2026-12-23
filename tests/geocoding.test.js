// @vitest-environment jsdom
// The place names, and which place counts as a big city.

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  findCities,
  findPlaceName,
  getCityChoiceLabel,
  getCityLabel,
  getCoordinatesLabel,
  toPlainLetters,
} from "../src/place/geocoding.js";
import { isBigCity } from "../src/place/place.js";

// A fetch that answers with this JSON.
function fetchAnswering(answer) {
  return vi.fn(async () => ({ ok: true, json: async () => answer }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  // findPlaceName saves its answers, so each test starts with none.
  localStorage.clear();
});

describe("getCityLabel", () => {
  it("shows the city and its country", () => {
    expect(getCityLabel({ name: "Sydney", country: "Australia" })).toBe("Sydney, Australia");
  });

  it("shows only the city when the country is not known", () => {
    expect(getCityLabel({ name: "Sydney" })).toBe("Sydney");
    expect(getCityLabel({ name: "Sydney", country: "" })).toBe("Sydney");
  });
});

describe("getCityChoiceLabel", () => {
  it("shows the region, so cities with the same name differ", () => {
    expect(getCityChoiceLabel({ name: "Paris", admin1: "Texas", country: "United States" })).toBe(
      "Paris, Texas, United States",
    );
  });

  it("leaves out a region with the same name as the city", () => {
    expect(getCityChoiceLabel({ name: "Oslo", admin1: "Oslo", country: "Norway" })).toBe(
      "Oslo, Norway",
    );
  });
});

describe("findCities", () => {
  it("gives an empty list when no city has the name", async () => {
    vi.stubGlobal("fetch", fetchAnswering({ generationtime_ms: 0.1 }));
    expect(await findCities("Xyzzy", 5)).toEqual([]);
  });

  it("puts the places with the typed name first, also with other special letters", async () => {
    const goremeInBulgaria = {
      name: "Goreme",
      country_code: "BG",
      latitude: 41.73,
      longitude: 25.4,
    };
    const goreme = {
      name: "Göreme",
      country_code: "TR",
      population: 6350,
      latitude: 38.64,
      longitude: 34.83,
    };
    const park = {
      name: "Göreme National Park",
      country_code: "TR",
      latitude: 38.63,
      longitude: 34.85,
    };
    vi.stubGlobal("fetch", fetchAnswering({ results: [goremeInBulgaria, goreme, park] }));
    expect(await findCities("Göreme", 5)).toEqual([goreme, goremeInBulgaria, park]);
    expect(await findCities("gøreme", 1)).toEqual([goreme]);
  });

  it("puts the biggest place with the typed name first", async () => {
    const parisInTexas = {
      name: "Paris",
      country_code: "US",
      population: 25000,
      latitude: 33.66,
      longitude: -95.56,
    };
    const paris = {
      name: "Paris",
      country_code: "FR",
      population: 2100000,
      latitude: 48.85,
      longitude: 2.35,
    };
    vi.stubGlobal("fetch", fetchAnswering({ results: [parisInTexas, paris] }));
    expect(await findCities("Paris", 2)).toEqual([paris, parisInTexas]);
  });

  it("puts the name in the typed letters before a bigger place with other marks", async () => {
    // The order and the sizes of the real answer for "Ås".
    const alorStar = {
      name: "Alor Star",
      country_code: "MY",
      population: 417800,
      latitude: 6.12,
      longitude: 100.37,
    };
    const as = {
      name: "Ås",
      country_code: "NO",
      population: 7961,
      latitude: 59.66,
      longitude: 10.79,
    };
    const asInBelgium = {
      name: "As",
      country_code: "BE",
      population: 7250,
      latitude: 51.01,
      longitude: 5.58,
    };
    const asInCzechia = {
      name: "Aš",
      country_code: "CZ",
      population: 12683,
      latitude: 50.22,
      longitude: 12.19,
    };
    vi.stubGlobal("fetch", fetchAnswering({ results: [alorStar, as, asInBelgium, asInCzechia] }));
    expect(await findCities("Ås", 4)).toEqual([as, asInCzechia, asInBelgium, alorStar]);
    expect(await findCities("ås", 1)).toEqual([as]);
  });

  it("finds the typed name also when its mark is typed as a letter of its own, like on a Mac", async () => {
    const as = {
      name: "Ås",
      country_code: "NO",
      population: 7961,
      latitude: 59.66,
      longitude: 10.79,
    };
    const asInCzechia = {
      name: "Aš",
      country_code: "CZ",
      population: 12683,
      latitude: 50.22,
      longitude: 12.19,
    };
    vi.stubGlobal("fetch", fetchAnswering({ results: [asInCzechia, as] }));
    // "A", then the ring above as its own mark, then "s".
    expect(await findCities("Ås", 2)).toEqual([as, asInCzechia]);
  });

  it("leaves out a match with no place on the Earth or a country code that is not text", async () => {
    const oslo = { name: "Oslo", country_code: "NO", latitude: 59.91, longitude: 10.75 };
    const broken = [
      { name: "Oslo", latitude: "59.9", longitude: "10.7" },
      { name: "Oslo", latitude: 200, longitude: 10.75 },
      { name: "Oslo", country_code: 5, latitude: 59.91, longitude: 10.75 },
      null,
    ];
    vi.stubGlobal("fetch", fetchAnswering({ results: [...broken, oslo] }));
    expect(await findCities("Oslo", 5)).toEqual([oslo]);
  });
});

describe("toPlainLetters", () => {
  it("takes the marks off letters", () => {
    expect(toPlainLetters("Göreme")).toBe("Goreme");
    expect(toPlainLetters("Nevşehir")).toBe("Nevsehir");
    expect(toPlainLetters("Tromsø")).toBe("Tromso");
    expect(toPlainLetters("Iğdır")).toBe("Igdir");
  });

  it("keeps a plain name as it is", () => {
    expect(toPlainLetters("Oslo")).toBe("Oslo");
  });
});

describe("getCoordinatesLabel", () => {
  it("shows north and east for Oslo", () => {
    expect(getCoordinatesLabel(59.912, 10.746)).toBe("59.91° N, 10.75° E");
  });

  it("shows south and west for a place like Rio de Janeiro", () => {
    expect(getCoordinatesLabel(-22.9, -43.2)).toBe("22.90° S, 43.20° W");
  });
});

describe("findPlaceName", () => {
  it("gives the city and its country", async () => {
    vi.stubGlobal(
      "fetch",
      fetchAnswering({
        city: "Oslo",
        locality: "Sentrum",
        countryName: "Norway",
        countryCode: "NO",
      }),
    );
    expect(await findPlaceName(59.91, 10.75)).toEqual({
      name: "Oslo",
      countryName: "Norway",
      countryCode: "NO",
    });
  });

  it("gives the locality out of town", async () => {
    vi.stubGlobal(
      "fetch",
      fetchAnswering({ city: "", locality: "Finse", countryName: "Norway", countryCode: "NO" }),
    );
    expect((await findPlaceName(60.6, 7.5)).name).toBe("Finse");
  });

  it("gives null for a place with no name", async () => {
    vi.stubGlobal(
      "fetch",
      fetchAnswering({ city: "", locality: "", countryName: "", countryCode: "" }),
    );
    expect(await findPlaceName(0, -30)).toBe(null);
  });

  it("sends the coordinates rounded to about 1 km", async () => {
    const fakeFetch = fetchAnswering({ city: "Oslo", countryName: "Norway", countryCode: "NO" });
    vi.stubGlobal("fetch", fakeFetch);
    await findPlaceName(59.912345, 10.746789);
    const address = fakeFetch.mock.calls[0][0];
    expect(address).toContain("latitude=59.91");
    expect(address).toContain("longitude=10.75");
  });

  it("asks only once for a place, also on a later visit", async () => {
    const fakeFetch = fetchAnswering({ city: "Oslo", countryName: "Norway", countryCode: "NO" });
    vi.stubGlobal("fetch", fakeFetch);
    const firstAnswer = await findPlaceName(59.912, 10.746);
    const laterAnswer = await findPlaceName(59.913, 10.749);
    expect(laterAnswer).toEqual(firstAnswer);
    expect(fakeFetch).toHaveBeenCalledTimes(1);
  });

  it("remembers a place with no name too", async () => {
    const fakeFetch = fetchAnswering({ city: "", locality: "", countryName: "", countryCode: "" });
    vi.stubGlobal("fetch", fakeFetch);
    await findPlaceName(0, -30);
    expect(await findPlaceName(0, -30)).toBe(null);
    expect(fakeFetch).toHaveBeenCalledTimes(1);
  });

  it("asks again when the saved name of the place is broken", async () => {
    localStorage.setItem("pixel-window place names", JSON.stringify({ "59.91,10.75": "Oslo" }));
    vi.stubGlobal(
      "fetch",
      fetchAnswering({ city: "Oslo", countryName: "Norway", countryCode: "NO" }),
    );
    expect(await findPlaceName(59.91, 10.75)).toEqual({
      name: "Oslo",
      countryName: "Norway",
      countryCode: "NO",
    });
  });

  it("asks again for another place", async () => {
    const fakeFetch = fetchAnswering({ city: "Oslo", countryName: "Norway", countryCode: "NO" });
    vi.stubGlobal("fetch", fakeFetch);
    await findPlaceName(59.91, 10.75);
    await findPlaceName(60.39, 5.32);
    expect(fakeFetch).toHaveBeenCalledTimes(2);
  });

  it("still works when the browser blocks saving", async () => {
    vi.stubGlobal(
      "fetch",
      fetchAnswering({ city: "Oslo", countryName: "Norway", countryCode: "NO" }),
    );
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect((await findPlaceName(59.91, 10.75)).name).toBe("Oslo");
    setItem.mockRestore();
  });
});

describe("isBigCity", () => {
  it("is true for a city with 100 000 people or more", () => {
    expect(isBigCity({ name: "Oslo", population: 1082575 })).toBe(true);
    expect(isBigCity({ name: "Town", population: 100000 })).toBe(true);
  });

  it("is false for a small place, a place with no population and an unknown place", () => {
    expect(isBigCity({ name: "Finse", population: 200 })).toBe(false);
    expect(isBigCity({ name: "Finse" })).toBe(false);
    expect(isBigCity(null)).toBe(false);
  });
});
