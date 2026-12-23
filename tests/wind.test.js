// @vitest-environment jsdom
// The wind of ?wind= in the address: a real number of km/h counts, and anything else leaves the wind of the weather.

import { afterEach, describe, expect, it } from "vitest";
import { WEATHER_LOOKS } from "../src/world/weather/weather.js";
import { getWindSpeed } from "../src/world/weather/wind.js";

afterEach(() => {
  history.replaceState(null, "", "?");
});

describe("getWindSpeed", () => {
  it("takes the wind of the address", () => {
    history.replaceState(null, "", "?weather=clear&wind=39");
    expect(getWindSpeed()).toBe(39);
  });

  it("does not take a wind that is no speed", () => {
    for (const wind of ["storm", "-5", "", "Infinity", "1e999"]) {
      history.replaceState(null, "", `?weather=clear&wind=${wind}`);
      expect(getWindSpeed()).toBe(WEATHER_LOOKS.clear.wind);
    }
  });
});
