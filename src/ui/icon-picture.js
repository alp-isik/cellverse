// The picture of the icon, 32 x 32 pixels: a pixel window. A wooden frame with a cross looks out on
// the sky, the land and the sea of one season. The left panes and the right panes each show day or
// night. It has no text, because a time is too small to read in a browser tab.
// - The app icon (tools/icons/make-icons.js) is summer, with day on the left and night on the right.
//   It cannot change after a device saves it.
// - The tab icon (tab-icon.js) shows the season and the day or night of the page.
// The picture is a list of rows, and each row a list of colors, one per pixel. makeIconPicture does not
// draw, so the page and the icon tool can both use it.

export const ICON_GRID_SIZE = 32;
// The left half ends left of this column. The right half starts at this column.
const RIGHT_HALF_LEFT = 16;
// The panes of the window are 12 x 12 pixels. The frame is 3 pixels wide outside, and the cross is
// 2 pixels wide, on columns 15 and 16 and rows 15 and 16.
const FRAME_WIDTH = 3;
const CROSS_FROM = 15;
const CROSS_TO = 16;
// The sea starts in the lower panes, under the land.
export const SEA_TOP = 21;

const SKY_COLORS = {
  day: ["#4f93dc", "#6aa9e6", "#8fc3ef"],
  night: ["#0e1433", "#18204a", "#25306a"],
};

const COLORS = {
  sun: "#ffd23f",
  sunCore: "#fff3a8",
  moon: "#f4eed2",
  star: "#ffffff",
  dimStar: "#8f9bd6",
  sunLight: "#ffd23f",
  moonLight: "#d9d3b4",
  // The wooden frame: a dark outline, the wood, and a lighter top and left edge.
  frameDark: "#2e1c10",
  frame: "#7a4a2a",
  frameLight: "#a8703f",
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

// The top row of the land in each column, in the lower panes: low hills on the left, a pine forest
// on the right.
// prettier-ignore
const LAND_TOPS = [
  18, 18, 18, 17, 17, 17, 18, 18, 18, 19, 19, 18, 18, 17, 17, 18,
  18, 18, 17, 18, 19, 18, 17, 18, 19, 18, 17, 18, 19, 18, 17, 18,
];

// The sun is in the upper left pane, the moon in the upper right pane.
const SUN_CENTER = { x: 9, y: 9 };
const MOON_CENTER = { x: 22, y: 9 };

// Stars show in each upper pane that is night.
const BRIGHT_STARS = [
  { x: 18, y: 4 },
  { x: 27, y: 5 },
  { x: 26, y: 12 },
  { x: 5, y: 4 },
  { x: 12, y: 6 },
  { x: 6, y: 12 },
];
const DIM_STARS = [
  { x: 24, y: 3 },
  { x: 19, y: 12 },
  { x: 28, y: 9 },
  { x: 9, y: 3 },
  { x: 4, y: 8 },
  { x: 13, y: 11 },
];

// The light of the sun and the moon on the sea: one stripe per row, from column "from" to column "to".
const SUN_LIGHT = [
  { y: 22, from: 7, to: 11 },
  { y: 24, from: 8, to: 10 },
  { y: 26, from: 8, to: 10 },
  { y: 28, from: 9, to: 9 },
];
const MOON_LIGHT = [
  { y: 23, from: 21, to: 23 },
  { y: 25, from: 22, to: 23 },
  { y: 27, from: 22, to: 22 },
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
    const band = Math.min(2, Math.floor(y / 6));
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

// The window frame over the scene: a dark outline around the outside, the wood with a lighter top
// and left edge, and the cross in the middle.
function drawFrame(picture) {
  for (let y = 0; y < ICON_GRID_SIZE; y++) {
    for (let x = 0; x < ICON_GRID_SIZE; x++) {
      const isOutline = x === 0 || y === 0 || x === ICON_GRID_SIZE - 1 || y === ICON_GRID_SIZE - 1;
      const isOuterWood =
        x < FRAME_WIDTH ||
        y < FRAME_WIDTH ||
        x >= ICON_GRID_SIZE - FRAME_WIDTH ||
        y >= ICON_GRID_SIZE - FRAME_WIDTH;
      const isCross = (x >= CROSS_FROM && x <= CROSS_TO) || (y >= CROSS_FROM && y <= CROSS_TO);
      const isLightEdge = x === 1 || y === 1 || x === CROSS_FROM || y === CROSS_FROM;
      if (isOutline) {
        picture[y][x] = COLORS.frameDark;
      } else if ((isOuterWood || isCross) && isLightEdge) {
        picture[y][x] = COLORS.frameLight;
      } else if (isOuterWood || isCross) {
        picture[y][x] = COLORS.frame;
      }
    }
  }
}

// look is { season, leftLight, rightLight }: the season ("spring", "summer", "autumn" or "winter"),
// and "day" or "night" for each half.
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
  drawFrame(picture);
  return picture;
}

// Draws a picture on a 2D canvas context, one canvas pixel per picture pixel. The tab icon and the
// test sheet (?favicon) use it.
export function drawIconPicture(iconCtx, picture) {
  for (let y = 0; y < ICON_GRID_SIZE; y++) {
    for (let x = 0; x < ICON_GRID_SIZE; x++) {
      iconCtx.fillStyle = picture[y][x];
      iconCtx.fillRect(x, y, 1, 1);
    }
  }
}
