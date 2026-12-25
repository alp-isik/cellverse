// Which names show, and how a place is called from some way off.
import { expect, test } from "vitest";
import { chooseNames } from "../src/places/choose-names.js";
import { createPlaces, describeWay } from "../src/places/places.js";

const spot = (index, x, y, width = 60) => ({ index, x, y, width });

test("two names never touch: the less important one waits", () => {
  const spots = [spot(0, 100, 100), spot(1, 130, 105), spot(2, 100, 130)];
  expect(chooseNames(spots, 10, []).map(({ index }) => index)).toEqual([0, 2]);
});

test("there are no more names than asked for", () => {
  const spots = [spot(0, 0, 0), spot(1, 200, 0), spot(2, 400, 0)];
  expect(chooseNames(spots, 2, [])).toHaveLength(2);
});

test("no name lies on the words of the page", () => {
  const words = { left: 0, right: 300, top: 80, bottom: 200 };
  expect(chooseNames([spot(0, 250, 100), spot(1, 400, 100)], 5, [words])).toEqual([
    spot(1, 400, 100),
  ]);
});

test("a place is named by how far away it is", () => {
  const honolulu = { name: "Honolulu" };
  expect(describeWay(honolulu, 12)).toBe("Honolulu");
  expect(describeWay(honolulu, 120)).toBe("Near Honolulu");
  expect(describeWay(honolulu, 1938)).toBe("1,900 km from Honolulu");
});

test("each place knows its time zone", () => {
  const places = createPlaces({
    zones: ["Europe/Oslo", "Asia/Tokyo"],
    places: [
      ["Tokyo", 35.69, 139.69, 1],
      ["Oslo", 59.91, 10.75, 0],
    ],
  });
  const { place, km } = places.findNearest({ latitude: 59.9, longitude: 10.8 });
  expect(place.zone).toBe("Europe/Oslo");
  expect(km).toBeLessThan(5);
});
