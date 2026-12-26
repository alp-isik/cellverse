// The round of random and the tour: where something happens, then a view, over the world and by the clock there.
import { beforeAll, expect, test } from "vitest";
import { loadCameras } from "../src/cameras/cameras.js";
import { HAPPENING_ADDRESSES, getHappening, isLit } from "../src/cameras/happenings.js";
import { createRound } from "../src/cameras/round.js";
import { FILMS, isFilm } from "../src/films/films.js";
import { loadMoreFilms } from "../src/films/more-films.js";
import { getSunHeight } from "../src/globe/sky/sun.js";

const DAY_IN_EUROPE = new Date("2026-06-21T10:00:00Z");
const NIGHT_IN_EUROPE = new Date("2026-12-25T23:00:00Z");
const DATES = [DAY_IN_EUROPE, NIGHT_IN_EUROPE];

let pictures;
let plain;
beforeAll(async () => {
  pictures = (await loadCameras()).all;
  plain = await loadMoreFilms();
});

const happens = ({ id }) => getHappening(id) !== null;
const isPlain = ({ id }) => plain.some((film) => film.id === id);

function createFullRound() {
  const round = createRound([...FILMS, ...pictures], () => true);
  round.addToRound(plain);
  return round;
}

const go = ({ getNextGood }, date, stops) => Array.from({ length: stops }, () => getNextGood(date));

test("each place where something happens is in the app, and stands in one kind", () => {
  const known = new Set([...FILMS, ...pictures, ...plain].map(({ id }) => id));
  expect(HAPPENING_ADDRESSES.filter((id) => !known.has(id))).toEqual([]);
  const lit = [...FILMS, ...pictures].filter(({ id }) => isLit(id));
  expect(lit).toEqual([]);
  expect(plain.filter(({ id }) => isLit(id) && getHappening(id) === null)).toEqual([]);
});

test("two of three stops are a place where something happens, by day and by night", () => {
  for (const date of DATES) {
    const stops = go(createFullRound(), date, 60);
    expect(stops.filter(happens).length).toBe(40);
    expect(stops.some(isPlain)).toBe(true);
  }
});

test("neither the same source nor the same thing comes twice in a row", () => {
  for (const date of DATES) {
    const stops = go(createFullRound(), date, 600);
    for (const [i, camera] of stops.slice(1).entries()) {
      expect(camera.source.name).not.toBe(stops[i].source.name);
      expect(happens(camera) && getHappening(camera.id) === getHappening(stops[i].id)).toBe(false);
    }
  }
});

test("in the dark only the ones that show something then", () => {
  for (const date of DATES) {
    const dark = go(createFullRound(), date, 300).filter(
      (camera) => getSunHeight(date, camera) < -6,
    );
    expect(dark.length).toBeGreaterThan(0);
    expect(dark.every(({ isGoodAtNight }) => isGoodAtNight)).toBe(true);
  }
});

test("of the plain live videos only the ones where something happens come", () => {
  const stops = go(createFullRound(), DAY_IN_EUROPE, 600).filter(isPlain);
  expect(stops.every(happens)).toBe(true);
});

test("without the plain live videos, and without a yes to live videos, something still happens", () => {
  const round = createRound([...FILMS, ...pictures], (camera) => !isFilm(camera));
  const stops = go(round, DAY_IN_EUROPE, 30);
  expect(stops.some(isFilm)).toBe(false);
  expect(stops.filter(happens).length).toBeGreaterThan(3);
});

test("a stop that shows nothing gives its turn to another one of its kind of stop", () => {
  const round = createFullRound();
  const stops = Array.from({ length: 9 }, () => {
    round.getNextGood(DAY_IN_EUROPE);
    return round.getAnotherGood(DAY_IN_EUROPE);
  });
  expect(stops.map(happens)).toEqual([1, 1, 0, 1, 1, 0, 1, 1, 0].map(Boolean));
});
