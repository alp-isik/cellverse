// The trees of spring follow the place: pink cherry in Japan, cream-white bird cherry in the Nordic
// countries, and fresh green trees everywhere else.

import { afterEach, describe, expect, it } from "vitest";
import { place } from "../src/background/sky/sun.js";
import { getSpringColors, getSpringTreeLook } from "../src/background/seasons/spring.js";

const START_CITY = place.city;

afterEach(() => {
  place.city = START_CITY;
});

describe("getSpringTreeLook", () => {
  it("gives Oslo bird cherry, Tokyo cherry and London green trees", () => {
    place.city = { name: "Oslo", country_code: "NO" };
    expect(getSpringTreeLook()).toBe("birdCherry");
    place.city = { name: "Tokyo", country_code: "JP" };
    expect(getSpringTreeLook()).toBe("cherry");
    place.city = { name: "London", country_code: "GB" };
    expect(getSpringTreeLook()).toBe("green");
  });

  it("gives a place with no known city green trees", () => {
    place.city = null;
    expect(getSpringTreeLook()).toBe("green");
  });
});

describe("getSpringColors", () => {
  it("gives green trees no falling petals", () => {
    place.city = null;
    expect(getSpringColors().petals).toEqual([]);
    place.city = { name: "Tokyo", country_code: "JP" };
    expect(getSpringColors().petals.length).toBe(2);
  });
});
