// The plain live videos: each row is right, and none is there twice.
import { beforeAll, expect, test } from "vitest";
import { loadCameras } from "../src/cameras/cameras.js";
import { FILMS } from "../src/films/films.js";
import { loadMoreFilms, looksLikeMoreFilm } from "../src/films/more-films.js";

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

test("random and the tour never go there", () => {
  expect(films.some(({ isGood }) => isGood)).toBe(false);
});

test("no video is there twice, and no two stand on one spot", async () => {
  const best = new Set(FILMS.map(({ youtube }) => youtube));
  expect(films.filter(({ youtube }) => best.has(youtube))).toEqual([]);
  expect(new Set(films.map(({ id }) => id)).size).toBe(films.length);
  const spots = films.map(({ latitude, longitude }) => `${latitude},${longitude}`);
  expect(new Set(spots).size).toBe(films.length);
  const { findByAddress } = await loadCameras();
  expect(films.filter(({ id }) => findByAddress(id) !== null)).toEqual([]);
});
