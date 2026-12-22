// What a climate gives a place: the season of each month, the weather that can happen, the kind of
// winter, the trees on the beach, and the rainforest, the desert and the dry summer of Köppen's
// climates. Each rule works on 12 month means. The climate of a place: climate.js.

import { wrap } from "../core/math.js";

// A month this warm or warmer is summer, in degrees C (mean of the whole month).
const SUMMER_FROM = 20;
// A month below this is winter.
const FROST_BELOW = 0;
// Without snow data (a test climate), the snowy winter shows only where the coldest month is below this.
const SNOW_WINTER_BELOW = 3;
// A month with this many snow days or more, on average, is winter: where snow falls, it is
// winter. Then Istanbul and London get December to February, and Vancouver February.
const SNOW_DAYS_FOR_WINTER = 1;
// Snow falls at a place now and then when it gets this many snow days a year on average: once in the
// 10 years.
const SNOW_POSSIBLE_DAYS_PER_YEAR = 0.1;
// The fewest months of summer and of winter: the 3 warmest or coldest months in a row.
const SEASON_CORE_MONTHS = 3;
// Without snow data, snow can fall now and then only where the coldest month is below this. Rome (8 °C)
// and Istanbul (6 °C) get snow some years. Lisbon, Sydney and Cairo (11-14 °C) almost never do.
const SNOW_POSSIBLE_BELOW = 10;
// A winter is mild when its coldest month is warmer than this: the snow melts again, and the lakes do
// not freeze. London, Istanbul and Vancouver get the mild winter scene, Oslo the frozen lake.
const MILD_WINTER_ABOVE = 0;
// Hail comes from a thunderstorm in a warm month, so a place gets hail only when its warmest month
// is this warm or warmer. Oslo (17.5 °C) and Sydney get it. Tromsø (13 °C) and Svalbard do not.
const HAIL_WARMEST_FROM = 15;
// A rainforest grows where every month is warm and wet (Köppen's tropical rainforest and monsoon
// climates): the coldest month at this temperature or warmer, in degrees C, and the driest month with
// RAINFOREST_DRIEST_MM of rain or more. A monsoon place has a short dry season, but so much rain in the
// year that the forest stays: its driest month has at least 100 mm less a 25th of the year's rain.
const RAINFOREST_COLDEST_FROM = 18;
const RAINFOREST_DRIEST_MM = 60;
// Palms grow by the sea where the coldest month is this warm or warmer, in degrees C: Nice (9 °C),
// Barcelona, Lisbon and Sydney have them. Istanbul (6 °C) and London (5 °C) are too cold.
const PALMS_COLDEST_FROM = 8;
// A coconut palm needs more: no month under this. Lisbon and Sydney have palms, but no coconuts grow there.
const COCONUTS_COLDEST_FROM = 18;
// In Köppen's climates, a summer is hot when its warmest month is this warm or warmer, in degrees C.
// Stone pines grow on a coast with a hot, dry summer that is too cold for palms, like Istanbul (Köppen's
// Csa: a hot summer and a dry summer, see hasDrySummer).
const HOT_SUMMER_FROM = 22;
// In Köppen's climates, a summer is dry when its driest month has less rain than this, in mm, and less
// than a third of the wettest winter month.
const DRY_SUMMER_BELOW_MM = 40;
// Köppen's dry climates: a place is dry when its year's rain in mm is less than DRY_MM_PER_DEGREE times
// its mean temperature in degrees C, plus DRY_MM_WARM_RAIN when WARM_HALF_RAIN_SHARE of the rain or
// more falls in the warm half of the year, plus DRY_MM_SPREAD_RAIN when the rain falls in both halves.
// A desert gets less than half of that, a steppe more. A desert is hot when its mean temperature is
// HOT_DESERT_FROM or more (Köppen's BWh): Cairo, Riyadh, Dubai and Phoenix.
const DRY_MM_PER_DEGREE = 20;
const DRY_MM_WARM_RAIN = 280;
const DRY_MM_SPREAD_RAIN = 140;
const WARM_HALF_RAIN_SHARE = 0.7;
const HOT_DESERT_FROM = 18;
// The months of each half of the year.
const HALF_YEAR_MONTHS = 6;

// The month after or before month, around the year: after 11 (December) comes 0 (January).
function getMonthAfter(month, steps) {
  return wrap(month + steps, 12);
}

// The first month of the monthCount months in a row with the highest sum (sign 1), or the lowest
// (sign -1).
function findCoreStart(monthTemperatures, sign, monthCount = SEASON_CORE_MONTHS) {
  let bestStart = 0;
  let bestSum = -Infinity;
  for (let start = 0; start < 12; start++) {
    let sum = 0;
    for (let step = 0; step < monthCount; step++) {
      sum += sign * monthTemperatures[getMonthAfter(start, step)];
    }
    if (sum > bestSum) {
      bestSum = sum;
      bestStart = start;
    }
  }
  return bestStart;
}

// Marks the core months as season, then grows the season to the months next to it that still pass
// isPartOfSeason. It never takes the last 2 free months, so spring and autumn get one each.
function markSeason(seasons, monthTemperatures, coreStart, season, isPartOfSeason) {
  let first = coreStart;
  let last = getMonthAfter(coreStart, SEASON_CORE_MONTHS - 1);
  for (let step = 0; step < SEASON_CORE_MONTHS; step++) {
    seasons[getMonthAfter(coreStart, step)] = season;
  }

  let isGrowing = true;
  while (isGrowing) {
    isGrowing = false;
    const freeMonths = seasons.filter((name) => name === null).length;
    const after = getMonthAfter(last, 1);
    const before = getMonthAfter(first, -1);
    if (freeMonths > 2 && seasons[after] === null && isPartOfSeason(monthTemperatures[after])) {
      seasons[after] = season;
      last = after;
      isGrowing = true;
    } else if (
      freeMonths > 2 &&
      seasons[before] === null &&
      isPartOfSeason(monthTemperatures[before])
    ) {
      seasons[before] = season;
      first = before;
      isGrowing = true;
    }
  }
}

// Fills the free months after summer with autumn and the ones before summer with spring.
// With a winter, autumn runs up to the winter. Without one, autumn runs up to and with the coldest
// month, while it cools down, and spring comes after it, while it warms up. Both get one month at least.
function fillSpringAndAutumn(seasons, monthTemperatures) {
  const summerEnd = seasons.findIndex(
    (name, month) => name === "summer" && seasons[getMonthAfter(month, 1)] !== "summer",
  );
  // The free months in order, from the first one after summer.
  const freeMonths = [];
  let freeMonthsBeforeWinter = null;
  for (let step = 1; step < 12; step++) {
    const month = getMonthAfter(summerEnd, step);
    if (seasons[month] === "winter" && freeMonthsBeforeWinter === null) {
      freeMonthsBeforeWinter = freeMonths.length;
    }
    if (seasons[month] === null) {
      freeMonths.push(month);
    }
  }

  let autumnMonths = freeMonthsBeforeWinter;
  if (autumnMonths === null) {
    let coldestPlace = 0;
    freeMonths.forEach((month, place) => {
      if (monthTemperatures[month] < monthTemperatures[freeMonths[coldestPlace]]) {
        coldestPlace = place;
      }
    });
    autumnMonths = Math.min(coldestPlace + 1, freeMonths.length - 1);
  }
  freeMonths.forEach((month, place) => {
    seasons[month] = place < autumnMonths ? "autumn" : "spring";
  });
}

// Marks the winter from the snow: the snowiest month, and the months next to it while they are snowy or
// freeze. It starts from the snowiest month, not the coldest, because in a mild place like Vancouver the
// coldest month (December) is not the snowy one (February). The months between those two are cold too,
// so they are winter as well. Where no month is snowy enough, it starts from the coldest month, for a
// place that freezes with little snow. A winter month never touches summer, so spring and autumn keep
// one month each.
function markSnowWinter(seasons, monthTemperatures, monthSnowDays) {
  const coldestMonth = monthTemperatures.indexOf(Math.min(...monthTemperatures));
  const snowiestMonth = monthSnowDays.indexOf(Math.max(...monthSnowDays));
  // The months from the snowiest month to the coldest one, the short way around the year. Only where
  // the snowiest month is snowy enough.
  const monthsToColdest = new Set();
  let startMonth = coldestMonth;
  if (monthSnowDays[snowiestMonth] >= SNOW_DAYS_FOR_WINTER) {
    startMonth = snowiestMonth;
    monthsToColdest.add(snowiestMonth);
    const direction = (coldestMonth - snowiestMonth + 12) % 12 <= 6 ? 1 : -1;
    for (
      let month = snowiestMonth;
      month !== coldestMonth;
      month = getMonthAfter(month, direction)
    ) {
      monthsToColdest.add(getMonthAfter(month, direction));
    }
  }
  const isWinterMonth = (month) => {
    const isSnowy = monthSnowDays[month] >= SNOW_DAYS_FOR_WINTER;
    if (isSnowy || monthTemperatures[month] < FROST_BELOW || monthsToColdest.has(month)) {
      return true;
    }
    return false;
  };
  const isRoomForWinter = (month) => {
    const isNextToSummer =
      seasons[getMonthAfter(month, 1)] === "summer" ||
      seasons[getMonthAfter(month, -1)] === "summer";
    if (seasons[month] === null && !isNextToSummer) {
      return true;
    }
    return false;
  };
  if (!isWinterMonth(startMonth) || !isRoomForWinter(startMonth)) {
    return;
  }
  seasons[startMonth] = "winter";
  let first = startMonth;
  let last = startMonth;
  let isGrowing = true;
  while (isGrowing) {
    isGrowing = false;
    const after = getMonthAfter(last, 1);
    const before = getMonthAfter(first, -1);
    if (isWinterMonth(after) && isRoomForWinter(after)) {
      seasons[after] = "winter";
      last = after;
      isGrowing = true;
    }
    if (isWinterMonth(before) && isRoomForWinter(before)) {
      seasons[before] = "winter";
      first = before;
      isGrowing = true;
    }
  }
}

// Returns the season of each month, from 0 (January) to 11 (December), for the mean temperature of each
// month in degrees C and the mean snow days of each month (see SNOW_DAY_FROM_CM). Where snow falls on
// SNOW_DAYS_FOR_WINTER days of a month or more, that month is winter. Without snow days (null, a test
// climate), only a cold winter counts: the coldest month must be below SNOW_WINTER_BELOW. It also works
// south of the equator, because it follows the temperature.
export function pickSeasonOfEachMonth(monthTemperatures, monthSnowDays = null) {
  const warmest = Math.max(...monthTemperatures);
  const coldest = Math.min(...monthTemperatures);
  if (warmest < FROST_BELOW) {
    return new Array(12).fill("winter");
  }
  if (coldest >= SUMMER_FROM) {
    return new Array(12).fill("summer");
  }

  const seasons = new Array(12).fill(null);
  markSeason(
    seasons,
    monthTemperatures,
    findCoreStart(monthTemperatures, 1),
    "summer",
    (temperature) => temperature >= SUMMER_FROM,
  );
  if (monthSnowDays !== null) {
    markSnowWinter(seasons, monthTemperatures, monthSnowDays);
  } else {
    // Winter needs room for its 3 months and one month of spring and autumn around it.
    const freeMonths = seasons.filter((name) => name === null).length;
    if (coldest < SNOW_WINTER_BELOW && freeMonths >= SEASON_CORE_MONTHS + 2) {
      markSeason(
        seasons,
        monthTemperatures,
        findCoreStart(monthTemperatures, -1),
        "winter",
        (temperature) => temperature < FROST_BELOW,
      );
    }
  }
  fillSpringAndAutumn(seasons, monthTemperatures);
  return seasons;
}

// The middle month of a season in seasons (the season of each month), or null when the season is not
// there or lasts all year. A season can run over the new year, like a winter from November to March.
export function getMiddleMonthOf(seasons, season) {
  const firstMonth = seasons.findIndex(
    (name, month) => name === season && seasons[getMonthAfter(month, -1)] !== season,
  );
  if (firstMonth === -1) {
    return null;
  }
  let length = 0;
  while (length < 12 && seasons[getMonthAfter(firstMonth, length)] === season) {
    length += 1;
  }
  return getMonthAfter(firstMonth, Math.floor(length / 2));
}

// True when the weather kind (see WEATHER_LOOKS in weather.js) can happen with these month means and
// snow days. Snow needs snow days now and then, or without snow data (null) a cool winter. Rain and
// storms need a month that thaws, so a place that never thaws, like inner Antarctica, gets only snow.
// Hail needs a warm month (HAIL_WARMEST_FROM).
// Clear, cloudy, overcast and fog happen everywhere. month: from 0. Snow must fall in this month. Without it, in any month.
export function isWeatherPossibleWith(monthTemperatures, kind, monthSnowDays = null, month = null) {
  if (kind === "snow" && month !== null) {
    const snowDays = monthSnowDays === null ? null : [monthSnowDays[month]];
    return isWeatherPossibleWith([monthTemperatures[month]], kind, snowDays);
  }
  const warmest = Math.max(...monthTemperatures);
  const coldest = Math.min(...monthTemperatures);
  if (kind === "snow" && monthSnowDays !== null) {
    const snowDaysPerYear = monthSnowDays.reduce((sum, days) => sum + days, 0);
    if (snowDaysPerYear >= SNOW_POSSIBLE_DAYS_PER_YEAR) {
      return true;
    }
    return false;
  }
  if (kind === "snow") {
    if (coldest < SNOW_POSSIBLE_BELOW) {
      return true;
    }
    return false;
  }
  if (kind === "hail") {
    if (warmest >= HAIL_WARMEST_FROM) {
      return true;
    }
    return false;
  }
  if (kind === "rain" || kind === "storm") {
    if (warmest >= FROST_BELOW) {
      return true;
    }
    return false;
  }
  return true;
}

// How much of the sky clouds cover on a usual day of a month without rain, from 0 to 1. temperature: the mean of the month. rain:
// its rain in mm. More in a wet month, and more in a cold one, where low clouds lie for days. It never closes the sky, because
// nobody knows if it does.
export function getUsualClouds(temperature, rain) {
  const wet = Math.min(1, Math.max(0, (rain - 5) / 95));
  const cold = Math.min(1, Math.max(0, (12 - temperature) / 10));
  return 0.06 + 0.3 * wet + 0.2 * cold * Math.min(1, rain / 20);
}

// True when a winter with these month means is mild (see MILD_WINTER_ABOVE).
export function isMildWinterWith(monthTemperatures) {
  if (Math.min(...monthTemperatures) > MILD_WINTER_ABOVE) {
    return true;
  }
  return false;
}

// True when a rainforest grows with these month means and month rain in mm (see RAINFOREST_COLDEST_FROM).
// False when the rain is not known (null).
export function isRainforestWith(monthTemperatures, monthRain) {
  if (monthRain === null || Math.min(...monthTemperatures) < RAINFOREST_COLDEST_FROM) {
    return false;
  }
  const driest = Math.min(...monthRain);
  const yearRain = monthRain.reduce((sum, rain) => sum + rain, 0);
  if (driest >= RAINFOREST_DRIEST_MM || driest >= 100 - yearRain / 25) {
    return true;
  }
  return false;
}

// The rain of the monthCount months from coreStart (see findCoreStart).
function getCoreRain(monthRain, coreStart, monthCount = SEASON_CORE_MONTHS) {
  const coreRain = [];
  for (let step = 0; step < monthCount; step++) {
    coreRain.push(monthRain[getMonthAfter(coreStart, step)]);
  }
  return coreRain;
}

// True when the summer is dry (see DRY_SUMMER_BELOW_MM), with these month means and month rain in mm.
// Summer and winter are the 3 warmest and the 3 coldest months in a row: a simpler rule than
// Köppen's, which compares the warm and the cold half of the year. False when the rain is not known
// (null).
export function hasDrySummer(monthTemperatures, monthRain) {
  if (monthRain === null) {
    return false;
  }
  const summerRain = getCoreRain(monthRain, findCoreStart(monthTemperatures, 1));
  const winterRain = getCoreRain(monthRain, findCoreStart(monthTemperatures, -1));
  const driestSummer = Math.min(...summerRain);
  if (driestSummer < DRY_SUMMER_BELOW_MM && driestSummer < Math.max(...winterRain) / 3) {
    return true;
  }
  return false;
}

// The trees on the summer beach with these month means and month rain in mm (or null): "palms" in a
// warm place (see PALMS_COLDEST_FROM), "stonePines" on a coast with a mild winter and a hot, dry
// summer, like Istanbul (see HOT_SUMMER_FROM), "leafyTrees" where the winter is mild (see
// MILD_WINTER_ABOVE), like London, and "birch" where the winter is cold, like Oslo.
export function getBeachTreesWith(monthTemperatures, monthRain = null) {
  const coldest = Math.min(...monthTemperatures);
  if (coldest >= PALMS_COLDEST_FROM) {
    return "palms";
  }
  if (coldest <= MILD_WINTER_ABOVE) {
    return "birch";
  }
  if (
    Math.max(...monthTemperatures) >= HOT_SUMMER_FROM &&
    hasDrySummer(monthTemperatures, monthRain)
  ) {
    return "stonePines";
  }
  return "leafyTrees";
}

// True where coconut palms grow by the sea: every month is warm (see COCONUTS_COLDEST_FROM).
export function hasCoconutPalmsWith(monthTemperatures) {
  return Math.min(...monthTemperatures) >= COCONUTS_COLDEST_FROM;
}

// The mean of the 12 month means, in degrees C.
function getYearMean(monthTemperatures) {
  return monthTemperatures.reduce((sum, temperature) => sum + temperature, 0) / 12;
}

// The rain limit of Köppen's dry climates, in mm a year (see DRY_MM_PER_DEGREE). The warm half of the
// year is the 6 warmest months in a row, so it works south of the equator too.
function getDryLimitMm(monthTemperatures, monthRain) {
  const yearRain = monthRain.reduce((sum, rain) => sum + rain, 0);
  const warmHalfStart = findCoreStart(monthTemperatures, 1, HALF_YEAR_MONTHS);
  const warmHalfRain = getCoreRain(monthRain, warmHalfStart, HALF_YEAR_MONTHS).reduce(
    (sum, rain) => sum + rain,
    0,
  );
  const limit = DRY_MM_PER_DEGREE * getYearMean(monthTemperatures);
  if (warmHalfRain >= WARM_HALF_RAIN_SHARE * yearRain) {
    return limit + DRY_MM_WARM_RAIN;
  }
  if (warmHalfRain > (1 - WARM_HALF_RAIN_SHARE) * yearRain) {
    return limit + DRY_MM_SPREAD_RAIN;
  }
  return limit;
}

// True when these month means and month rain in mm make a hot desert (Köppen's BWh, see
// HOT_DESERT_FROM): a mean of 18 °C or more, and less rain in the year than half the dry limit.
// Cairo (16 mm, 23 °C) and Phoenix (256 mm, 24 °C) are hot deserts. False when the rain is not known
// (null).
export function isHotDesertWith(monthTemperatures, monthRain) {
  if (monthRain === null || getYearMean(monthTemperatures) < HOT_DESERT_FROM) {
    return false;
  }
  const yearRain = monthRain.reduce((sum, rain) => sum + rain, 0);
  if (yearRain < getDryLimitMm(monthTemperatures, monthRain) / 2) {
    return true;
  }
  return false;
}

// True when these month means and month rain in mm give a Mediterranean summer, with dry gold grass and
// olive trees (Köppen's Csa): a mild winter (see MILD_WINTER_ABOVE) that is not tropical (see
// RAINFOREST_COLDEST_FROM), a hot summer (see HOT_SUMMER_FROM) and a dry summer (see hasDrySummer).
// Not in a hot desert. Rome, Athens, Istanbul, Los Angeles and Perth have it. Seattle has a dry summer
// too, but a cool one. False when the rain is not known (null).
export function isMediterraneanWith(monthTemperatures, monthRain) {
  const coldest = Math.min(...monthTemperatures);
  if (coldest <= MILD_WINTER_ABOVE || coldest >= RAINFOREST_COLDEST_FROM) {
    return false;
  }
  if (Math.max(...monthTemperatures) < HOT_SUMMER_FROM) {
    return false;
  }
  if (
    !hasDrySummer(monthTemperatures, monthRain) ||
    isHotDesertWith(monthTemperatures, monthRain)
  ) {
    return false;
  }
  return true;
}

// The savanna is grass with single trees: warm all year, with rain enough for tall grass in some months, and some months
// with almost none. Its animals and its flat acacias are those of Africa south of the Sahara, so it is only there: a box
// in degrees, without Arabia and Madagascar.
const SAVANNA_LANDS = { south: -27, north: 18, west: -18, east: 52 };
const SAVANNA_COLDEST_FROM = 13;
const SAVANNA_WARMEST_FROM = 19.5;
const SAVANNA_WETTEST_MM = 80;
const SAVANNA_DRY_MONTH_MM = 45;
const SAVANNA_DRY_MONTHS = 2;

function isInBox({ latitude, longitude }, { south, north, west, east }) {
  if (latitude < south || latitude > north || longitude < west || longitude > east) {
    return false;
  }
  return true;
}

// True when these month means and month rain in mm make an African savanna at a place, like Nairobi, Niamey or Harare.
// False when the rain is not known (null).
export function isSavannaWith(monthTemperatures, monthRain, place) {
  const isArabia = place.latitude > 12.4 && place.longitude > 42.4;
  const isMadagascar = place.latitude < -11.8 && place.longitude > 43;
  if (monthRain === null || !isInBox(place, SAVANNA_LANDS) || isArabia || isMadagascar) {
    return false;
  }
  const dryMonths = monthRain.filter((rain) => rain < SAVANNA_DRY_MONTH_MM).length;
  return (
    Math.min(...monthTemperatures) >= SAVANNA_COLDEST_FROM &&
    Math.max(...monthTemperatures) >= SAVANNA_WARMEST_FROM &&
    Math.max(...monthRain) >= SAVANNA_WETTEST_MM &&
    dryMonths >= SAVANNA_DRY_MONTHS &&
    !isRainforestWith(monthTemperatures, monthRain)
  );
}

// Rice on steps grows in the monsoon lands of Asia, where it is warm all year and wet enough to flood the fields. The
// palms and bananas of the painted view need a warm winter: Sapa and Pokhara have steps too, but no palms.
const RICE_LANDS = { south: -11, north: 29, west: 72, east: 130 };
const RICE_COLDEST_FROM = 16.5;
const RICE_YEAR_MM = 1100;

export function isRiceLandWith(monthTemperatures, monthRain, place) {
  if (monthRain === null || !isInBox(place, RICE_LANDS)) {
    return false;
  }
  const yearRain = monthRain.reduce((sum, rain) => sum + rain, 0);
  return Math.min(...monthTemperatures) >= RICE_COLDEST_FROM && yearRain >= RICE_YEAR_MM;
}

// Olives and cypresses grow all around the Mediterranean Sea, also where the summer has a bit more rain than Köppen's dry
// summer allows, like in Siena, Barcelona or Lisbon: a box in degrees, without the green Atlantic coast, the plain of the
// Po (too cold in winter) and the Black Sea.
const OLIVE_LANDS = { south: 30, north: 44.1, west: -10, east: 37 };
const OLIVE_COLDEST_FROM = 4.5;
const OLIVE_WARMEST_FROM = 21;
// The driest summer month has less than this share of the rain of the wettest month.
const OLIVE_SUMMER_RAIN = 0.6;

// True when these month means and month rain in mm make dry hills with olive trees at a place, like around Izmir, Athens or
// Siena, and at every place with a Mediterranean summer. False when the rain is not known (null).
export function isOliveLandWith(monthTemperatures, monthRain, place) {
  if (isMediterraneanWith(monthTemperatures, monthRain)) {
    return true;
  }
  if (monthRain === null || !isInBox(place, OLIVE_LANDS)) {
    return false;
  }
  const summerRain = getCoreRain(monthRain, findCoreStart(monthTemperatures, 1));
  return (
    Math.min(...monthTemperatures) >= OLIVE_COLDEST_FROM &&
    Math.max(...monthTemperatures) >= OLIVE_WARMEST_FROM &&
    Math.min(...summerRain) < OLIVE_SUMMER_RAIN * Math.max(...monthRain)
  );
}

// The steppe is dry grass land with cold winters and hardly a tree: the plateau of Anatolia, the plains from Ukraine to
// Mongolia, and the high plains east of the Rocky Mountains. It gets less rain than STEPPE_RAIN times the limit of the dry
// climates. From the Caspian Sea to Mongolia the limit is wider, because the climate grid has too much rain there: Astana
// lies in the middle of the steppe. A place with a really wet summer month has trees and fields instead, like Beijing.
const STEPPE_RAIN = 1.65;
const STEPPE_COLDEST_UNDER = 4.5;
const STEPPE_WARMEST_FROM = 15;
const STEPPE_WETTEST_UNDER_MM = 120;
const INNER_ASIA = { south: 34, north: 56, west: 46, east: 121 };
const INNER_ASIA_RAIN = 2.05;
const INNER_ASIA_COLDEST_UNDER = 7;

// True when these month means and month rain in mm make a steppe at a place, like Ankara, Konya, Astana or Ulaanbaatar.
// False when the rain is not known (null).
export function isSteppeWith(monthTemperatures, monthRain, place) {
  if (monthRain === null || isHotDesertWith(monthTemperatures, monthRain)) {
    return false;
  }
  const isInnerAsia = isInBox(place, INNER_ASIA);
  const yearRain = monthRain.reduce((sum, rain) => sum + rain, 0);
  const mostRain = isInnerAsia ? INNER_ASIA_RAIN : STEPPE_RAIN;
  const coldestUnder = isInnerAsia ? INNER_ASIA_COLDEST_UNDER : STEPPE_COLDEST_UNDER;
  return (
    Math.min(...monthTemperatures) < coldestUnder &&
    Math.max(...monthTemperatures) >= STEPPE_WARMEST_FROM &&
    Math.max(...monthRain) < STEPPE_WETTEST_UNDER_MM &&
    yearRain < mostRain * getDryLimitMm(monthTemperatures, monthRain)
  );
}

// The high dry land lies over the last tree: the Andes from Colombia to the Puna, and Tibet with Ladakh and the Pamirs. Each
// one is a box in degrees, and from this height on, in meters, the land is bare grass and stones.
const HIGH_LANDS = [
  { south: -28, north: 8, west: -80, east: -64 },
  { south: 27, north: 40, west: 66, east: 104 },
];
const HIGH_FROM_M = 2200;
// The cold deserts at the foot of those mountains, around the Taklamakan, like Kashgar: as bare as the passes over them. They
// get less rain than this share of the limit of the dry climates. The grass land north of them is the steppe.
const COLD_DESERT = { south: 35, north: 43.5, west: 73, east: 95.5 };
const COLD_DESERT_RAIN = 0.6;

// True when these month means, month rain in mm and height make the high dry land at a place, like La Paz, Cusco, Lhasa, Leh or
// Kashgar. place: { latitude, longitude, heightM }.
export function isHighLandWith(monthTemperatures, monthRain, place) {
  if (place.heightM >= HIGH_FROM_M && HIGH_LANDS.some((box) => isInBox(place, box))) {
    return true;
  }
  if (monthRain === null || !isInBox(place, COLD_DESERT)) {
    return false;
  }
  const yearRain = monthRain.reduce((sum, rain) => sum + rain, 0);
  return yearRain < COLD_DESERT_RAIN * getDryLimitMm(monthTemperatures, monthRain);
}

// The tundra lies north of the last tree, and the bare coasts of the south have the same frost: the ground stays frozen
// under a short, cool summer. The warmest month is under TUNDRA_WARMEST_UNDER, or a bit warmer where the year is very cold,
// like in Norilsk. High mountains have such months too, so it is only this far from the equator, in degrees.
const TUNDRA_LATITUDE = 50;
const TUNDRA_WARMEST_UNDER = 12.6;
const TUNDRA_YEAR_UNDER = 1;
const COLD_TUNDRA_WARMEST_UNDER = 15.3;
const COLD_TUNDRA_YEAR_UNDER = -4;

// True when these month means make tundra or ice at a place, like Nuuk, Longyearbyen, Utqiagvik or McMurdo.
export function isTundraWith(monthTemperatures, monthRain, place) {
  if (Math.abs(place.latitude) < TUNDRA_LATITUDE) {
    return false;
  }
  const warmest = Math.max(...monthTemperatures);
  const year = getYearMean(monthTemperatures);
  return (
    (warmest < TUNDRA_WARMEST_UNDER && year < TUNDRA_YEAR_UNDER) ||
    (warmest < COLD_TUNDRA_WARMEST_UNDER && year < COLD_TUNDRA_YEAR_UNDER)
  );
}

// A forest of old oaks with moss and ferns, like in Norway, Germany or Japan: warm enough in summer, not hot all year,
// not the cold taiga with its thin spruces, and with rain enough for big trees.
const LEAFY_WARMEST_FROM = 14;
const LEAFY_COLDEST_UNDER = 12;
const LEAFY_YEAR_FROM = 3;

// True when these month means and month rain in mm make a leafy forest. Not on the dry hills of a Mediterranean place.
// False when the rain is not known (null).
export function isLeafyForestWith(monthTemperatures, monthRain) {
  if (monthRain === null || isMediterraneanWith(monthTemperatures, monthRain)) {
    return false;
  }
  const yearRain = monthRain.reduce((sum, rain) => sum + rain, 0);
  return (
    Math.max(...monthTemperatures) >= LEAFY_WARMEST_FROM &&
    Math.min(...monthTemperatures) < LEAFY_COLDEST_UNDER &&
    getYearMean(monthTemperatures) >= LEAFY_YEAR_FROM &&
    yearRain >= getDryLimitMm(monthTemperatures, monthRain)
  );
}

// A coast with cool summers, like Norway, Scotland, Alaska or the south of New Zealand: heather, low pines and wooden
// boathouses fit there. A warm steep coast, like Amalfi or Hong Kong, looks different. So does a coast of ice.
const COOL_WARMEST = { from: 7, under: 19 };

export function hasCoolSummerWith(monthTemperatures) {
  const warmest = Math.max(...monthTemperatures);
  return warmest >= COOL_WARMEST.from && warmest < COOL_WARMEST.under;
}
