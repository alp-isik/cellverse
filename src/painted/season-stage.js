// The time of the year in a painted view, from the season and the date: the first yellow leaves in September, bare trees
// in November, deep snow in January. The numbers are the ones of engine/season.js: 0 is spring, 1 summer, 2 autumn, 3
// the first snow and 4 deep winter. Where it is warm all year, a view follows the rain instead: a wet and a dry season.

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

// Where the winter is green and the summer dry, like around the Mediterranean Sea: [months since 1 January, stage]. 0 is
// the young grass after the first rains, then the flowers of spring come, and 1 is the ripe grass of summer.
const GREEN_WINTER = [
  [0, 0],
  [1.4, 0.1],
  [2.8, 0.75],
  [4, 1],
  [9, 1],
  [10.6, 0.2],
  [12, 0],
];

// yearMonth: months since 1 January, as in the north (see getNorthMonth).
export function getGreenWinterStage(yearMonth) {
  const next = GREEN_WINTER.findIndex(([month]) => month >= yearMonth);
  if (next <= 0) {
    return 0;
  }
  const [fromMonth, from] = GREEN_WINTER[next - 1];
  const [toMonth, to] = GREEN_WINTER[next];
  const stage = from + ((to - from) * (yearMonth - fromMonth)) / (toMonth - fromMonth);
  return Math.round(stage / STEP) * STEP;
}

// How many months of the year have passed, as in the north: in the south, July is like January. month counts from 0.
export function getNorthMonth(month, dayShare, latitude) {
  return (month + dayShare + (latitude < 0 ? 6 : 0)) % 12;
}

// Grass is green while it rained enough in the last weeks. A wet month brings all the green that the ground can hold:
// more rain than FULL_RAIN_MM makes nothing greener.
const FULL_RAIN_MM = 120;
// From this share of a wet month on, the first green comes, and from this one on everything is green.
const GREEN_FROM = 0.2;
const GREEN_AT = 0.6;
// Drier or wetter: so many months later against as many before.
const TREND_MONTHS = 0.25;

// A month has its value in its middle, and the days between two of them mix it. when: months since 1 January.
function mixMonths(getMonth, when) {
  const first = Math.floor(when - 0.5);
  const share = when - 0.5 - first;
  return getMonth(first) * (1 - share) + getMonth(first + 1) * share;
}

// A big river gets its water from the rain of a wide land, so it follows it some months later. It is at its lowest when
// these months had less than LOW_AT of the rain of a mean month, and full from HIGH_AT on.
const RIVER_MONTHS = 3;
const LOW_AT = 0.45;
const HIGH_AT = 0.85;

// How low the river is, from 0 (high water) to 1 (sandbanks). The numbers are as for getDryness.
export function getLowWater(monthRain, month, dayShare) {
  const mean = monthRain.reduce((sum, rain) => sum + rain, 0) / 12;
  const getLowMonth = (index) => {
    let rain = 0;
    for (let back = 1; back <= RIVER_MONTHS; back++) {
      rain += monthRain[(((index - back) % 12) + 12) % 12] / RIVER_MONTHS;
    }
    return clamp((HIGH_AT - rain / mean) / (HIGH_AT - LOW_AT));
  };
  return Math.round(mixMonths(getLowMonth, month + dayShare) / STEP) * STEP;
}

// How dry the land is at a moment of the year: { dry, isDrying }. dry goes from 0 (green) to 1 (months after the last
// rain). monthRain: the rain of each month in mm. month counts from 0, and dayShare is how much of it has passed.
export function getDryness(monthRain, month, dayShare) {
  const wettest = Math.min(FULL_RAIN_MM, Math.max(...monthRain));
  const getDryMonth = (index) => {
    const at = ((index % 12) + 12) % 12;
    const rain = 0.55 * monthRain[at] + 0.45 * monthRain[(at + 11) % 12];
    return 1 - clamp((rain / wettest - GREEN_FROM) / (GREEN_AT - GREEN_FROM));
  };
  const getDryAt = (when) => mixMonths(getDryMonth, when);
  const now = month + dayShare;
  return {
    dry: Math.round(getDryAt(now) / STEP) * STEP,
    isDrying: getDryAt(now + TREND_MONTHS) > getDryAt(now - TREND_MONTHS),
  };
}
