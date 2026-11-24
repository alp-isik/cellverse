// The weather icon next to the temperature under the clock: a small pixel picture for each kind of
// weather, drawn on its own canvas (#weather-icon). At night, a clear sky shows the moon in its phase.

import { getMoonLight, isMoonLitOnRight } from "../sky/moon.js";

// One character per pixel, 12 x 12: Y is the sun's bright middle, y its edge and rays, m the lit moon,
// d the dark part of the moon,
// w a white cloud, g its grey underside, b rain, s snow, and z a lightning bolt.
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

const CLOUD_TOP = [
  "............",
  ".....www....",
  "....wwwww...",
  "..wwwwwwww..",
  ".wwwwwwwwww.",
  "wwwwwwwwwwww",
  "wwwwwwwwwwww",
  ".gggggggggg.",
];

const WEATHER_ICONS = {
  sun: [
    "............",
    "..y..yy..y..",
    "...y....y...",
    ".....yy.....",
    "....yYYy....",
    ".yy.YYYY.yy.",
    ".yy.YYYY.yy.",
    "....yYYy....",
    ".....yy.....",
    "...y....y...",
    "..y..yy..y..",
    "............",
  ],
  cloudy: [
    "......y.y.y.",
    ".......yyy..",
    "......yYYYy.",
    "...www.YYy..",
    "..wwwwwyy...",
    ".wwwwwwww...",
    "wwwwwwwwwww.",
    "wwwwwwwwwww.",
    ".ggggggggg..",
    "............",
    "............",
    "............",
  ],
  overcast: [
    ...CLOUD_TOP,
    "............",
    "............",
    "............",
    "............",
  ],
  rain: [
    ...CLOUD_TOP,
    "..b...b...b.",
    ".b...b...b..",
    "...b...b....",
    "..b...b.....",
  ],
  snow: [
    ...CLOUD_TOP,
    "..s....s....",
    ".sss..sss...",
    "..s....s..s.",
    "..........s.",
  ],
  storm: [
    ...CLOUD_TOP,
    ".....zz.....",
    "....zz......",
    ".....zz.....",
    "....z.......",
  ],
  fog: [
    "............",
    "............",
    ".gggggggg...",
    "............",
    "...gggggggg.",
    "............",
    ".gggggggggg.",
    "............",
    "..gggggggg..",
    "............",
    "....gggggg..",
    "............",
  ],
};

// The size of the moon icon, in pixels.
const MOON_ICON_SIZE = 12;
const MOON_ICON_RADIUS = 4.6;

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

// The icon for a kind of weather. At night, the sun gives way to the moon in its phase, and a few
// clouds to a cloud.
function getWeatherIcon(kind, isNight, moonPhase) {
  if (kind === "clear") {
    if (isNight) {
      return makeMoonIcon(moonPhase);
    }
    return WEATHER_ICONS.sun;
  }
  if (kind === "cloudy" && isNight) {
    return WEATHER_ICONS.overcast;
  }
  return WEATHER_ICONS[kind];
}

export function drawWeatherIcon(iconCanvas, kind, isNight, moonPhase) {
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
