// Is what a painting shows really there? A lake under snowy mountains is not true in Bangkok, and a dune not in Lima. A
// place whose view does not fit shows its real sky over a dark horizon, until it has a painting of its own.

import { getMonthRainAt, getMonthTemperaturesAt } from "../place/climate.js";
import { getOpenSeaAt } from "../place/waves.js";

// Rain in mm a year, temperatures as month means in degrees C, relief as the highest minus the lowest point within about
// 9 km, in m.

// The lake park has spruces, and mountains that are white in winter: hills where the frost stays, or high mountains.
const SPRUCE_COLDEST_UNDER = 8;
const FROST_UNDER = -1;
const HILLS_RELIEF = 300;
const HIGH_MOUNTAINS = 900;
// So much rain in a cool land falls where the clouds climb up mountains, also when they stand farther away, like in Seattle.
const MOUNTAIN_RAIN = 1300;
const COOL_SUMMER_UNDER = 21;

function hasSpruceMountains({ coldest, warmest, rain, land }) {
  if (coldest >= SPRUCE_COLDEST_UNDER) {
    return false;
  }
  if (rain >= MOUNTAIN_RAIN && warmest < COOL_SUMMER_UNDER) {
    return true;
  }
  const isHigh = coldest < FROST_UNDER || land.heightM + land.reliefM >= HIGH_MOUNTAINS;
  return land.reliefM >= HILLS_RELIEF && isHigh;
}

// Dunes and date palms: not by the sea, and not in the deserts of America with their red rock and cactus.
const DESERT_SEA_KM = 10;
const AMERICA_WEST_OF = -30;

function hasDunes({ longitude, land }) {
  return longitude > AMERICA_WEST_OF && !(land.seaKm < DESERT_SEA_KM);
}

// Villages of stone between olive trees stand around the Mediterranean Sea, where some rain falls.
const OLIVE_VILLAGES = { south: 30, north: 46, west: -10, east: 37 };
const OLIVE_RAIN = 320;

function hasOliveVillages({ latitude, longitude, rain }) {
  const { south, north, west, east } = OLIVE_VILLAGES;
  const isThere = latitude > south && latitude < north && longitude > west && longitude < east;
  return isThere && rain >= OLIVE_RAIN;
}

// A fjord is a long arm of the sea with land around it and a cold winter. A coast with the ocean before it is none.
const FJORD_COLDEST_UNDER = 6;
const FJORD_OPEN_SEA_UNDER = 0.6;

const isInFjord = ({ coldest, openSea }) =>
  coldest < FJORD_COLDEST_UNDER && openSea < FJORD_OPEN_SEA_UNDER;

// More rain than this makes a forest or green hills, and no plain with single acacias.
const SAVANNA_RAIN_UNDER = 1000;

// The rainforest view shows a big river. A big city in the jungle with no river before it looks different.
const hasJungleRiver = ({ waterKind, isCity }) => !isCity || waterKind !== "none";

// The high land is bare because it is cold or dry. A mild one with rain is green, with trees and fields.
const HIGH_TREES = { coldest: 11.5, rain: 600 };

const isBareHighLand = ({ coldest, rain }) =>
  coldest < HIGH_TREES.coldest || rain < HIGH_TREES.rain;

const FITS = {
  lake: hasSpruceMountains,
  desert: hasDunes,
  hills: hasOliveVillages,
  fjord: isInFjord,
  savanna: ({ rain }) => rain < SAVANNA_RAIN_UNDER,
  rainforest: hasJungleRiver,
  highland: isBareHighLand,
};

// True when the land of a view is there, or while it is not known. viewId: the view that the rules of painted-scenes.js pick.
// place: { latitude, longitude }. land, waterKind: see place/land.js. isCity: a big one.
export function isLandThere(viewId, { latitude, longitude }, { land, waterKind, isCity }) {
  const temperatures = getMonthTemperaturesAt(latitude, longitude);
  const monthRain = getMonthRainAt(latitude, longitude);
  const openSea = getOpenSeaAt(latitude, longitude);
  const isKnown = land !== null && temperatures !== null && monthRain !== null && openSea !== null;
  if (!isKnown || !Object.hasOwn(FITS, viewId)) {
    return true;
  }
  return FITS[viewId]({
    latitude,
    longitude,
    land,
    waterKind,
    isCity,
    openSea,
    coldest: Math.min(...temperatures),
    warmest: Math.max(...temperatures),
    rain: monthRain.reduce((sum, one) => sum + one, 0),
  });
}
