// The sky for every season: its colors for each time of day, and the sun.

import { HORIZON_Y, ctx } from "../drawing/canvas.js";
import { mixColorSets } from "../drawing/colors.js";
import { drawBands, drawCircle } from "../drawing/shapes.js";
import {
  GOLDEN_HOURS,
  TWILIGHT_HOURS,
  getHoursFromNoon,
  getSunHeight,
  getTimeOfDay,
} from "./sun.js";

// tint and tintAmount color the ground: dark blue at night, warm at dusk.
// starBrightness goes from 0 (no stars) to 1 (all stars).
const SKY_COLORS = {
  dawn: {
    bands: ["#4a5a9c", "#6a6fae", "#8e7fb8", "#b48dba", "#d79bb4", "#f0aaa8", "#f9bf9f", "#fdd4a0"],
    sun: "#fff0b0",
    sunGlow: "#ffe0a8",
    cloud: "#f7c4c0",
    cloudLight: "#ffe6e0",
    cloudShadow: "#d79bb4",
    reflection: "#fff0c8",
    bird: "#3a2a45",
    tint: "#ff9ab0",
    tintAmount: 0.2,
    starBrightness: 0,
  },
  day: {
    bands: ["#2f6fd0", "#3a7cd8", "#4689de", "#5396e3", "#62a3e8", "#74b0ec", "#88bdef", "#9ecaf2"],
    sun: "#fff6c8",
    sunGlow: "#d8eefc",
    cloud: "#f2f7fd",
    cloudLight: "#ffffff",
    cloudShadow: "#c9dcf0",
    reflection: "#e8f6ff",
    bird: "#33333d",
    tint: "#ffffff",
    tintAmount: 0,
    starBrightness: 0,
  },
  dusk: {
    bands: ["#2b1b4a", "#3d2260", "#5a2a6e", "#7f3370", "#a8426c", "#d05a63", "#ee7d5a", "#f9a65a"],
    sun: "#ffd27a",
    sunGlow: "#fbb36a",
    cloud: "#c45c78",
    cloudLight: "#e8889a",
    cloudShadow: "#8e3f6e",
    reflection: "#ffcf8a",
    bird: "#2a1830",
    tint: "#8c285a",
    tintAmount: 0.4,
    starBrightness: 0,
  },
  night: {
    bands: ["#0b0b1f", "#0f1029", "#131533", "#171a3d", "#1c2047", "#212651", "#272c5b", "#2d3365"],
    // The sun is down at night. These colors are here so the dusk colors can mix into the night colors.
    sun: "#ffd27a",
    sunGlow: "#fbb36a",
    cloud: "#2f3466",
    cloudLight: "#40477e",
    cloudShadow: "#232752",
    reflection: "#c9cde8",
    bird: "#07071a",
    tint: "#0a0c28",
    tintAmount: 0.6,
    starBrightness: 1,
  },
};

export const SUN_RADIUS = 24;
const SUN_GLOW_RADIUS = 30;

// Each change from one time of day to the next fades over this many hours.
const SKY_FADE_HOURS = 1;

// The sky still has some light while the sun is less than this many degrees under the horizon (the
// civil twilight). A sun less than this many degrees over the horizon gives the warm light of dusk.
const TWILIGHT_DEGREES = 6;

// The sky near the poles, on a day with no sunrise or no sunset. It follows the real height of the sun.
// In a polar night, the sky turns toward the dawn colors around midday while the sun is less than
// TWILIGHT_DEGREES under the horizon, the more the closer it is. Under the midnight sun, the sky turns
// toward the dusk colors around midnight while the sun is low.
function getPolarSkyColors(hour, sunTimes) {
  const sunHeight = getSunHeight(hour, sunTimes);
  if (sunTimes.polar === "night") {
    const twilightShare = Math.min(1, Math.max(0, 1 + sunHeight / TWILIGHT_DEGREES));
    return mixColorSets(SKY_COLORS.night, SKY_COLORS.dawn, twilightShare);
  }
  const lowSunShare = Math.min(1, Math.max(0, 1 - sunHeight / TWILIGHT_DEGREES));
  return mixColorSets(SKY_COLORS.day, SKY_COLORS.dusk, lowSunShare);
}

// From this many degrees of latitude on, the nights of early and late summer never get dark: the sun is only a little under
// the horizon.
const WHITE_NIGHT_LATITUDE = 62;
// The light of the evening turns into the light of the morning over this many hours around midnight.
const MIDNIGHT_FADE_HOURS = 3;

// The colors of the night. Near the poles they follow the height of the sun, like in a polar night.
function getNightColors(hour, sunTimes) {
  const share = Math.max(0, 1 + getSunHeight(hour, sunTimes) / TWILIGHT_DEGREES);
  if (Math.abs(sunTimes.latitude) < WHITE_NIGHT_LATITUDE || share === 0) {
    return SKY_COLORS.night;
  }
  const hoursFromNoon = getHoursFromNoon(hour, sunTimes);
  const pastMidnight = hoursFromNoon > 0 ? hoursFromNoon - 12 : hoursFromNoon + 12;
  const morning = Math.min(1, Math.max(0, 0.5 + pastMidnight / MIDNIGHT_FADE_HOURS));
  const twilight = mixColorSets(SKY_COLORS.dusk, SKY_COLORS.dawn, morning);
  return mixColorSets(SKY_COLORS.night, twilight, Math.min(1, share));
}

// Returns the sky colors for an hour. Near a change, such as dusk to night,
// it mixes the two color sets, so the change is slow and smooth.
export function getSkyColors(hour, sunTimes) {
  if (sunTimes.polar !== null) {
    return getPolarSkyColors(hour, sunTimes);
  }
  // Counted from midday, so a sunset after midnight works too (see getHoursFromNoon in sun.js).
  const hoursFromNoon = getHoursFromNoon(hour, sunTimes);
  const halfDay = sunTimes.halfDayHours;
  const changes = [
    { hoursFromNoon: -halfDay - TWILIGHT_HOURS, from: "night", to: "dawn" },
    { hoursFromNoon: -halfDay + GOLDEN_HOURS, from: "dawn", to: "day" },
    { hoursFromNoon: halfDay - GOLDEN_HOURS, from: "day", to: "dusk" },
    { hoursFromNoon: halfDay + TWILIGHT_HOURS, from: "dusk", to: "night" },
  ];

  const sets = { ...SKY_COLORS, night: getNightColors(hour, sunTimes) };
  for (const change of changes) {
    const fadeStart = change.hoursFromNoon - SKY_FADE_HOURS / 2;
    const fadeEnd = change.hoursFromNoon + SKY_FADE_HOURS / 2;
    if (hoursFromNoon >= fadeStart && hoursFromNoon < fadeEnd) {
      const amount = (hoursFromNoon - fadeStart) / SKY_FADE_HOURS;
      return mixColorSets(sets[change.from], sets[change.to], amount);
    }
  }
  return sets[getTimeOfDay(hour, sunTimes)];
}

export function drawSky(skyColors) {
  drawBands(skyColors.bands, 0, HORIZON_Y);
}

export function drawSun(skyColors, position) {
  ctx.fillStyle = skyColors.sunGlow;
  drawCircle(position.x, position.y, SUN_GLOW_RADIUS);
  ctx.fillStyle = skyColors.sun;
  drawCircle(position.x, position.y, SUN_RADIUS);
}

// From this much night (the sky's starBrightness: 0 by day, 1 at night), the day animals hide.
const NIGHT_SHARE = 0.5;

export function isNight(sky) {
  if (sky.colors.starBrightness >= NIGHT_SHARE) {
    return true;
  }
  return false;
}
