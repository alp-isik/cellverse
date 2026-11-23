// The weather icon next to the temperature under the clock: a small pixel picture for each kind of
// weather, drawn on its own canvas (#weather-icon). At night, a clear sky shows the moon.

// One character per pixel, 12 x 12: Y is the sun's bright middle, y its edge and rays, m the moon,
// w a white cloud, g its grey underside, b rain, s snow, and z a lightning bolt.
const WEATHER_ICON_COLORS = {
  Y: "#ffe27a",
  y: "#f5b93a",
  m: "#f2ecd8",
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
  moon: [
    "............",
    "....mmm.....",
    "...mm.......",
    "..mm........",
    "..mm........",
    "..mmm.......",
    "..mmm.......",
    "...mmm...m..",
    "....mmmmm...",
    ".....mmm....",
    "............",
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

// The icon for a kind of weather. At night, the sun gives way to the moon, and a few clouds
// to a cloud.
function getWeatherIcon(kind, isNight) {
  if (kind === "clear") {
    if (isNight) {
      return WEATHER_ICONS.moon;
    }
    return WEATHER_ICONS.sun;
  }
  if (kind === "cloudy" && isNight) {
    return WEATHER_ICONS.overcast;
  }
  return WEATHER_ICONS[kind];
}

export function drawWeatherIcon(iconCanvas, kind, isNight) {
  const iconCtx = iconCanvas.getContext("2d");
  const rows = getWeatherIcon(kind, isNight);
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
