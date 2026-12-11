// The trees of spring follow the place: pink cherry in Japan, Korea and Washington D.C., cream-white
// bird cherry in the Nordic countries, apple blossom in Hardanger, white plum blossom in China, and
// fresh green trees everywhere else.

import { afterEach, describe, expect, it } from "vitest";
import { place } from "../src/place/place.js";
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

  it("gives Seoul and Washington D.C. cherry, Beijing plum, and Ulvik in Hardanger apple", () => {
    place.city = { name: "Seoul", country_code: "KR" };
    expect(getSpringTreeLook()).toBe("cherry");
    place.city = { name: "Washington D.C.", country_code: "US" };
    expect(getSpringTreeLook()).toBe("cherry");
    place.city = { name: "Beijing", country_code: "CN" };
    expect(getSpringTreeLook()).toBe("plum");
    place.city = { name: "Ulvik", country_code: "NO" };
    expect(getSpringTreeLook()).toBe("apple");
    // The start place can give the municipality, like Ullensvang for Lofthus.
    place.city = { name: "Ullensvang", country_code: "NO" };
    expect(getSpringTreeLook()).toBe("apple");
    // Another Norwegian place keeps the bird cherry.
    place.city = { name: "Bergen", country_code: "NO" };
    expect(getSpringTreeLook()).toBe("birdCherry");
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
    place.city = { name: "Ulvik", country_code: "NO" };
    expect(getSpringColors().petals.length).toBe(2);
    place.city = { name: "Beijing", country_code: "CN" };
    expect(getSpringColors().petals.length).toBe(2);
  });
});
