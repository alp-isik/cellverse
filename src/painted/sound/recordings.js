// The recordings of what lives at the lake, and of what is hard to make in code. Put a file with the name of a voice into the
// folder recordings/ (owl.ogg, ducks.mp3 ...), and it plays: nothing else has to change. A voice with no file is silent.
// Only recordings with the license CC0 come in here.

import { clamp, step } from "../engine/math.js";

// The files that are there, by the name of their voice. Vite finds them when it builds the page.
const FILES = Object.fromEntries(
  Object.entries(
    import.meta.glob("./recordings/*.{ogg,mp3,m4a,wav}", {
      eager: true,
      query: "?url",
      import: "default",
    }),
  ).map(([path, url]) => [path.split("/").at(-1).split(".")[0], url]),
);

export function getRecording(name) {
  return FILES[name] ?? null;
}

const isBetween = (clock, from, to) =>
  step(clock, from - 0.4, from + 0.4) * (1 - step(clock, to - 0.4, to + 0.4));

// When a voice sounds, and how loud it is next to the others (1 is as loud as its recording). share: how likely it is now,
// from 0 to 1. gap: the seconds of quiet after it. long: how many seconds of the recording play, from a random place in it.
// Without gap and long it is a bed that never stops. pan: where it is, from -1 (left) to 1.
export const VOICES = [
  {
    // Birds answer each other in the morning, and a few sing all day.
    name: "smallBirds",
    volume: 0.5,
    gap: [4, 14],
    long: [3, 8],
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
    long: [5, 11],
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
    long: [2, 5],
    pan: -0.2,
    getShare: ({ day, ice, rain }) => (0.25 + 0.75 * day) * (ice < 0.1 ? 1 : 0) * (1 - 0.5 * rain),
  },
  {
    name: "bees",
    volume: 0.22,
    gap: [12, 40],
    long: [4, 9],
    pan: 0.3,
    getShare: ({ clock, isGreen, calm, at, cover }) =>
      calm * isGreen * isBetween(clock, 10, 17) * (at > 0.4 && at < 1.5 ? 1 : 0) * (1 - cover),
  },
  {
    name: "crickets",
    volume: 0.3,
    getShare: ({ night, isWarm, calm }) => calm * isWarm * step(night, 0.2, 0.8),
  },
  {
    name: "frogs",
    volume: 0.24,
    gap: [10, 34],
    long: [5, 12],
    pan: -0.7,
    getShare: ({ night, at, ice, calm }) =>
      (0.4 + 0.6 * calm) * step(night, 0.1, 0.6) * (at < 1.3 && ice === 0 ? 1 : 0),
  },
  {
    // It waits for the owl of the picture, see playSound in sound.js.
    name: "owl",
    volume: 0.4,
    gap: [30, 90],
    long: [6, 10],
    pan: 0.6,
    getShare: ({ night, calm }) => calm * step(night, 0.6, 0.9),
  },
  {
    name: "rope",
    volume: 0.2,
    gap: [18, 50],
    long: [2, 4],
    pan: 0.25,
    getShare: ({ ice, wind }) => (ice < 0.5 ? 1 : 0) * clamp(0.3 + wind),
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
    wind: weather.wind,
    ice: season.ice,
    at: season.at,
    isWarm: season.isWarm ? 1 : 0,
    // Birds and insects are quiet in the cold months, and snow makes a place still.
    isGreen: (1 - step(season.at, 1.6, 2.4)) * (1 - step(season.snow, 0, 0.2)),
    calm: 1 - step(rough, 0.05, 0.35),
  };
}
