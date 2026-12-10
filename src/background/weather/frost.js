// Frost on the grass of the mild winter (see mild-winter.js). On a clear, cold night the grass gets a
// thin white layer of ice crystals, and the morning sun melts it. Clouds keep the ground warm, so an
// overcast night has no frost, and rain or snow has none either.

import { getCurrentHour, getPageTime } from "../../core/time.js";
import { mixColors } from "../drawing/colors.js";
import { getShownTemperature, getWeatherLook } from "./weather.js";

// The grass turns toward this white, at most MOST_FROST of the way.
const FROST_COLOR = "#e6eef8";
const MOST_FROST = 0.45;
// The air 2 m up can be a few degrees warmer than the grass, so frost forms up to this temperature, in
// degrees C. Warmer than this, it does not.
const FROST_UP_TO = 3;
// The hours of the frost: it forms in the evening and is full through the night, and the sun melts it
// in the morning.
const FROST_FORMS_FROM = 17;
const FROST_FULL_FROM = 20;
const FROST_MELTS_FROM = 8;
const FROST_GONE_AT = 11;

// How white the grass is from frost, from 0 to 1, for an hour of the day, a weather look (see
// WEATHER_LOOKS in weather.js) and the temperature (null while it is not known). In tenths, so the
// cached land is drawn again only a few times.
export function getFrostShareAt(hour, weatherLook, temperature) {
  if (weatherLook.rain > 0 || weatherLook.snow > 0 || weatherLook.cloudCover >= 0.8) {
    return 0;
  }
  if (temperature !== null && temperature > FROST_UP_TO) {
    return 0;
  }

  let share = 0;
  if (hour >= FROST_FULL_FROM || hour < FROST_MELTS_FROM) {
    share = 1;
  } else if (hour < FROST_GONE_AT) {
    share = (FROST_GONE_AT - hour) / (FROST_GONE_AT - FROST_MELTS_FROM);
  } else if (hour >= FROST_FORMS_FROM) {
    share = (hour - FROST_FORMS_FROM) / (FROST_FULL_FROM - FROST_FORMS_FROM);
  }
  // A few clouds keep some of the warmth in, so there is less frost.
  share = share * (1 - weatherLook.cloudCover);
  return Math.round(share * 10) / 10;
}

// A copy of a scene's colors with its grass colors (frostColorNames in scenes.js) turned toward white
// by the frost, and frostShare for the white sparkles on the grass. Without frost, the colors themselves.
export function addFrost(colors, frostColorNames) {
  if (frostColorNames === undefined) {
    return colors;
  }
  const share = getFrostShareAt(
    getCurrentHour(getPageTime()),
    getWeatherLook(),
    getShownTemperature(),
  );
  if (share === 0) {
    return colors;
  }
  const frostyColors = { ...colors, frostShare: share };
  for (const name of frostColorNames) {
    const value = colors[name];
    if (Array.isArray(value)) {
      frostyColors[name] = value.map((color) => mixColors(color, FROST_COLOR, share * MOST_FROST));
    } else {
      frostyColors[name] = mixColors(value, FROST_COLOR, share * MOST_FROST);
    }
  }
  return frostyColors;
}
