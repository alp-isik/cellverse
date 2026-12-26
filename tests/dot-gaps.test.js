// Which dots have room, checked with places whose way apart is known.
import { expect, test } from "vitest";
import { createCameras, loadCameras } from "../src/cameras/cameras.js";
import { findCamerasHere } from "../src/cameras/cameras-here.js";
import { ROAD_COUNTRY_NAMES, loadRoads } from "../src/cameras/roads/roads.js";
import { FILMS } from "../src/films/films.js";
import { loadMoreFilms } from "../src/films/more-films.js";
import { DOT_LOOKS } from "../src/globe/dots/camera-dots.js";
import { createCrowd, getGaps, getWays } from "../src/globe/dots/dot-gaps.js";
import { createDotParts } from "../src/globe/dots/dot-parts.js";
import {
  CHOSEN_RADIUS,
  CHOSEN_RING,
  LARGEST_RADIUS,
  getFullRadius,
  getRadius,
  getRadiusBeside,
  getRoom,
} from "../src/globe/dots/dot-size.js";
import { LIGHT, RING } from "../src/globe/dots/dot-style.js";
import { toPoints, toSpherePoint } from "../src/globe/sphere.js";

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

// The nearest dot as the ways to every one of them say it.
const findLeastWay = (point, others) =>
  Math.min(...others.map((other) => Math.hypot(...point.map((value, i) => value - other[i]))));

test("a dot finds the nearest one of a crowd, near or far, over the date line and at the poles", () => {
  // Many around both poles and the date line, side by side in a town, and a few alone in the sea.
  const near = (latitude, longitude, step) =>
    Array.from({ length: 40 }, (_, i) => ({
      latitude: latitude + ((i * 7) % 11) * step,
      longitude: longitude + ((i * 5) % 13) * step,
    }));
  const crowd = [
    ...near(88.5, 100, 0.13),
    ...near(-89.9, -20, 0.2),
    ...near(-17, 179.4, 0.1),
    ...near(-17, -180, 0.1),
    ...near(59.9, 10.7, 0.004),
    { latitude: 0, longitude: -30 },
  ];
  const asked = [
    ...[90, 89.7, -90, -88].flatMap((latitude) =>
      [-170, 0, 95].map((longitude) => ({ latitude, longitude })),
    ),
    ...[179.95, -179.95, 178, -177].map((longitude) => ({ latitude: -16.5, longitude })),
    ...[10.69, 10.72, 11.5, 14].map((longitude) => ({ latitude: 59.91, longitude })),
    ...[-29, -31.79, -31.8, -40, 100].map(at),
  ];
  const points = toPoints(asked);
  const others = crowd.map(({ latitude, longitude }) => toSpherePoint(latitude, longitude));
  asked.forEach(({ latitude, longitude }, i) => {
    const [gap] = getGaps(
      points.subarray(i * 3, i * 3 + 3),
      [0],
      createCrowd(toPoints(crowd)).now(),
    );
    expect(gap).toBeCloseTo(findLeastWay(toSpherePoint(latitude, longitude), others), 6);
  });
});

test("dots that come later take no room from the ones that are here", () => {
  const crowd = createCrowd(toPoints([at(5)]));
  const early = crowd.now();
  crowd.add(toPoints([at(1), at(30)]));
  const points = toPoints([at(0)]);
  expect(getGaps(points, [0], early)[0]).toBeCloseTo(apart(5), 6);
  expect(getGaps(points, [0], crowd.now())[0]).toBeCloseTo(apart(1), 6);
});

// Each dot of the real lists with its gaps and the cameras that share it, one list after the other as in the app. savedStep: every so
// many is saved.
async function getRealDots(savedStep) {
  const best = createCameras([...FILMS, ...(await loadCameras()).all]);
  const others = await Promise.all([loadMoreFilms(), ...ROAD_COUNTRY_NAMES.map(loadRoads)]);
  const lists = [best, ...others.map((all) => createCameras(all))];
  const looks = [DOT_LOOKS.best, DOT_LOOKS.film, ...ROAD_COUNTRY_NAMES.map(() => DOT_LOOKS.road)];
  const isSaved = (i) => i % savedStep === savedStep - 1;
  const savedPoints = lists.flatMap(({ all }) => [...toPoints(all.filter((_, i) => isSaved(i)))]);
  const crowd = createCrowd();
  const seen = [];
  const dots = lists.flatMap((cameras, list) => {
    const { all, points } = cameras;
    const ranks = all.map(({ isGood }, i) => (isGood ? 1 : 0) + (isSaved(i) ? 2 : 0));
    const gaps = getGaps(points, ranks, crowd.now());
    const ways = getWays(points, savedPoints);
    crowd.add(points);
    seen.push({ cameras, dots: { getGap: (index) => gaps[index] } });
    return all.map((camera, i) => ({
      camera,
      point: points.subarray(i * 3, i * 3 + 3),
      full: getFullRadius(looks[list].size, camera.isGood),
      gap: gaps[i],
      ringGap: isSaved(i) ? gaps[i] : ways[i],
      isSaved: isSaved(i),
    }));
  });
  return { dots, seen };
}

const getWay = (a, b) => Math.hypot(...[0, 1, 2].map((axis) => a.point[axis] - b.point[axis]));

// How long one pixel is on the ground, for a window of 900 pixels: from the whole Earth to very near.
const PIXELS = [4.6, 3, 1.55, 1.2, 1.03].map((distance) => ((distance - 1) * 0.536) / 900);

test.each([
  ["nobody saved a camera", Infinity],
  ["some are saved", 61],
])("no two dots touch, at five heights, with all the real cameras: %s", async (_, savedStep) => {
  const { dots, seen } = await getRealDots(savedStep);
  expect(dots.length).toBeGreaterThan(7000);
  let withDot;
  const counts = PIXELS.map((pixel) => {
    const shown = dots
      .map((dot) => ({ ...dot, room: getRoom(dot.gap / pixel, dot.ringGap / pixel) }))
      .map((dot) => ({ ...dot, radius: getRadius(dot.room, dot.full) }))
      .filter(({ radius }) => radius > 0)
      .toSorted((a, b) => a.point[1] - b.point[1]);
    let least = Infinity;
    shown.forEach((a, i) => {
      // They stand in the order of their latitude, so only the next ones can be near.
      for (let k = i + 1; k < shown.length && shown[k].point[1] - a.point[1] < 14 * pixel; k++) {
        const b = shown[k];
        const outer = (dot) => dot.radius * (dot.isSaved ? RING : 1);
        const [large, small] = a.isSaved ? [a, b] : [b, a];
        const free = getWay(a, b) / pixel - outer(large) - small.radius;
        least = Math.min(least, free);
      }
    });
    expect(least).toBeGreaterThan(0.4);
    withDot = new Set(shown.map(({ camera }) => camera));
    return shown.length;
  });
  // Nearer, more of them show. In the end almost every camera has a dot of its own, or shares one that shows with others of its spot.
  expect(counts).toEqual([...counts].sort((a, b) => a - b));
  const reached = dots.filter(
    ({ camera }) =>
      withDot.has(camera) || findCamerasHere(seen, camera).some((one) => withDot.has(one)),
  );
  expect(reached.length).toBeGreaterThan(dots.length * 0.98);
});

test("a dot only grows on the way in, from a fine point to its full size", () => {
  const full = getFullRadius(1, true);
  const sizes = [4, 4.5, 6, 8, 12, 40].map((room) => getRadius(room, full));
  expect(sizes[0]).toBe(0);
  expect(sizes[1]).toBeGreaterThan(1);
  expect(sizes[1]).toBeLessThan(1.3);
  expect(sizes).toEqual([...sizes].sort((a, b) => a - b));
  expect(sizes.at(-1)).toBe(LARGEST_RADIUS);
});

test("the dots beside the chosen one stay out of its ring", () => {
  expect(CHOSEN_RING).toBeGreaterThan(CHOSEN_RADIUS + 1);
  for (let away = 0; away < 30; away += 0.5) {
    const radius = getRadiusBeside(LARGEST_RADIUS, away);
    expect(radius === 0 || radius + CHOSEN_RING < away - 1).toBe(true);
  }
  expect(getRadiusBeside(LARGEST_RADIUS, 30)).toBe(LARGEST_RADIUS);
});

test("of a list in parts, only the part with the chosen dot draws it", () => {
  const told = [];
  const addDots = () => {
    const part = told.push(null) - 1;
    return { choose: (index, point) => (told[part] = [index, point]) };
  };
  const dots = createDotParts([], addDots);
  dots.add(createCameras([at(1), at(2)]));
  dots.add(createCameras([at(3), at(4)]));
  dots.choose(3, [0, 0, 1]);
  expect(told).toEqual([
    [-1, [0, 0, 1]],
    [1, [0, 0, 1]],
  ]);
});
