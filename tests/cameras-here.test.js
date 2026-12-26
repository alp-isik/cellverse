// Which cameras share one dot, with places whose way apart is known. The gaps are the real ones, as the dots work them out.
import { expect, test } from "vitest";
import { createCameras } from "../src/cameras/cameras.js";
import { findCamerasHere, getNextHere } from "../src/cameras/cameras-here.js";
import { getGaps } from "../src/globe/dots/dot-gaps.js";
import { joinPoints } from "../src/globe/sphere.js";

// On the equator one km is so many degrees.
const at = (id, km) => ({ id, latitude: 0, longitude: (km * 360) / 40030 });

// Lists as on the globe, the most important first.
function makeLists(...lists) {
  let before = [];
  return lists.map((all) => {
    const cameras = createCameras(all);
    const gaps = getGaps(cameras.points, new Array(all.length).fill(0), before);
    before = joinPoints(before, cameras.points);
    return { cameras, dots: { getGap: (index) => gaps[index] } };
  });
}

const getIds = (lists, camera) => findCamerasHere(lists, camera).map(({ id }) => id);

const HARBOR = at("harbor", 0);
const SQUARE = at("square", 0.3);
const ROAD = at("road", 0.4);
const FAR = at("far", 1.1);

test("the cameras of one spot share a dot, over all lists, and each one gives the same row", () => {
  const lists = makeLists([HARBOR], [SQUARE], [ROAD, FAR]);
  for (const camera of [HARBOR, SQUARE, ROAD]) {
    expect(getIds(lists, camera)).toEqual(["harbor", "square", "road"]);
  }
  expect(getIds(lists, FAR)).toEqual(["far"]);
});

test("the next one goes round and round", () => {
  const here = [HARBOR, SQUARE, ROAD];
  expect(getNextHere(here, HARBOR)).toBe(SQUARE);
  expect(getNextHere(here, SQUARE)).toBe(ROAD);
  // A list that came again holds the same camera as another object.
  expect(getNextHere(here, { ...ROAD })).toBe(HARBOR);
});

test("only the lists that show count, and any of them may be missing", () => {
  expect(getIds(makeLists([HARBOR], [ROAD]), HARBOR)).toEqual(["harbor", "road"]);
  expect(getIds(makeLists([SQUARE]), SQUARE)).toEqual(["square"]);
  expect(getIds([], HARBOR)).toEqual(["harbor"]);
  expect(getIds(makeLists([HARBOR]), at("in no list", 0.1))).toEqual(["in no list"]);
});

test("cameras in a row belong to one dot each, and every one is reached", () => {
  const street = Array.from({ length: 12 }, (_, i) => at(`corner ${i}`, i * 0.35));
  const lists = makeLists(street);
  const rows = street.map((camera) => getIds(lists, camera));
  street.forEach(({ id }, i) => {
    expect(rows[i]).toContain(id);
    expect(
      rows.filter((row) => row.includes(id)).every((row) => row.join() === rows[i].join()),
    ).toBe(true);
  });
});
