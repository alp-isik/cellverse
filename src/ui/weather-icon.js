// The weather icon next to the temperature under the clock: a small pixel picture for each kind of
// weather, drawn on its own canvas (#weather-icon). At night, a clear sky shows the moon in its phase.

import { getMoonLight, isMoonLitOnRight } from "../background/sky/moon.js";

// One character per pixel, up to 11 wide and 7 tall, as tall as a capital letter of the text next to it
// (see pixel-font.js): Y is the sun's bright middle, y its edge and rays, m the lit moon, d the dark
// part of the moon, w a white cloud, g its grey underside, b rain, s snow and hail, and z a lightning bolt.
const WEATHER_ICON_COLORS = {
  Y: "#ffe27a",
  y: "#f5b93a",
  m: "#f2ecd8",
  d: "#5c6478",
  w: "#ffffff",
  g: "#b9c3cf",
  b: "#6fb3f0",
  s: "#ffffff",
  z: "#ffd84a",
};

// The icon canvas is this big, in pixels. Narrower icons stand at its left.
const ICON_WIDTH = 11;
const ICON_HEIGHT = 7;

// A cloud with falling things under it: rain, snow, hail or lightning.
// prettier-ignore
const SMALL_CLOUD = [
  "..www....",
  ".wwwwww..",
  "wwwwwwwww",
  ".ggggggg.",
];

// prettier-ignore
const WEATHER_ICONS = {
  sun: [
    "...y...",
    ".y.Y.y.",
    "..YYY..",
    "yYYYYYy",
    "..YYY..",
    ".y.Y.y.",
    "...y...",
  ],
  // A few clouds: the sun at the top right, half behind a cloud. It is 11 wide, so the sun shows.
  cloudy: [
    ".......yYy.",
    "......yYYYy",
    "...ww.yYYYy",
    "..wwwwwwYy.",
    ".wwwwwwwww.",
    "wwwwwwwwwww",
    ".ggggggggg.",
  ],
  // A few clouds at night: a round moon at the top right, half behind the cloud, like the sun by day.
  cloudyNight: [
    ".......mmm.",
    "......mmmmm",
    "...ww.mmmmm",
    "..wwwwwwmm.",
    ".wwwwwwwww.",
    "wwwwwwwwwww",
    ".ggggggggg.",
  ],
  overcast: [
    ".........",
    "...www...",
    ".wwwwwww.",
    "wwwwwwwww",
    "wwwwwwwww",
    ".ggggggg.",
    ".........",
  ],
  rain: [
    ...SMALL_CLOUD,
    "..b..b..b",
    ".b..b..b.",
    "b..b..b..",
  ],
  snow: [
    ...SMALL_CLOUD,
    ".s....s..",
    "sss..sss.",
    ".s....s..",
  ],
  storm: [
    ...SMALL_CLOUD,
    "....zz...",
    "...zz....",
    "....z....",
  ],
  hail: [
    ...SMALL_CLOUD,
    ".s...s...",
    "...s...s.",
    ".s...s...",
  ],
  fog: [
    ".gggggg..",
    ".........",
    "..ggggggg",
    ".........",
    "gggggggg.",
    ".........",
    "..gggggg.",
  ],
};

// The moon icon is as tall as the other icons.
const MOON_ICON_SIZE = ICON_HEIGHT;
const MOON_ICON_RADIUS = 3.4;

// The moon icon for a moon phase (see moon.js): the lit part in m and the dark part in d. Like the
// moon in the sky, each row has the same lit share, on the side isMoonLitOnRight picks.
function makeMoonIcon(phase) {
  const litShare = getMoonLight(phase);
  const middle = MOON_ICON_SIZE / 2;
  const rows = [];
  for (let y = 0; y < MOON_ICON_SIZE; y++) {
    const dy = y + 0.5 - middle;
    const halfWidth = Math.sqrt(Math.max(0, MOON_ICON_RADIUS * MOON_ICON_RADIUS - dy * dy));
    let row = "";
    for (let x = 0; x < MOON_ICON_SIZE; x++) {
      const dx = x + 0.5 - middle;
      // Where the pixel is in its row: 0 at the left edge of the moon, 1 at the right edge.
      const placeInRow = (dx + halfWidth) / (2 * halfWidth);
      let isLit = placeInRow <= litShare;
      if (isMoonLitOnRight(phase)) {
        isLit = placeInRow >= 1 - litShare;
      }
      if (Math.abs(dx) > halfWidth) {
        row += ".";
      } else if (isLit) {
        row += "m";
      } else {
        row += "d";
      }
    }
    rows.push(row);
  }
  return rows;
}

// The kinds of weather that have an icon. The test sheet (?icons, see test-sheets.js) shows them all.
export const WEATHER_ICON_KINDS = [
  "clear",
  "cloudy",
  "overcast",
  "rain",
  "snow",
  "storm",
  "hail",
  "fog",
];

// The icon for a kind of weather. At night, the sun gives way to the moon in its phase, and behind
// a few clouds to a round moon.
function getWeatherIcon(kind, isNight, moonPhase) {
  if (kind === "clear") {
    if (isNight) {
      return makeMoonIcon(moonPhase);
    }
    return WEATHER_ICONS.sun;
  }
  if (kind === "cloudy" && isNight) {
    return WEATHER_ICONS.cloudyNight;
  }
  return WEATHER_ICONS[kind];
}

export function drawWeatherIcon(iconCanvas, kind, isNight, moonPhase) {
  iconCanvas.width = ICON_WIDTH;
  iconCanvas.height = ICON_HEIGHT;
  const iconCtx = iconCanvas.getContext("2d");
  const rows = getWeatherIcon(kind, isNight, moonPhase);
  iconCtx.clearRect(0, 0, iconCanvas.width, iconCanvas.height);
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = WEATHER_ICON_COLORS[row[x]];
      if (color !== undefined) {
        iconCtx.fillStyle = color;
        iconCtx.fillRect(x, y, 1, 1);
      }
    }
  });
}
