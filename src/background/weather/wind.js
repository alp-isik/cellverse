// The wind: the real wind speed, or the wind of the test weather. Pines sway harder, clouds drift
// faster, falling leaves and petals blow further, and rain slants more.

import { WEATHER_LOOKS, getTestWeatherKind, weather } from "./weather.js";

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

// How strong the wind moves things: 1 in calm or light wind, up to MAX_WIND_STRENGTH in a storm.
export function getWindStrength() {
  const extraSpeed = Math.max(0, getWindSpeed() - CALM_WIND_SPEED);
  const extraShare = Math.min(1, extraSpeed / STORM_WIND_EXTRA);
  return 1 + extraShare * (MAX_WIND_STRENGTH - 1);
}
