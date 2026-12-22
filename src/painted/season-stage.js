// The time of the year in a painted view, from the season and the date: the first yellow leaves in September, bare trees
// in November, deep snow in January. The numbers are the ones of engine/season.js: 0 is spring, 1 summer, 2 autumn, 3
// the first snow and 4 deep winter.

import { clamp } from "./engine/math.js";

// How a season goes from its first day (share 0) to its last one (share 1): [share, stage]. In its middle it looks most
// like itself: a season button moves the date there.
const COURSES = {
  spring: [
    [0, 0],
    [1, 0.6],
  ],
  summer: [
    [0, 0.8],
    [0.5, 1],
    [1, 1.3],
  ],
  autumn: [
    [0, 1.4],
    [0.5, 2],
    [1, 2.5],
  ],
  winter: [
    [0, 3],
    [0.35, 4],
    [0.75, 4],
    [1, 3.4],
  ],
  // Bare trees over green grass, all winter.
  mildWinter: [[0, 2.5]],
};
// A stage changes in steps this big, so the view changes every few days and not in every frame.
const STEP = 0.05;

// How far a season has come, from 0 to 1. monthSeasons: the season of each month at the place (see getPlaceSeasons in
// place/climate.js). month counts from 0, and dayShare is how much of it has passed. The middle, when the date is in
// another season (in a tour), or when it is this season all year.
export function getSeasonShare(monthSeasons, season, month, dayShare) {
  if (monthSeasons === null || monthSeasons[month] !== season) {
    return 0.5;
  }
  const isSeason = (index) => monthSeasons[((index % 12) + 12) % 12] === season;
  let before = 0;
  while (before < 12 && isSeason(month - before - 1)) {
    before += 1;
  }
  let after = 0;
  while (after < 12 && isSeason(month + after + 1)) {
    after += 1;
  }
  if (before === 12) {
    return 0.5;
  }
  return (before + dayShare) / (before + 1 + after);
}

// season: a key of COURSES. share: how far it has come.
export function getStage(season, share) {
  const course = COURSES[season];
  const next = course.findIndex(([start]) => start >= share);
  let stage = course[course.length - 1][1];
  if (next === 0) {
    stage = course[0][1];
  } else if (next > 0) {
    const [fromShare, from] = course[next - 1];
    const [toShare, to] = course[next];
    stage = from + (to - from) * clamp((share - fromShare) / (toShare - fromShare));
  }
  return Math.round(stage / STEP) * STEP;
}
