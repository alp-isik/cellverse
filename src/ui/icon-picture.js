// The picture of the icon, 32 x 32 pixels: a clock time in the pixel font of the page, over a sky, the
// land and the sea of one season. The left half and the right half each show day or night.
// - The app icon (tools/icons/make-icons.js) is summer, "12:00", with day on the left and night on the
//   right. It cannot change after a device saves it.
// - The tab icon (tab-icon.js) shows the time, the season and the day or night of the page.
// The picture is a list of rows, and each row a list of colors, one per pixel. It does not draw, so
// the page and the icon tool can both use it.

import { layOutText } from "./pixel-font.js";

export const ICON_GRID_SIZE = 32;
// The left half ends left of this column. The right half starts at this column.
const RIGHT_HALF_LEFT = 16;
const SEA_TOP = 24;
const CLOCK_TOP = 12;

const SKY_COLORS = {
  day: ["#4f93dc", "#6aa9e6", "#8fc3ef"],
  night: ["#0e1433", "#18204a", "#25306a"],
};

const COLORS = {
  sun: "#ffd23f",
  sunCore: "#fff3a8",
  cloud: "#ffffff",
  cloudShade: "#d6e6f5",
  moon: "#f4eed2",
  star: "#ffffff",
  dimStar: "#8f9bd6",
  sunLight: "#ffd23f",
  moonLight: "#d9d3b4",
  text: "#ffffff",
  textOutline: "#0a0c16",
};

// The land of each season, by day and by night: its color, the lighter top edge, and the color of the
// dots on it (blossoms in spring, yellow leaves in autumn), or null for no dots.
const LAND_COLORS = {
  spring: {
    day: { land: "#5aa845", edge: "#8fd46a", dot: "#f6a8cc" },
    night: { land: "#163020", edge: "#234530", dot: "#4e3550" },
  },
  summer: {
    day: { land: "#4a9a3c", edge: "#74c24f", dot: null },
    night: { land: "#13291f", edge: "#1f3d2e", dot: null },
  },
  autumn: {
    day: { land: "#b8572a", edge: "#e08a3c", dot: "#f2c14e" },
    night: { land: "#2e1a14", edge: "#45281c", dot: "#4a3418" },
  },
  winter: {
    day: { land: "#dfe8f0", edge: "#ffffff", dot: null },
    night: { land: "#5a6a8a", edge: "#7d8db0", dot: null },
  },
};

// The sea of each season: its color and the color of the waves. In winter the sea is ice, and ice has
// no light of the sun or the moon on it.
const SEA_COLORS = {
  water: {
    day: { sea: "#3473c4", wave: "#5a96dc" },
    night: { sea: "#0b1530", wave: "#1a2858" },
  },
  ice: {
    day: { sea: "#bcd3e6", wave: "#e6f0f8" },
    night: { sea: "#2c3a58", wave: "#3b4c70" },
  },
};

// The top row of the land in each column: low hills on the left, a pine forest on the right.
const LAND_TOPS = [
  22, 21, 21, 21, 22, 22, 22, 23, 23, 22, 22, 21, 21, 22, 22, 23,
  23, 22, 21, 22, 23, 22, 21, 22, 23, 22, 21, 22, 23, 22, 21, 22,
];

// The sun and its cloud are in the left half, the moon in the right half.
const SUN_CENTER = { x: 7, y: 6 };
const MOON_CENTER = { x: 24, y: 6 };
const CLOUD = ["...###..", ".######.", "########", "..####.."];
const CLOUD_LEFT = 8;
const CLOUD_TOP = 7;

// Stars show in each half that is night.
const BRIGHT_STARS = [{ x: 18, y: 2 }, { x: 30, y: 4 }, { x: 20, y: 9 }, { x: 4, y: 3 }, { x: 11, y: 8 }];
const DIM_STARS = [{ x: 28, y: 1 }, { x: 29, y: 9 }, { x: 17, y: 6 }, { x: 13, y: 2 }, { x: 2, y: 8 }, { x: 8, y: 1 }];

// The light of the sun and the moon on the sea: one stripe per row, from column "from" to column "to".
const SUN_LIGHT = [
  { y: 24, from: 5, to: 9 },
  { y: 26, from: 6, to: 8 },
  { y: 28, from: 6, to: 8 },
  { y: 30, from: 7, to: 7 },
];
const MOON_LIGHT = [
  { y: 25, from: 23, to: 25 },
  { y: 27, from: 24, to: 25 },
  { y: 29, from: 24, to: 24 },
];

// Returns "day" or "night" for a column of the picture.
function getLightOfColumn(look, x) {
  if (x < RIGHT_HALF_LEFT) {
    return look.leftLight;
  }
  return look.rightLight;
}

function isIce(season) {
  if (season === "winter") {
    return true;
  }
  return false;
}

// The sky has 3 bands of color, lighter near the land.
function drawSky(picture, look) {
  for (let y = 0; y < SEA_TOP; y++) {
    const band = Math.min(2, Math.floor(y / 8));
    for (let x = 0; x < ICON_GRID_SIZE; x++) {
      picture[y][x] = SKY_COLORS[getLightOfColumn(look, x)][band];
    }
  }
}

// Colors each pixel whose distance from the center is at most the radius, so a radius of 3.5 gives a
// round disc 7 pixels wide. With a cut, the pixels inside the cut circle stay as they are.
function fillDisc(picture, center, radius, color, cut = null) {
  for (let y = 0; y < ICON_GRID_SIZE; y++) {
    for (let x = 0; x < ICON_GRID_SIZE; x++) {
      const isInDisc = (x - center.x) ** 2 + (y - center.y) ** 2 <= radius ** 2;
      const isInCut = cut !== null && (x - cut.x) ** 2 + (y - cut.y) ** 2 <= cut.radius ** 2;
      if (isInDisc && !isInCut) {
        picture[y][x] = color;
      }
    }
  }
}

function drawSun(picture) {
  fillDisc(picture, SUN_CENTER, 3.5, COLORS.sun);
  fillDisc(picture, SUN_CENTER, 2, COLORS.sunCore);
}

// The cloud covers the lower right of the sun. Its bottom row is in shade.
function drawCloud(picture) {
  CLOUD.forEach((row, rowIndex) => {
    const isBottomRow = rowIndex === CLOUD.length - 1;
    for (let column = 0; column < row.length; column++) {
      if (row[column] === "#") {
        picture[CLOUD_TOP + rowIndex][CLOUD_LEFT + column] = isBottomRow ? COLORS.cloudShade : COLORS.cloud;
      }
    }
  });
}

// A growing moon: lit on the right, like in the northern half of the world.
function drawMoon(picture) {
  const cut = { x: MOON_CENTER.x - 2, y: MOON_CENTER.y - 1, radius: 3.2 };
  fillDisc(picture, MOON_CENTER, 3.5, COLORS.moon, cut);
}

function drawStars(picture, look) {
  for (const star of BRIGHT_STARS) {
    if (getLightOfColumn(look, star.x) === "night") {
      picture[star.y][star.x] = COLORS.star;
    }
  }
  for (const star of DIM_STARS) {
    if (getLightOfColumn(look, star.x) === "night") {
      picture[star.y][star.x] = COLORS.dimStar;
    }
  }
}

// The land goes from its top row down to the sea. Its top row is lighter, like light on the edge. In
// spring and autumn, some pixels under the edge are dots, in a fixed pattern.
function drawLand(picture, look) {
  for (let x = 0; x < ICON_GRID_SIZE; x++) {
    const colors = LAND_COLORS[look.season][getLightOfColumn(look, x)];
    for (let y = LAND_TOPS[x]; y < SEA_TOP; y++) {
      const isEdge = y === LAND_TOPS[x];
      const isDot = colors.dot !== null && !isEdge && (x * 5 + y * 3) % 7 === 0;
      if (isEdge) {
        picture[y][x] = colors.edge;
      } else if (isDot) {
        picture[y][x] = colors.dot;
      } else {
        picture[y][x] = colors.land;
      }
    }
  }
}

// The sea has a few lighter pixels for the waves (or the cracks in the ice), in a fixed pattern.
function drawSea(picture, look) {
  const seaKind = isIce(look.season) ? "ice" : "water";
  for (let y = SEA_TOP; y < ICON_GRID_SIZE; y++) {
    for (let x = 0; x < ICON_GRID_SIZE; x++) {
      const colors = SEA_COLORS[seaKind][getLightOfColumn(look, x)];
      const isWave = y % 2 === 0 && (x * 3 + y) % 7 === 0;
      picture[y][x] = isWave ? colors.wave : colors.sea;
    }
  }
}

function drawStripes(picture, stripes, color) {
  for (const stripe of stripes) {
    for (let x = stripe.from; x <= stripe.to; x++) {
      picture[stripe.y][x] = color;
    }
  }
}

// The clock text in white, with a dark line around it, so it is easy to read on the day and the night.
// A time like "12:00" is 25 pixels wide. Rounded up, the colon falls on the first column of the right half.
function drawClockText(picture, clockText) {
  const layout = layOutText(clockText, false);
  const textLeft = Math.ceil((ICON_GRID_SIZE - layout.width) / 2);
  const litPixels = [];
  for (const piece of layout.pieces) {
    piece.rows.forEach((row, rowIndex) => {
      for (let column = 0; column < row.length; column++) {
        if (row[column] === "#") {
          litPixels.push({ x: textLeft + piece.left + column, y: CLOCK_TOP + piece.top - layout.top + rowIndex });
        }
      }
    });
  }
  // First the outline: each pixel next to a lit pixel, also on a corner.
  for (const pixel of litPixels) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        picture[pixel.y + dy][pixel.x + dx] = COLORS.textOutline;
      }
    }
  }
  for (const pixel of litPixels) {
    picture[pixel.y][pixel.x] = COLORS.text;
  }
}

// look is { clockText, season, leftLight, rightLight }: the time as "HH:MM", the season ("spring",
// "summer", "autumn" or "winter"), and "day" or "night" for each half.
export function makeIconPicture(look) {
  const picture = [];
  for (let y = 0; y < ICON_GRID_SIZE; y++) {
    picture.push(new Array(ICON_GRID_SIZE).fill(""));
  }
  drawSky(picture, look);
  const isSunShown = look.leftLight === "day";
  const isMoonShown = look.rightLight === "night";
  if (isSunShown) {
    drawSun(picture);
    drawCloud(picture);
  }
  if (isMoonShown) {
    drawMoon(picture);
  }
  drawStars(picture, look);
  drawLand(picture, look);
  drawSea(picture, look);
  if (isSunShown && !isIce(look.season)) {
    drawStripes(picture, SUN_LIGHT, COLORS.sunLight);
  }
  if (isMoonShown && !isIce(look.season)) {
    drawStripes(picture, MOON_LIGHT, COLORS.moonLight);
  }
  drawClockText(picture, look.clockText);
  return picture;
}
