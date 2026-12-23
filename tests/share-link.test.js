// @vitest-environment jsdom
// The link that shares a place, and the place that it opens.

import { afterEach, describe, expect, it, vi } from "vitest";
import { findLinkPlace, getShareLink } from "../src/place/share-link.js";

const PAGE = new URL("https://example.org/postcard-earth/?city=Oslo&hour=3&quality=pixel#top");
const PARIS = { name: "Paris", country: "France", latitude: 48.85, longitude: 2.35 };
const PARIS_IN_TEXAS = {
  name: "Paris",
  country: "United States",
  latitude: 33.66,
  longitude: -95.56,
};

function answerWith(cities) {
  const fakeFetch = vi.fn(async () => ({ ok: true, json: async () => ({ results: cities }) }));
  vi.stubGlobal("fetch", fakeFetch);
  return fakeFetch;
}

const getValues = (link) => Object.fromEntries(new URL(link).searchParams);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the link of a place", () => {
  it("has the city and where it is, and nothing that was picked", () => {
    const place = { ...PARIS_IN_TEXAS, city: PARIS_IN_TEXAS, isSearchedCity: true };
    expect(getShareLink(place, PAGE)).toBe(
      "https://example.org/postcard-earth/?city=Paris&near=33.66,-95.56",
    );
  });

  it("is only the page at the own place", () => {
    const own = { latitude: 60.39, longitude: 5.32, city: PARIS, isSearchedCity: false };
    expect(getShareLink(own, PAGE)).toBe("https://example.org/postcard-earth/");
  });

  it.each([
    ["the city", PARIS_IN_TEXAS],
    ["a town with other letters", { name: "Ås & Bø", latitude: 59.66, longitude: 10.79 }],
  ])("opens %s again", async (_, city) => {
    answerWith([PARIS, city]);
    const { city: name, near } = getValues(
      getShareLink({ ...city, city, isSearchedCity: true }, PAGE),
    );
    expect(await findLinkPlace(name, near)).toEqual(city);
  });

  it("opens the land at its coordinates without a search", async () => {
    const fakeFetch = answerWith([]);
    const land = { name: "72.00° N, 38.00° W", latitude: 72, longitude: -38 };
    const { city, near } = getValues(
      getShareLink({ ...land, city: land, isSearchedCity: true }, PAGE),
    );
    expect(await findLinkPlace(city, near)).toMatchObject(land);
    expect(fakeFetch).not.toHaveBeenCalled();
  });

  it("opens the right spot with a true name when the search does not know the town there", async () => {
    answerWith([PARIS]);
    expect(await findLinkPlace("Paris", "24.5,1.25")).toMatchObject({
      name: "24.50° N, 1.25° E",
      latitude: 24.5,
      longitude: 1.25,
    });
  });

  it.each([null, "", "1", "91,5", "a,b", "1,2,3", ","])(
    "takes the best match for a name with no right point (%j)",
    async (near) => {
      answerWith([PARIS, PARIS_IN_TEXAS]);
      expect(await findLinkPlace("Paris", near)).toEqual(PARIS);
      answerWith([]);
      expect(await findLinkPlace("Paris", near)).toBe(null);
    },
  );
});
