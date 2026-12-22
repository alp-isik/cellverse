// The wind: the real wind speed, or the wind of the test weather. In a strong wind, what moves in a picture moves more, and the
// clouds drift faster.

import { getTestValue } from "../../core/test-values.js";
import { getTestWeatherKind, getWeatherLook, weather } from "./weather.js";

// A light breeze in km/h: the normal wind. Above it things move more, and under it less.
const CALM_WIND_SPEED = 10;
// With no wind at the ground there is still some higher up, so the clouds never stand still.
const LEAST_WIND_STRENGTH = 0.3;
// At this much more than CALM_WIND_SPEED, the wind is at its strongest.
const STORM_WIND_EXTRA = 30;
const MAX_WIND_STRENGTH = 2.5;

// The wind speed in km/h: from ?wind=, from the test weather (?weather=), or the real one.
export function getWindSpeed() {
  const testSpeed = Number.parseFloat(getTestValue("wind"));
  if (testSpeed >= 0 && Number.isFinite(testSpeed)) {
    return testSpeed;
  }
  if (getTestWeatherKind() !== null) {
    return getWeatherLook().wind;
  }
  return weather.windSpeed;
}

// The direction that the wind comes from, in degrees: from ?windfrom=, or the real one. null while it is not known.
function getWindFrom() {
  const testDirection = Number.parseFloat(getTestValue("windfrom"));
  if (Number.isFinite(testDirection)) {
    return testDirection;
  }
  return getTestWeatherKind() === null ? weather.windFrom : null;
}

// Where the wind blows to in the picture: { across: 1 is to the right and -1 to the left, away: 1 is away from us and -1
// toward us }. lookTo: the direction that we look to, in degrees (180 is the south). While the direction of the wind is not
// known, it blows to the right.
export function getWindWay(lookTo) {
  const from = getWindFrom();
  if (from === null) {
    return { across: 1, away: 0 };
  }
  // It blows to the other side of where it comes from.
  const angle = ((from + 180 - lookTo) * Math.PI) / 180;
  return { across: Math.sin(angle), away: Math.cos(angle) };
}

// How strong the wind moves things: 1 in a light breeze, up to MAX_WIND_STRENGTH in a storm.
export function getWindStrength() {
  const speed = getWindSpeed();
  if (speed < CALM_WIND_SPEED) {
    return LEAST_WIND_STRENGTH + (1 - LEAST_WIND_STRENGTH) * (speed / CALM_WIND_SPEED);
  }
  const extraSpeed = speed - CALM_WIND_SPEED;
  const extraShare = Math.min(1, extraSpeed / STORM_WIND_EXTRA);
  return 1 + extraShare * (MAX_WIND_STRENGTH - 1);
}

// How far the wind has carried the clouds and the falling things up to a time: the world seconds, each
// counted as strong as the wind was then. A new wind only changes the speed from now on. Time times the
// strength would move every cloud to another place at once.
let windChange = { time: 0, travel: 0, strength: null };

export function getWindTravel(time) {
  const strength = getWindStrength();
  if (windChange.strength === null) {
    windChange.strength = strength;
  }
  const travel = windChange.travel + (time - windChange.time) * windChange.strength;
  if (strength !== windChange.strength) {
    windChange = { time, travel, strength };
  }
  return travel;
}

// From this wind speed in km/h, the weather is too stormy to be out.
const STORMY_WIND_SPEED = 40;

// True in a thunderstorm or a wind of STORMY_WIND_SPEED or more: nobody is out, and
// no boat sails.
export function isTooStormyToBeOut() {
  if (getWeatherLook().thunder || getWindSpeed() >= STORMY_WIND_SPEED) {
    return true;
  }
  return false;
}
