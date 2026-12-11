// The climate of a place from the offline climate grid: the mean temperature, the snow days and the
// rain of each month, from ERA5 (2010-2019). The values come from small files next to the page
// (public/climate/), one for each block of 10 x 10 degrees with land, built once by
// tools/climate/build-climate.py. So the page asks no outside service for the climate.
// Each file is a greyscale PNG of 41 x 2009 pixels: 49 layers of the 41 x 41 ERA5 points of the block,
// 0.25 degrees apart, both edges included. Row 0 of a layer is the north edge. The layers and their
// steps are in tools/climate/README.md.

import { getBlockName, getGridLandAt } from "./land.js";
import { readGreyPngBytes } from "../core/grey-png.js";

const BLOCK_DEGREES = 10;
const POINT_DEGREES = 0.25;
const POINTS_PER_SIDE = BLOCK_DEGREES / POINT_DEGREES + 1;
const POINTS_PER_LAYER = POINTS_PER_SIDE * POINTS_PER_SIDE;
// The first layer of each value. The temperature has 2 bytes for each month: the high bytes come
// first, then the low bytes.
const TEMPERATURE_HIGH_LAYER = 0;
const TEMPERATURE_LOW_LAYER = 12;
const SNOW_DAYS_LAYER = 24;
const RAIN_LAYER = 36;
const HEIGHT_LAYER = 48;
// The temperature is kept in tenths of a degree C plus TEMPERATURE_OFFSET, the snow days in tenths of
// a day, the rain in steps of RAIN_STEP_MM, and the height of the ERA5 point in steps of HEIGHT_STEP_M.
const TENTHS = 10;
const TEMPERATURE_OFFSET = 100;
const RAIN_STEP_MM = 4;
const HEIGHT_STEP_M = 25;
// The air gets this much colder for each m up, in degrees C: 0.65 °C for each 100 m (the standard
// lapse rate).
const COOLING_PER_M = 0.0065;
// Snow falls on the days of a month that are colder than 0 °C. The daily means of a month spread
// around the month mean (a logistic spread with this scale, in degrees C, about a 3.6 °C standard
// deviation). So the share of snowy days drops as a month gets warmer, and a place below its ERA5
// point, which is warmer, gets fewer snow days than the point. The scale fits the snow days the page got
// from Open-Meteo for Istanbul (see docs/climate-study.md).
const SNOW_DAY_SPREAD = 2;
// After a failed request, the file is asked again after this many seconds.
const RETRY_SECONDS = 60;

// The answer for a block with no file: the page then asks Open-Meteo (see climate.js).
export const NO_TILE = "no tile";

// The bytes of each file, by its block name: NO_TILE, "asking" while the request runs, or the time of a
// failed request.
const tileByName = {};

// The row and column of the ERA5 point nearest to the place, in the file of its block. Row 0 is the
// north edge. A place next to the edge gets the point on the edge, which both blocks have.
export function getNearestPoint(latitude, longitude) {
  const south = Math.floor(latitude / BLOCK_DEGREES) * BLOCK_DEGREES;
  const west = Math.floor(longitude / BLOCK_DEGREES) * BLOCK_DEGREES;
  const row = Math.round((south + BLOCK_DEGREES - latitude) / POINT_DEGREES);
  const column = Math.round((longitude - west) / POINT_DEGREES);
  return { row, column };
}

// The values of one point from the bytes of its file: { monthTemperatures, monthSnowDays, monthRain,
// heightM }. The temperatures are those of the ERA5 point, at its own height.
export function readClimatePoint(bytes, row, column) {
  const point = row * POINTS_PER_SIDE + column;
  const getByte = (layer) => bytes[layer * POINTS_PER_LAYER + point];
  const months = [...Array(12).keys()];
  return {
    monthTemperatures: months.map((month) => {
      const tenths =
        getByte(TEMPERATURE_HIGH_LAYER + month) * 256 + getByte(TEMPERATURE_LOW_LAYER + month);
      return tenths / TENTHS - TEMPERATURE_OFFSET;
    }),
    monthSnowDays: months.map((month) => getByte(SNOW_DAYS_LAYER + month) / TENTHS),
    monthRain: months.map((month) => getByte(RAIN_LAYER + month) * RAIN_STEP_MM),
    heightM: getByte(HEIGHT_LAYER) * HEIGHT_STEP_M,
  };
}

// The temperature at the place from the temperature of its ERA5 point: warmer where the place lies
// lower than the point, colder where it lies higher.
export function correctForHeight(temperature, pointHeightM, placeHeightM) {
  return temperature - COOLING_PER_M * (placeHeightM - pointHeightM);
}

// The share of the days of a month that are colder than 0 °C, for the mean temperature of the month.
function getShareOfFreezingDays(monthTemperature) {
  return 1 / (1 + Math.exp(monthTemperature / SNOW_DAY_SPREAD));
}

// The snow days at the place from the snow days of its ERA5 point: fewer where the place is warmer than
// the point, by the share of freezing days (see SNOW_DAY_SPREAD). A place colder than its point keeps
// the point's snow days: the snowfall of the point is all the snow there is to share out.
export function correctSnowDaysForHeight(snowDays, pointTemperature, placeTemperature) {
  const share = getShareOfFreezingDays(placeTemperature) / getShareOfFreezingDays(pointTemperature);
  return snowDays * Math.min(share, 1);
}

// The climate at a place placeHeightM high, from the values of its ERA5 point (see readClimatePoint):
// { monthTemperatures, monthSnowDays, monthRain }.
export function getClimateAtHeight(point, placeHeightM) {
  const monthTemperatures = point.monthTemperatures.map((temperature) =>
    correctForHeight(temperature, point.heightM, placeHeightM),
  );
  const monthSnowDays = point.monthSnowDays.map((snowDays, month) =>
    correctSnowDaysForHeight(snowDays, point.monthTemperatures[month], monthTemperatures[month]),
  );
  return { monthTemperatures, monthSnowDays, monthRain: point.monthRain };
}

async function askForTile(name) {
  tileByName[name] = "asking";
  try {
    const response = await fetch("climate/" + name + ".png");
    if (response.status === 404) {
      tileByName[name] = NO_TILE;
      return;
    }
    if (!response.ok) {
      tileByName[name] = Date.now();
      return;
    }
    tileByName[name] = await readGreyPngBytes(response);
  } catch {
    // No network, or a broken file. The page asks again soon.
    tileByName[name] = Date.now();
  }
}

// The bytes of the file of a block, NO_TILE, or null while it is not read. The first call starts the
// request.
function getTile(name) {
  const tile = tileByName[name];
  if (tile === NO_TILE || tile instanceof Uint8Array) {
    return tile;
  }
  const isFailedLongAgo = typeof tile === "number" && Date.now() - tile > RETRY_SECONDS * 1000;
  if (tile === undefined || isFailedLongAgo) {
    askForTile(name);
  }
  return null;
}

// Returns the climate of the place: { monthTemperatures, monthSnowDays, monthRain }, with the
// temperatures and the snow days at the height of the place (from the land grid, see land.js). NO_TILE
// where the grid has no file, or null while the file or the land is not read.
export function getGridClimateAt(latitude, longitude) {
  const tile = getTile(getBlockName(latitude, longitude));
  if (tile === null || tile === NO_TILE) {
    return tile;
  }
  const land = getGridLandAt(latitude, longitude);
  if (land === null) {
    return null;
  }
  const { row, column } = getNearestPoint(latitude, longitude);
  return getClimateAtHeight(readClimatePoint(tile, row, column), land.heightM);
}
