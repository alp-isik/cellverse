// Which landmark a place gets: its own, or the one of its area, also for a small place.

import { afterEach, describe, expect, it } from "vitest";
import { isLandmarkShown, showSkylineForCity } from "../src/background/places/skyline.js";

describe("the landmark of a place", () => {
  afterEach(() => {
    showSkylineForCity(null);
  });

  it("is the city's own landmark", () => {
    showSkylineForCity({ name: "Ankara", country_code: "TR", admin1: "Ankara", population: 5000000 });
    expect(isLandmarkShown("TR/Ankara")).toBe(true);
  });

  it("is the landmark of the area for a small town in it", () => {
    showSkylineForCity({ name: "Göreme", country_code: "TR", admin1: "Nevşehir Province", population: 2000 });
    expect(isLandmarkShown("TR/Cappadocia")).toBe(true);
  });

  it("is none for a city with the same name in another country", () => {
    showSkylineForCity({ name: "Paris", country_code: "US", admin1: "Texas", population: 25000 });
    expect(isLandmarkShown("FR/Paris")).toBe(false);
  });

  it("is none for a place with no province and for an unknown place", () => {
    showSkylineForCity({ name: "Göreme", country_code: "TR", population: 2000 });
    expect(isLandmarkShown("TR/Cappadocia")).toBe(false);
    showSkylineForCity(null);
    expect(isLandmarkShown("TR/Cappadocia")).toBe(false);
  });
});
