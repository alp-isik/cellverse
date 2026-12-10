// The wind: the real wind speed, or the wind of the test weather. Pines sway harder, clouds drift
// faster, falling leaves and petals blow further, and rain slants more.

import { WEATHER_LOOKS, getTestWeatherKind, getWeatherLook, weather } from "./weather.js";

// Up to this speed in km/h, the scene looks as it always did. Above it, things move more.
const CALM_WIND_SPEED = 10;
// At this much more than CALM_WIND_SPEED, the wind is at its strongest.
const STORM_WIND_EXTRA = 30;
const MAX_WIND_STRENGTH = 2.5;

// The wind speed in km/h: from the test weather (?weather=), or the real one.
export function getWindSpeed() {
  const testKind = getTestWeatherKind();
  if (testKind !== null) {
    return WEATHER_LOOKS[testKind].wind;
  }
  return weather.windSpeed;
}

// From this wind strength, the wind counts as strong: the leafy trees sway (see trees.js).
const STRONG_WIND_STRENGTH = 1.25;

export function isStrongWind() {
  if (getWindStrength() >= STRONG_WIND_STRENGTH) {
    return true;
  }
  return false;
}

// How strong the wind moves things: 1 in calm or light wind, up to MAX_WIND_STRENGTH in a storm.
export function getWindStrength() {
  const extraSpeed = Math.max(0, getWindSpeed() - CALM_WIND_SPEED);
  const extraShare = Math.min(1, extraSpeed / STORM_WIND_EXTRA);
  return 1 + extraShare * (MAX_WIND_STRENGTH - 1);
}

// From this wind speed in km/h, the weather is too stormy to be out.
const STORMY_WIND_SPEED = 40;

// True in a thunderstorm or a wind of STORMY_WIND_SPEED or more: the boat stays at its dock, and the
// people and the animals stay home (see people.js and the files in life/).
export function isTooStormyToBeOut() {
  if (getWeatherLook().thunder || getWindSpeed() >= STORMY_WIND_SPEED) {
    return true;
  }
  return false;
}
