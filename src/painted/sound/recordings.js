// The recordings of real places: wind, water, rain, and what lives at the lake. tools/sound/make-recordings.py cuts them out of
// the originals, and tools/sound/README.md says who made them. Only recordings with the license CC0 come in here.

import { step } from "../engine/math.js";

// The addresses of the files, by the name of their folder. Vite finds them when it builds the page. no-inline: a very small
// file stays a file too, so nothing loads before the sound is on.
const FILES = {};
for (const [path, url] of Object.entries(
  import.meta.glob("./recordings/*/*.mp3", {
    eager: true,
    query: "?url&no-inline",
    import: "default",
  }),
)) {
  const name = path.split("/").at(-2);
  FILES[name] = [...(FILES[name] ?? []), url];
}

// One file for a loop, and one for each call of an animal.
export function getRecordings(name) {
  return FILES[name];
}

const isBetween = (clock, from, to) =>
  step(clock, from - 0.4, from + 0.4) * (1 - step(clock, to - 0.4, to + 0.4));

// When a voice sounds, and how loud it is next to the others (1 is as loud as its recording). share: how likely it is now,
// from 0 to 1. gap: the seconds of quiet after a call. Without gap it is a loop that never stops. pan: where it is, from -1
// (left) to 1. isEverywhere: it lives at every warm place, and not only at the lake.
export const VOICES = [
  {
    // Birds answer each other in the morning, and a few sing all day.
    name: "small-birds",
    volume: 0.5,
    gap: [4, 14],
    pan: 0.45,
    getShare: ({ clock, sunrise, sunset, isGreen, calm }) =>
      calm *
      isGreen *
      (0.25 * isBetween(clock, sunrise, sunset) +
        0.75 * isBetween(clock, sunrise - 0.7, sunrise + 3)),
  },
  {
    name: "blackbird",
    volume: 0.45,
    gap: [8, 24],
    pan: -0.6,
    getShare: ({ clock, sunrise, sunset, isGreen, calm, at }) =>
      calm *
      isGreen *
      (at < 1.4 ? 1 : 0) *
      Math.max(
        isBetween(clock, sunset - 1.6, sunset + 0.7),
        isBetween(clock, sunrise - 1, sunrise + 1),
      ),
  },
  {
    name: "ducks",
    volume: 0.32,
    gap: [25, 80],
    pan: -0.2,
    getShare: ({ day, ice, rain }) => (0.25 + 0.75 * day) * (ice < 0.1 ? 1 : 0) * (1 - 0.5 * rain),
  },
  {
    name: "bees",
    volume: 0.22,
    gap: [12, 40],
    pan: 0.3,
    getShare: ({ clock, isGreen, calm, at, cover }) =>
      calm * isGreen * isBetween(clock, 10, 17) * (at > 0.4 && at < 1.5 ? 1 : 0) * (1 - cover),
  },
  {
    name: "crickets",
    volume: 0.2,
    isEverywhere: true,
    getShare: ({ night, isWarm, calm }) => calm * isWarm * step(night, 0.2, 0.8),
  },
  {
    name: "frogs",
    volume: 0.24,
    gap: [10, 34],
    pan: -0.7,
    getShare: ({ night, at, ice, calm }) =>
      (0.4 + 0.6 * calm) * step(night, 0.1, 0.6) * (at < 1.3 && ice === 0 ? 1 : 0),
  },
  {
    // It waits for the owl of the picture, see playSound in sound.js.
    name: "owl",
    volume: 0.4,
    gap: [30, 90],
    pan: 0.6,
    getShare: ({ night, calm }) => calm * step(night, 0.6, 0.9),
  },
];

// What the voices ask for, from what the picture shows. state and info: see playSound in sound.js.
export function getMoment({ weather, sky, clock }, { season, hour }) {
  const { sunrise, sunset } = sky.sunTimes;
  const rough = Math.max(weather.rain, weather.snow, weather.hail, weather.isStormy ? 1 : 0);
  return {
    clock,
    sunrise,
    sunset,
    day: 1 - hour.night,
    night: hour.night,
    rain: weather.rain,
    cover: weather.cover,
    ice: season.ice,
    at: season.at,
    isWarm: season.isWarm ? 1 : 0,
    // Birds and insects are quiet in the cold months, and snow makes a place still.
    isGreen: (1 - step(season.at, 1.6, 2.4)) * (1 - step(season.snow, 0, 0.2)),
    calm: 1 - step(rough, 0.05, 0.35),
  };
}
