// The plain live videos: each row is right, and none is there twice.
import { beforeAll, expect, test } from "vitest";
import { createCameras, loadCameras } from "../src/cameras/cameras.js";
import { findCamerasHere } from "../src/cameras/cameras-here.js";
import { getHappening } from "../src/cameras/happenings.js";
import { FILMS } from "../src/films/films.js";
import { loadMoreFilms, looksLikeMoreFilm } from "../src/films/more-films.js";
import { getGaps } from "../src/globe/dots/dot-gaps.js";

let films;
beforeAll(async () => {
  films = await loadMoreFilms();
});

test("each one has a place, a time zone, words and its channel", () => {
  for (const film of films) {
    const { id, name, spot, latitude, longitude, zone, source } = film;
    expect(looksLikeMoreFilm(id)).toBe(true);
    expect([name, spot, source.name].every((text) => text.trim().length > 0)).toBe(true);
    expect(`${name} ${spot}`).not.toMatch(/&#?\w+;|live webcam/i);
    expect(Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180).toBe(true);
    expect(() => new Intl.DateTimeFormat("en", { timeZone: zone })).not.toThrow();
  }
});

test("none counts as a view, and only the chosen ones where something happens show in the dark", () => {
  expect(films.some(({ isGood }) => isGood)).toBe(false);
  const lit = films.filter(({ isGoodAtNight }) => isGoodAtNight);
  expect(lit.length).toBeGreaterThan(0);
  expect(lit.every(({ id }) => getHappening(id) !== null)).toBe(true);
});

test("no video is there twice, and at most 6 share a dot", async () => {
  const best = new Set(FILMS.map(({ youtube }) => youtube));
  expect(films.filter(({ youtube }) => best.has(youtube))).toEqual([]);
  expect(new Set(films.map(({ id }) => id)).size).toBe(films.length);
  const all = createCameras([...FILMS, ...films]);
  const gaps = getGaps(all.points, new Array(all.all.length).fill(0));
  const lists = [{ cameras: all, dots: { getGap: (index) => gaps[index] } }];
  const most = Math.max(...films.map((film) => findCamerasHere(lists, film).length));
  expect(most).toBeGreaterThan(1);
  expect(most).toBeLessThanOrEqual(6);
  const { findByAddress } = await loadCameras();
  expect(films.filter(({ id }) => findByAddress(id) !== null)).toEqual([]);
});
