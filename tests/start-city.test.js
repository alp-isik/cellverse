// The city of a first visit, and that every painted city can be one.

import { describe, expect, it } from "vitest";
import { CITIES, getCityAt } from "../src/painted/cities/cities.js";
import { START_CITIES, getStartCity } from "../src/place/start-city.js";

describe("the city of a first visit", () => {
  const LIST = [
    { name: "London", timezone: "Europe/London" },
    { name: "Tokyo", timezone: "Asia/Tokyo" },
  ];

  it("is the one of the visitor's time zone when it has paintings of its own, else the first one of the list", () => {
    expect(getStartCity("Asia/Tokyo", LIST).name).toBe("Tokyo");
    expect(getStartCity("Europe/London", LIST).name).toBe("London");
    expect(getStartCity("America/New_York", LIST).name).toBe("London");
    expect(getStartCity("UTC").name).toBe("Oslo");
    expect(getStartCity("Europe/London").name).toBe("London");
  });

  it("can be every city with paintings of its own", () => {
    expect(START_CITIES.map(({ name }) => name)).toEqual(CITIES.map(({ name }) => name));
    for (const city of START_CITIES) {
      expect(getCityAt(city)?.name).toBe(city.name);
    }
  });
});
