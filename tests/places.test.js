// The places of the world: what each one holds, and the small ones that come later.
import { expect, test } from "vitest";
import bigColumns from "../src/places/big-places.json";
import smallColumns from "../src/places/small-places.json";
import { createPlaces, describeWay, readPlaces } from "../src/places/places.js";

const big = readPlaces(bigColumns);
const small = readPlaces(smallColumns);
const EIDFJORD = { latitude: 60.47, longitude: 7.07 };

test("a place has its country, its time zone and its size", () => {
  const oslo = big.find(({ name }) => name === "Oslo");
  expect(oslo).toMatchObject({ country: "NO", zone: "Europe/Oslo", isCapital: true });
  expect(oslo.latitude).toBeCloseTo(59.91, 1);
  expect(oslo.longitude).toBeCloseTo(10.75, 1);
  expect(oslo.thousands).toBeGreaterThan(500);
});

test("the big places cover the world", () => {
  expect(new Set(big.map(({ country }) => country)).size).toBeGreaterThan(230);
  expect(small.length).toBeGreaterThan(50_000);
});

test("no place stands in both lists", () => {
  const getKey = ({ name, latitude, longitude }) => `${name} ${latitude} ${longitude}`;
  const keys = new Set(big.map(getKey));
  expect(small.filter((place) => keys.has(getKey(place)))).toEqual([]);
});

test("the small places come behind the big ones, and make the nearest place nearer", async () => {
  const places = createPlaces(big, async () => small);
  const far = places.findNearest(EIDFJORD).km;
  await places.addSmall();
  await places.addSmall();
  expect(places.all).toHaveLength(big.length + small.length);
  expect(places.all[0]).toBe(big[0]);
  expect(places.findNearest(EIDFJORD).km).toBeLessThan(far);
});

test("when the small places do not come, the big ones stay and a later try can work", async () => {
  const answers = [Promise.reject(new Error("no line")), Promise.resolve(small)];
  const places = createPlaces(big, () => answers.shift());
  expect(await places.addSmall()).toBe(false);
  expect(places.all).toHaveLength(big.length);
  expect(await places.addSmall()).toBe(true);
  expect(places.all).toHaveLength(big.length + small.length);
});

test("a place is named by how far away it is", () => {
  const honolulu = { name: "Honolulu" };
  expect(describeWay(honolulu, 12)).toBe("Honolulu");
  expect(describeWay(honolulu, 120)).toBe("Near Honolulu");
  expect(describeWay(honolulu, 1938)).toBe("1,900 km from Honolulu");
});
