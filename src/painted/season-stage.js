// The time of the year in a painted view, from the season and the date: the first yellow leaves in September, bare trees
// in November, deep snow in January. The numbers are the ones of engine/season.js: 0 is spring, 1 summer, 2 autumn, 3
// the first snow and 4 deep winter. Where it is warm all year, a view follows the rain instead: a wet and a dry season.

import { clamp } from "./engine/math.js";
import { getSeason } from "./engine/season.js";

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
    [1, 2.9],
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
const toStep = (value) => Math.round(value / STEP) * STEP;

const isBetween = (value, from, to) => value >= from && value <= to;
const getShare = (value, { from, full }) => clamp((value - from) / (full - from));

// The value of a month in a list of 12. index can run over both ends of the year.
const getOfMonth = (values, index) => values[((index % 12) + 12) % 12];

// A month has its value in its middle, and the days between two of them mix it. when: months since 1 January.
function mixMonths(values, when) {
  const first = Math.floor(when - 0.5);
  const share = when - 0.5 - first;
  return getOfMonth(values, first) * (1 - share) + getOfMonth(values, first + 1) * share;
}

// The moment that a season shows, in months since 1 January: now, or its middle when the date is in another season (in a tour).
// null when the place does not have the season.
export function getSeasonMoment(monthSeasons, season, month, dayShare) {
  return monthSeasons[month] === season ? month + dayShare : getSeasonMiddle(monthSeasons, season);
}

function getSeasonMiddle(monthSeasons, season) {
  const first = monthSeasons.findIndex(
    (own, at) => own === season && getOfMonth(monthSeasons, at - 1) !== season,
  );
  if (first < 0) {
    return null;
  }
  let length = 1;
  while (getOfMonth(monthSeasons, first + length) === season) {
    length += 1;
  }
  return (first + length / 2) % 12;
}

// The rain and snow of the months under zero, in mm: how deep the snow of the winter gets.
function getFrozenRain(monthTemperatures, monthRain) {
  return monthRain.reduce((sum, rain, i) => (monthTemperatures[i] < 0 ? sum + rain : sum), 0);
}

// How far a season has come, from 0 to 1. monthSeasons: the season of each month at the place (see getPlaceSeasons in
// place/climate.js). month counts from 0, and dayShare is how much of it has passed. The middle, when the date is in
// another season (in a tour), or when it is this season all year.
export function getSeasonShare(monthSeasons, season, month, dayShare) {
  if (monthSeasons === null || monthSeasons[month] !== season) {
    return 0.5;
  }
  const isSeason = (index) => getOfMonth(monthSeasons, index) === season;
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
  return toStep(stage);
}

// Snow lies where the mean of the days is under 1.5 degrees C, and covers all at -2.5. What fell before melts slowly.
const LYING_SNOW = { from: -1.5, full: 2.5 };
const MELT_MONTHS = 0.6;
// A winter with less rain and snow than this, in mm, is too dry for a white ground.
const WHITE_WINTER_MM = 45;
// A lake or a river freezes by the mean of a month, as in getIceMonths.
const LAKE_FREEZING = { from: 0.5, full: 4, melt: 5 };
// A winter with less snow than usual is a mild one: up to so many degrees warmer.
const MILDER = 3;
// The buds of the trees open when the days are this warm, or earlier where the summer is cool: UNDER_SUMMER degrees under its
// warmest month. Grass is green so many degrees before, and all leaves are out so many after.
const BUDS_OPEN = 8;
const UNDER_SUMMER = 7;
const WAKING_DEGREES = 4;
// A mild winter with green grass turns into spring only when the buds swell.
const MILD_WAKING = 0.25;
// Where the coldest month is this warm, the trees are gums, figs and laurels: green all year.
const EVERGREEN_FROM = 10;
// What people wear there: a cool month (stage 0.35), or a warm one (1).
const EVERGREEN_STAGE = 0.35;
const COOL_MONTH = 12;
const HOT_MONTH = 20;

// How much snow usually lies, from 0 to 1. when: months since 1 January.
export function getUsualSnow(monthTemperatures, monthRain, when) {
  const winterRain = monthRain.reduce(
    (sum, rain, at) => sum + rain * getShare(-monthTemperatures[at], { from: -1.5, full: 0 }),
    0,
  );
  const temperature = Math.min(
    mixMonths(monthTemperatures, when),
    mixMonths(monthTemperatures, when - MELT_MONTHS),
  );
  return toStep(getShare(-temperature, LYING_SNOW) * clamp(winterRain / WHITE_WINTER_MM));
}

// The year of a place with 4 seasons, by how warm its months usually are: the stage for engine/season.js. The season and its
// share give the leaves of autumn. realSnow: how much lies now, from 0 to 1, or null when it is not known. month counts from
// 0, and dayShare is how much of it has passed. null for a season that the place does not have.
export function getTemperateYear(
  { monthTemperatures, monthRain, monthSeasons },
  season,
  month,
  dayShare,
  realSnow,
) {
  const climateSeason = season === "mildWinter" ? "winter" : season;
  const when = getSeasonMoment(monthSeasons, climateSeason, month, dayShare);
  if (when === null) {
    return null;
  }
  const temperature = mixMonths(monthTemperatures, when);
  const usualSnow = getUsualSnow(monthTemperatures, monthRain, when);
  const milder = realSnow === null ? 0 : MILDER * Math.max(0, usualSnow - realSnow);
  const months = monthTemperatures.map((own) => own + milder);
  const water = {
    snow: usualSnow,
    frost: toStep(mixMonths(getIceMonths(months, LAKE_FREEZING, 0), when)),
  };
  if (Math.min(...monthTemperatures) >= EVERGREEN_FROM) {
    const warmth = getShare(temperature, { from: COOL_MONTH, full: HOT_MONTH });
    return { at: toStep(EVERGREEN_STAGE + (1 - EVERGREEN_STAGE) * warmth), ...water };
  }
  const at = getStage(season, getSeasonShare(monthSeasons, climateSeason, month, dayShare));
  const isMild = season === "mildWinter";
  return { at, isMild, ...water, ...getWaking(monthTemperatures, season, when) };
}

// How far the plants wake up after the winter, for engine/season.js: { waking }, with { at, isMild } when it is spring for them
// before the winter ends. {} while they sleep, and from the warmest month on. season, when: as above.
export function getWaking(monthTemperatures, season, when) {
  const getAt = (moment) => mixMonths(monthTemperatures, moment);
  if (getAt(when + 0.3) <= getAt(when - 0.3)) {
    return {};
  }
  const buds = Math.min(BUDS_OPEN, Math.max(...monthTemperatures) - UNDER_SUMMER);
  const waking = toStep(
    getShare(getAt(when), { from: buds - WAKING_DEGREES, full: buds + WAKING_DEGREES }),
  );
  const isWinter = season === "winter" || season === "mildWinter";
  if (!isWinter) {
    return { waking };
  }
  return waking <= (season === "winter" ? 0 : MILD_WAKING) ? {} : { at: 0, isMild: false, waking };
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
  return toStep(stage);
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

// A big river gets its water from the rain of a wide land, so it follows it some months later. It is at its lowest when
// these months had less than LOW_AT of the rain of a mean month, and full from HIGH_AT on.
const RIVER_MONTHS = 3;
const LOW_AT = 0.45;
const HIGH_AT = 0.85;

// How low the river is, from 0 (high water) to 1 (sandbanks). The numbers are as for getDryness.
export function getLowWater(monthRain, month, dayShare) {
  const mean = monthRain.reduce((sum, rain) => sum + rain, 0) / 12;
  if (mean === 0) {
    return 1;
  }
  const lowMonths = monthRain.map((_, index) => {
    let rain = 0;
    for (let back = 1; back <= RIVER_MONTHS; back++) {
      rain += getOfMonth(monthRain, index - back) / RIVER_MONTHS;
    }
    return clamp((HIGH_AT - rain / mean) / (HIGH_AT - LOW_AT));
  });
  return toStep(mixMonths(lowMonths, month + dayShare));
}

// How dry the land is at a moment of the year: { dry, isDrying }. dry goes from 0 (green) to 1 (months after the last
// rain). monthRain: the rain of each month in mm. month counts from 0, and dayShare is how much of it has passed.
export function getDryness(monthRain, month, dayShare) {
  const wettest = Math.min(FULL_RAIN_MM, Math.max(...monthRain));
  if (wettest === 0) {
    return { dry: 1, isDrying: false };
  }
  const dryMonths = monthRain.map((own, at) => {
    const rain = 0.55 * own + 0.45 * monthRain[(at + 11) % 12];
    return 1 - clamp((rain / wettest - GREEN_FROM) / (GREEN_AT - GREEN_FROM));
  });
  const getDryAt = (when) => mixMonths(dryMonths, when);
  const now = month + dayShare;
  return {
    dry: toStep(getDryAt(now)),
    isDrying: getDryAt(now + TREND_MONTHS) > getDryAt(now - TREND_MONTHS),
  };
}

// The steppe gets green in the first month that is this warm, in degrees C, and has rain enough.
const STEPPE_GREEN_FROM = 9;
// How much rain keeps grass green, in mm a month for each degree C. It starts to dry under FULL_SHARE of that, and is dry
// at DRY_SHARE. A warm wind takes a bit more green each month, also when it rains.
const RAIN_PER_DEGREE = 3;
const FULL_SHARE = 0.95;
const DRY_SHARE = 0.35;
const START_SHARE = 0.6;
const MONTHLY_DRYING = 0.1;
// The snow of a winter with so much rain and snow in its frozen months, in mm, covers all. A dry frost leaves streaks.
const DEEP_SNOW_MM = 100;
const THIN_SNOW_STAGE = 3.12;
const DEEP_SNOW_STAGE = 4;
// At so many degrees under zero all water is ice.
const HARD_FROST = 12;

// The nights of the steppe are so cold that snow lies as in a place that is so many degrees colder.
const COLD_NIGHTS = 3;

// How much snow usually lies in the steppe, from 0 to 1. mostSnow: see getSteppeYear. when: months since 1 January.
export function getSteppeSnow(monthTemperatures, monthRain, mostSnow, when) {
  const nights = monthTemperatures.map((temperature) => temperature - COLD_NIGHTS);
  return Math.min(getSeason({ at: mostSnow }).snow, getUsualSnow(nights, monthRain, when));
}

// The year of the steppe: { dry, frost, mostSnow }. dry goes from 0 (the short green time) to 1 (gold grass, from summer
// to the next spring). frost goes from 0 to 1. mostSnow is the stage that its winter reaches (see COURSES). month counts
// from 0, and dayShare is how much of it has passed.
export function getSteppeYear(monthTemperatures, monthRain, month, dayShare) {
  const coldest = monthTemperatures.indexOf(Math.min(...monthTemperatures));
  const dryMonths = new Array(12).fill(1);
  let last = null;
  for (let step = 1; step < 12; step++) {
    const at = (coldest + step) % 12;
    const need = RAIN_PER_DEGREE * monthTemperatures[at];
    const share = (monthRain[at] + monthRain[(at + 11) % 12]) / 2 / need;
    if (monthTemperatures[at] < STEPPE_GREEN_FROM) {
      continue;
    }
    if (last === null) {
      last = share >= START_SHARE ? 0 : null;
    } else {
      const own = 1 - clamp((share - DRY_SHARE) / (FULL_SHARE - DRY_SHARE));
      last = clamp(Math.max(own, last + MONTHLY_DRYING));
    }
    dryMonths[at] = last ?? 1;
  }
  const deep = clamp(getFrozenRain(monthTemperatures, monthRain) / DEEP_SNOW_MM);
  const now = month + dayShare;
  return {
    dry: toStep(mixMonths(dryMonths, now)),
    frost: toStep(clamp(-mixMonths(monthTemperatures, now) / HARD_FROST)),
    mostSnow: THIN_SNOW_STAGE + (DEEP_SNOW_STAGE - THIN_SNOW_STAGE) * deep,
  };
}

// The high dry land gets green with the rain of a month and of the one before it, in mm, where the month is warm enough for
// grass, in degrees C.
const HIGH_GREEN_MM = { from: 35, full: 95 };
const HIGH_GREEN_WARMTH = { from: 2, full: 6 };
// It lies in the shadow of the big mountains, and the climate grid has far too much rain there: Ladakh gets about 100 mm a
// year. It is bare all year.
const RAIN_SHADOW = { south: 32, north: 37, west: 74, east: 80.5 };
// Near the equator mist waters the grass of the Andes in every month.
const PARAMO = { south: -5, west: -80, east: -70 };
const PARAMO_DRY = 0.2;
// So much rain and snow in the frozen months, in mm, covers all. Less leaves only white spots.
const HIGH_SNOW_MM = { from: 60, full: 260 };
const LEAST_HIGH_SNOW = 0.24;
// The lake freezes slowly from this many degrees under zero on.
const LAKE_FROST = { from: 3, full: 10 };
// The people and the light of the grass: a cool month, or a warm one, see engine/season.js.
const COOL_STAGE = 0.4;
const WARM_FROM = 14;

// The year of the high dry land: { at, dry, frost, snowfall }. dry goes from 0 (green after the rains) to 1 (bare), frost from 0
// to 1 (the lake is ice), and snowfall is the snow that lies there. month counts from 0, and dayShare is how much of it has
// passed.
export function getHighLandYear(
  monthTemperatures,
  monthRain,
  { latitude, longitude },
  month,
  dayShare,
) {
  const { south, north, west, east } = RAIN_SHADOW;
  const isInShadow = isBetween(latitude, south, north) && isBetween(longitude, west, east);
  const isParamo = latitude > PARAMO.south && isBetween(longitude, PARAMO.west, PARAMO.east);
  const dryMonths = monthTemperatures.map((temperature, at) => {
    const rain = 0.35 * monthRain[at] + 0.65 * monthRain[(at + 11) % 12];
    const green = getShare(rain, HIGH_GREEN_MM) * getShare(temperature, HIGH_GREEN_WARMTH);
    return isInShadow ? 1 : Math.min(1 - green, isParamo ? PARAMO_DRY : 1);
  });
  const deep = isInShadow ? 0 : getShare(getFrozenRain(monthTemperatures, monthRain), HIGH_SNOW_MM);
  const now = month + dayShare;
  const temperature = mixMonths(monthTemperatures, now);
  return {
    at: temperature >= WARM_FROM ? 1 : COOL_STAGE,
    dry: toStep(mixMonths(dryMonths, now)),
    frost: toStep(getShare(-temperature, LAKE_FROST)),
    snowfall: toStep(clamp(-temperature / 4) * (LEAST_HIGH_SNOW + (1 - LEAST_HIGH_SNOW) * deep)),
  };
}

// Snow lies in the tundra when a month is colder than this, and covers all SNOW_FULL_BELOW degrees C further down.
const SNOW_BELOW = 1.5;
const SNOW_FULL_BELOW = 5;
// On the coast of Antarctica much of it stays all summer.
const ANTARCTICA_BELOW = -60;
const ANTARCTIC_SUMMER_SNOW = 0.42;
// Far from the sea, ice covers every rock.
const ICE_CAP_SNOW = 1.2;
// How fast the ice of the sea or of a lake comes and goes, by the mean of a month in degrees C: it starts under from, is a
// whole field at full, and loses a share of melt for each degree over warm.
const SEA_FROST = { from: 5, full: 12, warm: -2, melt: 12 };
const LAKE_FROST_NORTH = { from: 1, full: 8, warm: 0, melt: 10 };
// Antarctica has the sun for 24 hours, and its ice breaks in a summer that is still under zero.
const SOUTH_WARM = -6;
// Warm water from the south keeps some coasts open: Nuuk all winter, most of Disko Bay and the west of Svalbard. hold: how
// much ice comes there at most.
const WARM_CURRENTS = [
  { south: 59, north: 67.2, west: -56, east: -46, hold: 0 },
  { south: 67.2, north: 71.5, west: -56, east: -49, hold: 0.6 },
  { south: 76, north: 81, west: 5, east: 35, hold: 0.3 },
];
// The current along the east of Greenland brings ice from the far north, as soon as it freezes there: so much of it.
const ICE_CURRENT = { south: 59, north: 84, west: -43, east: -12, brings: 0.55 };
// The leaves of the dwarf birch are red when the summer is over.
const RED = 2.1;
// So many degrees C under the warmest month, all of them are.
const RED_UNDER = 4.5;
const FRESH = 0.3;

// The ice of each month, from 0 to 1. It grows in the frost, and the last ice of a long winter needs months to go.
function getIceMonths(monthTemperatures, { from, full, melt }, warm) {
  const ice = new Array(12).fill(0);
  // The second round knows how the last year ended.
  for (let step = 0; step < 24; step++) {
    const at = step % 12;
    const temperature = monthTemperatures[at];
    const grown = getShare(-temperature, { from, full });
    const left = ice[(at + 11) % 12] - Math.max(0, temperature - warm) / melt;
    ice[at] = clamp(Math.max(grown, left));
  }
  return ice;
}

// The year near a pole: { at, frost, snowfall }. at goes from fresh green (0.3) over summer (1) to red leaves (2.1), frost
// says how much of the water is ice, and snowfall how much snow lies. isSea: the water of the place is the sea. month counts
// from 0, and dayShare is how much of it has passed.
export function getTundraYear(monthTemperatures, { latitude, longitude, isSea }, month, dayShare) {
  const now = month + dayShare;
  const temperature = mixMonths(monthTemperatures, now);
  const isFalling =
    mixMonths(monthTemperatures, now + 0.3) < mixMonths(monthTemperatures, now - 0.3);
  const warmest = Math.max(...monthTemperatures);
  const warm = clamp((temperature - 1) / Math.max(1, warmest - 2));
  const green = clamp((temperature - warmest + RED_UNDER) / (RED_UNDER - 1));
  const isAntarctica = latitude < ANTARCTICA_BELOW;
  const course = isSea ? SEA_FROST : LAKE_FROST_NORTH;
  const ice = getIceMonths(monthTemperatures, course, latitude < 0 ? SOUTH_WARM : course.warm);
  const isIn = ({ south, north, west, east }) =>
    isSea && isBetween(latitude, south, north) && isBetween(longitude, west, east);
  const hold = WARM_CURRENTS.find(isIn)?.hold ?? 1;
  const brought = isIn(ICE_CURRENT) ? ICE_CURRENT.brings * clamp(-temperature / 3) : 0;
  const leastSnow = isAntarctica ? ANTARCTIC_SUMMER_SNOW : 0;
  const snow = clamp((SNOW_BELOW - temperature) / SNOW_FULL_BELOW);
  return {
    at: toStep(isFalling ? RED - (RED - 1) * green : FRESH + (1 - FRESH) * warm),
    frost: toStep(Math.max(brought, mixMonths(ice, now) * hold)),
    snowfall: isAntarctica && !isSea ? ICE_CAP_SNOW : toStep(Math.max(leastSnow, snow)),
  };
}
