// Which landmarks a place gets: its own, or the ones of its area, also for a small place.

import { afterEach, describe, expect, it } from "vitest";
import {
  AREA_LANDMARKS,
  PLACE_LANDMARKS,
  isLandmarkShown,
  showSkylineForCity,
} from "../src/background/places/skyline.js";
import { LANDMARKS } from "../src/background/places/landmarks.js";

describe("the landmark of a place", () => {
  afterEach(() => {
    showSkylineForCity(null);
  });

  it("is the city's own landmarks, more than one for some", () => {
    showSkylineForCity({
      name: "Ankara",
      country_code: "TR",
      admin1: "Ankara",
      population: 5000000,
    });
    expect(isLandmarkShown("Anıtkabir")).toBe(true);
    expect(isLandmarkShown("Atakule")).toBe(true);
    expect(isLandmarkShown("Blue Mosque")).toBe(false);
  });

  it("is the city's own landmark for a city under 100 000 people, with ø in its name", () => {
    showSkylineForCity({ name: "Tromsø", country_code: "NO", population: 41915 });
    expect(isLandmarkShown("Arctic Cathedral")).toBe(true);
  });

  it("is the landmark of the area for a small town in it", () => {
    showSkylineForCity({
      name: "Göreme",
      country_code: "TR",
      admin1: "Nevşehir Province",
      population: 2000,
    });
    expect(isLandmarkShown("Rock Chimneys")).toBe(true);
  });

  it("is none for a city with the same name in another country", () => {
    showSkylineForCity({ name: "Paris", country_code: "US", admin1: "Texas", population: 25000 });
    expect(isLandmarkShown("Eiffel Tower")).toBe(false);
  });

  it("is none for a place with no province and for an unknown place", () => {
    showSkylineForCity({ name: "Göreme", country_code: "TR", population: 2000 });
    expect(isLandmarkShown("Rock Chimneys")).toBe(false);
    showSkylineForCity(null);
    expect(isLandmarkShown("Rock Chimneys")).toBe(false);
  });
});

describe("the landmark lists", () => {
  it("name only landmarks that have a picture", () => {
    const names = [...Object.values(PLACE_LANDMARKS), ...Object.values(AREA_LANDMARKS)].flat();
    for (const name of names) {
      expect(Object.hasOwn(LANDMARKS, name), name).toBe(true);
    }
  });
});
