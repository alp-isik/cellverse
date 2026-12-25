// Which dots have room, checked with places whose way apart is known.
import { expect, test } from "vitest";
import { CAMERAS_OF_FINLAND } from "../src/cameras/finland/finland.js";
import { CAMERAS_OF_JAPAN } from "../src/cameras/japan/japan.js";
import { ROAD_COUNTRY_NAMES, loadRoads } from "../src/cameras/roads/roads.js";
import { CAMERAS_OF_THE_WORLD } from "../src/cameras/world.js";
import { loadMoreFilms } from "../src/films/more-films.js";
import { GAP, LARGEST_RADIUS } from "../src/globe/dots/camera-dots.js";
import { getGaps } from "../src/globe/dots/dot-gaps.js";
import { createDotParts } from "../src/globe/dots/dot-parts.js";
import { LIGHT, RING } from "../src/globe/dots/dot-style.js";
import { toPoints } from "../src/globe/sphere.js";

const at = (longitude) => ({ latitude: 0, longitude });
// On a ball of size 1, places so many degrees apart are so far from each other in a straight line.
const apart = (degrees) => 2 * Math.sin((degrees * Math.PI) / 360);

test("an important dot keeps its room, and the one beside it waits", () => {
  const gaps = getGaps(toPoints([at(0), at(1), at(40)]), [0, 1, 0]);
  expect(gaps[1]).toBeGreaterThan(2);
  expect(gaps[2]).toBeCloseTo(apart(39), 4);
  expect(gaps[0]).toBeCloseTo(apart(1), 4);
});

test("the dots that show from any height are never closer than the gap", () => {
  const places = Array.from({ length: 60 }, (_, i) => at(i * 1.7));
  const points = toPoints(places);
  const gaps = getGaps(points, new Array(60).fill(0));
  for (const least of [apart(2), apart(5), apart(20)]) {
    const shown = places.filter((_, i) => gaps[i] >= least).map(({ longitude }) => longitude);
    const steps = shown.slice(1).map((longitude, i) => apart(longitude - shown[i]));
    expect(shown.length).toBeGreaterThan(1);
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(least - 0.0001);
  }
});

test("the ring of a saved camera stays inside of the light of its dot", () => {
  // One pixel is almost half of the radius of the smallest dot, and the ring is so wide to each side.
  expect(RING + 0.5).toBeLessThan(LIGHT);
});

test("two cameras at the same place: one of them has a dot", () => {
  const gaps = getGaps(toPoints([at(10), at(10)]), [0, 0]);
  expect([...gaps].sort()).toEqual([0, 9]);
});

test.each([
  ["nobody saved a camera", Infinity],
  ["many are saved", 7],
])("two dots of the real cameras never touch, from far to very near: %s", (_, savedStep) => {
  expect(GAP).toBeGreaterThan(2 * LARGEST_RADIUS);
  const cameras = [...CAMERAS_OF_THE_WORLD, ...CAMERAS_OF_FINLAND, ...CAMERAS_OF_JAPAN];
  const points = toPoints(cameras);
  const gaps = getGaps(
    points,
    cameras.map(({ isGood }, i) => (isGood ? 1 : 0) + (i % savedStep === 1 ? 2 : 0)),
  );
  // How long one pixel is on the ground, for a window of 900 pixels: from the whole Earth to very near.
  const pixels = [4.6, 3, 1.55, 1.2, 1.03].map((distance) => ((distance - 1) * 0.536) / 900);
  const counts = pixels.map((pixel) => {
    const shown = cameras.map((camera, i) => i).filter((i) => gaps[i] > GAP * pixel);
    let closest = Infinity;
    for (const a of shown) {
      for (const b of shown) {
        const [ax, ay, az] = points.subarray(a * 3, a * 3 + 3);
        const [bx, by, bz] = points.subarray(b * 3, b * 3 + 3);
        closest = a === b ? closest : Math.min(closest, Math.hypot(ax - bx, ay - by, az - bz));
      }
    }
    expect(closest / pixel).toBeGreaterThanOrEqual(GAP);
    return shown.length;
  });
  // Nearer, more of them show, and in the end almost every one.
  expect(counts).toEqual([...counts].sort((a, b) => a - b));
  expect(counts.at(-1)).toBeGreaterThan(cameras.length * 0.9);
});

test("the dot of a plain live video or a road camera never touches another dot, also not one of the next country", async () => {
  const cameras = [...CAMERAS_OF_THE_WORLD, ...CAMERAS_OF_FINLAND, ...CAMERAS_OF_JAPAN];
  const others = toPoints(cameras);
  const lists = [loadMoreFilms(), ...ROAD_COUNTRY_NAMES.map(loadRoads)];
  const parts = (await Promise.all(lists)).map((all) => ({
    all,
    points: toPoints(all),
  }));
  let least = 0;
  // As if every tenth one was saved.
  const addDots = ({ all, points }, inFront) => {
    const ranks = all.map((_, i) => (i % 10 === 0 ? 2 : 0));
    const gaps = getGaps(points, ranks, inFront);
    return { isShown: (i) => gaps[i] > least };
  };
  const dots = createDotParts(others, addDots);
  parts.forEach(dots.add);
  const more = parts.flatMap(({ points }) => [...points]);
  for (const distance of [4.6, 1.5, 1.2, 1.03]) {
    least = (GAP * (distance - 1) * 0.536) / 900;
    const shown = Array.from({ length: more.length / 3 }, (_, i) => i).filter(dots.isShown);
    expect(shown.length).toBeGreaterThan(0);
    const spots = [...others, ...shown.flatMap((i) => more.slice(i * 3, i * 3 + 3))];
    for (let a = others.length; a < spots.length; a += 3) {
      for (let b = 0; b < a; b += 3) {
        const [x, y, z] = [0, 1, 2].map((axis) => spots[a + axis] - spots[b + axis]);
        if (Math.hypot(x, y, z) < least) {
          throw new Error(`Two dots touch at the distance ${distance}`);
        }
      }
    }
  }
});
