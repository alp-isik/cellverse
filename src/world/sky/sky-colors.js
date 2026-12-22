// The colors of the sky for each height of the sun, and the plain sky for a page that can show no picture yet.

import { HEIGHT, HORIZON_Y, VIEW_TOP, WIDTH, ctx } from "../drawing/canvas.js";
import { mixColorSets, mixColors } from "../drawing/colors.js";
import { getHoursFromNoon, getSunHeight } from "./sun.js";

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
  // The last hour of the sun: still blue above, and warm where the sun is.
  golden: {
    bands: ["#3b66b4", "#4b78bf", "#6389c4", "#8099c4", "#a2a9bf", "#c6b6b2", "#e6c09b", "#f7c684"],
    sun: "#ffe7a4",
    sunGlow: "#ffd08a",
    cloud: "#e6c6b8",
    cloudLight: "#fff0d8",
    cloudShadow: "#a58fae",
    reflection: "#ffe0a0",
    bird: "#312c44",
    tint: "#ffb070",
    tintAmount: 0.18,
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
  // The blue hour, when the sun is well under the horizon.
  blue: {
    bands: ["#141a45", "#1a2352", "#232e62", "#303b74", "#454a84", "#635a8c", "#8c6a86", "#b87f74"],
    sun: "#ffd27a",
    sunGlow: "#e8a070",
    cloud: "#4c4a7e",
    cloudLight: "#77689a",
    cloudShadow: "#332f62",
    reflection: "#e0c0b8",
    bird: "#16142c",
    tint: "#3a3f7a",
    tintAmount: 0.5,
    starBrightness: 0.25,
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

// Which colors the sky has at a height of the sun, in degrees over the horizon. It is blue until the sun is low, because only
// then its light goes a long way through the air. Then it follows the twilights: the civil one ends at -6 with the first
// stars, and at -10 all of them are out. The same height takes minutes at the equator, and the whole night in June in Oslo.
const EVENING = [
  [8, "day"],
  [3, "golden"],
  [-1, "dusk"],
  [-6, "blue"],
  [-10, "night"],
];
const MORNING = [
  [8, "day"],
  [1, "dawn"],
  [-6, "blue"],
  [-10, "night"],
];
// Around noon and around midnight a low sun is neither in the evening nor in the morning. One turns into the other over so
// many hours.
const TURN_HOURS = 4;
// The colors change in steps that no eye sees, so what is painted with them can stay for a while.
const HEIGHT_STEPS = 10;
const TURN_STEPS = 20;

function getColorsAt(course, height) {
  const next = course.findIndex(([from]) => from <= height);
  if (next === 0) {
    return SKY_COLORS[course[0][1]];
  }
  if (next < 0) {
    return SKY_COLORS[course.at(-1)[1]];
  }
  const [above, first] = course[next - 1];
  const [under, second] = course[next];
  return mixColorSets(SKY_COLORS[first], SKY_COLORS[second], (above - height) / (above - under));
}

// The sky colors for an hour, by the height of the sun.
export function getSkyColors(hour, sunTimes) {
  const height = Math.round(getSunHeight(hour, sunTimes) * HEIGHT_STEPS) / HEIGHT_STEPS;
  // From -12 to 12, so 6 hours are the middle of a half day.
  const hoursFromNoon = getHoursFromNoon(hour, sunTimes);
  const untilTurn = 6 - Math.abs(Math.abs(hoursFromNoon) - 6);
  const own = Math.round(Math.min(1, 0.5 + untilTurn / TURN_HOURS) * TURN_STEPS) / TURN_STEPS;
  const [now, other] = hoursFromNoon < 0 ? [MORNING, EVENING] : [EVENING, MORNING];
  return mixColorSets(getColorsAt(other, height), getColorsAt(now, height), own);
}

// Clouds make the sky greyer, by day more than by night.
const CLOUDY_COLOR = "#8d96a3";
// The land in front of the plain sky: dark, with a little of the light of the horizon.
const DARK_LAND_COLOR = "#0a0e18";
const DARK_LAND_SHARE = 0.85;

// Only the light of the hour over a dark horizon. It shows before the first painting is there, and in a browser that can draw none
// of them. cloudCover: from 0 to 1.
export function drawPlainSky({ bands, starBrightness }, cloudCover) {
  const greyShare = cloudCover * (0.25 + 0.4 * (1 - starBrightness));
  const colors = bands.map((color) => mixColors(color, CLOUDY_COLOR, greyShare));
  const landY = HORIZON_Y - VIEW_TOP;
  const bandHeight = landY / colors.length;
  colors.forEach((color, i) => {
    ctx.fillStyle = color;
    // Each band goes on under the next one, so no gap shows between them.
    ctx.fillRect(0, Math.round(i * bandHeight), WIDTH, landY - Math.round(i * bandHeight));
  });
  ctx.fillStyle = mixColors(colors.at(-1), DARK_LAND_COLOR, DARK_LAND_SHARE);
  ctx.fillRect(0, landY, WIDTH, HEIGHT - landY);
}
