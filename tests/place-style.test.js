// The one rule that picks how a place looks: city, then country, then region, then general.

import { describe, expect, it } from "vitest";
import { getCountryCode, getRegion, isCapital, pickPlaceStyle } from "../src/background/places/place-style.js";

const STYLES = {
  cities: { "NO/Bergen": "bergen" },
  countries: { NO: "norway", TR: "turkey" },
  regions: { nordic: "nordic" },
  general: "general",
};

describe("pickPlaceStyle", () => {
  it("takes the city's own style first", () => {
    expect(pickPlaceStyle(STYLES, { name: "Bergen", country_code: "NO" })).toBe("bergen");
  });

  it("takes the country's style for a city with no own style", () => {
    expect(pickPlaceStyle(STYLES, { name: "Trondheim", country_code: "NO" })).toBe("norway");
    expect(pickPlaceStyle(STYLES, { name: "Ankara", country_code: "TR" })).toBe("turkey");
  });

  it("takes the region's style for a country with no own style", () => {
    expect(pickPlaceStyle(STYLES, { name: "Stockholm", country_code: "SE" })).toBe("nordic");
  });

  it("takes the general style for a place with no region, or an unknown place", () => {
    expect(pickPlaceStyle(STYLES, { name: "Lima", country_code: "PE" })).toBe("general");
    expect(pickPlaceStyle(STYLES, { name: "Somewhere" })).toBe("general");
    expect(pickPlaceStyle(STYLES, null)).toBe("general");
  });

  it("keeps cities with the same name apart by their country", () => {
    expect(pickPlaceStyle(STYLES, { name: "Bergen", country_code: "NL" })).toBe("general");
  });
});

describe("place facts", () => {
  it("reads the country code in capitals, also from small letters", () => {
    expect(getCountryCode({ country_code: "no" })).toBe("NO");
    expect(getCountryCode(null)).toBe("");
  });

  it("finds the region of a country", () => {
    expect(getRegion({ country_code: "TR" })).toBe("middle-east");
    expect(getRegion({ country_code: "PE" })).toBe("");
  });

  it("knows a capital by its feature code", () => {
    expect(isCapital({ name: "Ankara", feature_code: "PPLC" })).toBe(true);
    expect(isCapital({ name: "Istanbul", feature_code: "PPLA" })).toBe(false);
    expect(isCapital(null)).toBe(false);
  });
});
