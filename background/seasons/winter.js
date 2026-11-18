// Winter: snowy mountains behind a frozen lake, a pine forest, a cabin and a Christmas tree.

// Daytime colors. At other times of day, the sky tint mixes into them.
const WINTER_COLORS = {
  farMountain: "#a9bde0",
  mountain: "#7f98c6",
  mountainSnow: "#eef3fa",
  // Ice on the lake, from far to near.
  ice: ["#cfe3f2", "#bfd8ee", "#afcde8"],
  iceShine: "#f2f8fd",
  iceCrack: "#8fb0cf",
  // Snow on the ground, from the lit top edge to the shade further down.
  snow: ["#f7f9fc", "#f1f5fa", "#e8eff7", "#dfe8f3"],
  snowShadow: "#c9d6e6",
  farPine: "#2a4a46",
  pine: "#24483f",
  pineLight: "#4a7d66",
  pineDark: "#163a30",
  pineSnow: "#f4f8fc",
  trunk: "#4a3328",
  christmasTree: "#1f6b3a",
  christmasTreeLight: "#3a9a58",
  christmasTreeDark: "#124a28",
  cabinWall: "#7a4b32",
  cabinLog: "#5e3825",
  roof: "#4a2c22",
  door: "#3e2418",
  chimney: "#6b6b75",
  smoke: "#c9ced8",
  snowflake: "#ffffff",
};

// Lights glow, so the night does not make them darker. That is why they are not in WINTER_COLORS.
const CHRISTMAS_LIGHT_COLORS = ["#ff4d4d", "#ffd84d", "#4dd2ff", "#7dff6a", "#ff7dd8"];
const CHRISTMAS_STAR_COLOR = "#ffe066";
const WINDOW_LIGHT_COLOR = "#ffc861";

const WINTER_PINES = [
  { x: 14, baseY: 182, height: 92 },
  { x: 50, baseY: 170, height: 62 },
  { x: 272, baseY: 168, height: 58 },
  { x: 302, baseY: 182, height: 96 },
];

const CHRISTMAS_TREE = { x: 222, baseY: 168, height: 56 };

// Where the lights hang, counted from the top of the Christmas tree.
const CHRISTMAS_LIGHTS = [
  { dx: -1, dy: 6 },
  { dx: 2, dy: 10 },
  { dx: -3, dy: 13 },
  { dx: 3, dy: 18 },
  { dx: -5, dy: 21 },
  { dx: 6, dy: 25 },
  { dx: 2, dy: 27 },
  { dx: -8, dy: 28 },
  { dx: -4, dy: 34 },
  { dx: 7, dy: 36 },
  { dx: -10, dy: 40 },
  { dx: 1, dy: 42 },
  { dx: 11, dy: 43 },
  { dx: -14, dy: 45 },
  { dx: -6, dy: 46 },
  { dx: 13, dy: 46 },
];

const SNOW_FIELD_TOP_Y = 126;

const snowflakes = makeRandomPoints(90, 0, HEIGHT);
const iceShines = makeRandomPoints(16, HORIZON_Y + 6, SNOW_FIELD_TOP_Y - 3);

// The frozen lake: pale blue ice with white shine lines and a few thin cracks.
// Ice does not move, so nothing here changes with time.
function drawFrozenLake(colors) {
  drawBands(colors.ice, HORIZON_Y, SNOW_FIELD_TOP_Y + 6);

  ctx.fillStyle = colors.iceShine;
  iceShines.forEach((shine) => {
    ctx.fillRect(shine.x, shine.y, shine.length * 2, FINE_PIXEL);
  });

  // Each crack zigzags to the right. pseudoRandom keeps its shape the same in every frame.
  ctx.fillStyle = colors.iceCrack;
  for (let crack = 0; crack < 6; crack++) {
    let x = Math.floor(pseudoRandom(crack, 1) * WIDTH);
    let y = HORIZON_Y + 8 + Math.floor(pseudoRandom(crack, 2) * 14);
    for (let k = 0; k < 16; k++) {
      ctx.fillRect(x, y, FINE_PIXEL, FINE_PIXEL);
      x += FINE_PIXEL;
      if (pseudoRandom(crack, k) > 0.6) {
        y += FINE_PIXEL;
      } else if (pseudoRandom(crack, k) < 0.25) {
        y -= FINE_PIXEL;
      }
    }
  }
}

// The snow field in front of the lake. Its top edge goes gently up and down and catches the light.
function getSnowFieldTopY(x) {
  return SNOW_FIELD_TOP_Y + toFinePixel(Math.sin(x * 0.03) * 3);
}

function drawSnowField(colors) {
  for (let x = 0; x < WIDTH; x += FINE_PIXEL) {
    const topY = getSnowFieldTopY(x);
    ctx.fillStyle = colors.snow[0];
    ctx.fillRect(x, topY, FINE_PIXEL, HEIGHT - topY);
    ctx.fillStyle = colors.snow[1];
    ctx.fillRect(x, topY + 2, FINE_PIXEL, HEIGHT);
    ctx.fillStyle = colors.snow[2];
    ctx.fillRect(x, topY + 14, FINE_PIXEL, HEIGHT);
    ctx.fillStyle = colors.snow[3];
    ctx.fillRect(x, topY + 34, FINE_PIXEL, HEIGHT);
  }
}

// A dense pine forest along the horizon. A strip under the pines fills the gaps between them.
function drawFarPines(colors) {
  const pineColors = { leaves: colors.farPine, trunk: colors.farPine, snow: colors.pineSnow };
  for (let x = 1; x < WIDTH + 4; x += 4) {
    const height = 10 + Math.round(pseudoRandom(x, 5) * 10);
    drawPineTree(x, HORIZON_Y + 4, height, pineColors);
  }
  ctx.fillStyle = colors.farPine;
  ctx.fillRect(0, HORIZON_Y, WIDTH, 3);
}

// Soft blue lines in the snow show where it is deeper.
function drawSnowDrifts(colors) {
  ctx.fillStyle = colors.snowShadow;
  for (let x = 0; x < WIDTH; x += FINE_PIXEL) {
    ctx.fillRect(x, 140 + toFinePixel(Math.sin(x * 0.04) * 3), FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(x, 162 + toFinePixel(Math.sin(x * 0.03 + 2) * 4), FINE_PIXEL, FINE_PIXEL);
  }
}

// A triangle with its point at the top and 45 degree sides, drawn one fine row at a time.
function drawGable(centerX, peakY, bottomY) {
  for (let y = peakY; y < bottomY; y += FINE_PIXEL) {
    const halfWidth = y - peakY;
    ctx.fillRect(centerX - halfWidth, y, halfWidth * 2, FINE_PIXEL);
  }
}

// A log cabin seen from the front, with a steep roof. The roof is a few triangles on top of each other:
// snow on top, the dark roof edge under it, and the log wall of the gable inside.
function drawCabin(colors, time) {
  const centerX = 105;
  const wallHalfWidth = 15;
  const left = centerX - wallHalfWidth;
  const wallTopY = 136;
  const baseY = 152;
  const overhang = 3;
  const roofPeakY = wallTopY + 1 - (wallHalfWidth + overhang);
  const chimneyX = centerX + 6;

  // The chimney goes first, so the roof covers its bottom.
  ctx.fillStyle = colors.chimney;
  ctx.fillRect(chimneyX, roofPeakY + 1, 4, 10);
  ctx.fillStyle = colors.snowShadow;
  ctx.fillRect(chimneyX - FINE_PIXEL, roofPeakY, 5, 1);

  // Snow on the roof: lit on the left, in shade on the right.
  ctx.fillStyle = colors.pineSnow;
  drawGable(centerX, roofPeakY - 2, wallTopY - 1);
  ctx.fillStyle = colors.snowShadow;
  for (let y = roofPeakY - 2; y < wallTopY - 1; y += FINE_PIXEL) {
    ctx.fillRect(centerX, y, y - (roofPeakY - 2), FINE_PIXEL);
  }

  ctx.fillStyle = colors.roof;
  drawGable(centerX, roofPeakY, wallTopY + 1);

  // The log walls: the gable and the front wall, with a dark line between the logs.
  ctx.fillStyle = colors.cabinWall;
  drawGable(centerX, roofPeakY + 3, wallTopY + 1);
  ctx.fillRect(left, wallTopY, wallHalfWidth * 2, baseY - wallTopY);
  ctx.fillStyle = colors.cabinLog;
  for (let y = roofPeakY + 6; y < baseY; y += 3) {
    const halfWidth = Math.min(wallHalfWidth, y - (roofPeakY + 3));
    ctx.fillRect(centerX - halfWidth, y, halfWidth * 2, FINE_PIXEL);
  }
  // The log ends stick out at the corners.
  for (let y = wallTopY + 1; y < baseY; y += 3) {
    ctx.fillRect(left - 1, y, 1, 2);
    ctx.fillRect(left + wallHalfWidth * 2, y, 1, 2);
  }

  ctx.fillStyle = colors.door;
  ctx.fillRect(left + 5, baseY - 11, 6, 11);

  ctx.fillStyle = WINDOW_LIGHT_COLOR;
  ctx.fillRect(left + 17, wallTopY + 4, 8, 6);
  ctx.fillRect(centerX - 2, roofPeakY + 9, 4, 4);
  ctx.fillStyle = colors.cabinLog;
  ctx.fillRect(left + 21 - FINE_PIXEL, wallTopY + 4, 1, 6);
  ctx.fillRect(left + 17, wallTopY + 7 - FINE_PIXEL, 8, 1);

  // Snow piles up along the bottom of the walls.
  ctx.fillStyle = colors.pineSnow;
  ctx.fillRect(left - 2, baseY - 1, wallHalfWidth * 2 + 4, 2);
  ctx.fillRect(left + 12, baseY - 2, 6, 1);

  // Smoke puffs rise from the chimney, drift right and grow.
  ctx.fillStyle = colors.smoke;
  for (let i = 0; i < 5; i++) {
    // age goes from 0 (just out of the chimney) to 1 (gone).
    const age = (time * 0.4 + i / 5) % 1;
    const size = 2 + Math.floor(age * 3);
    const x = chimneyX + 1 + Math.round(age * 10 + Math.sin(age * 6 + i) * 2);
    const y = roofPeakY - 3 - Math.round(age * 26);
    ctx.fillRect(x, y, size, size);
  }
}

function drawChristmasTree(colors) {
  const tree = CHRISTMAS_TREE;
  drawStrokePine(tree.x, tree.baseY, tree.height, {
    leaves: colors.christmasTree,
    leavesLight: colors.christmasTreeLight,
    leavesDark: colors.christmasTreeDark,
    trunk: colors.trunk,
  });
}

function drawChristmasLights(time) {
  const tree = CHRISTMAS_TREE;
  const topY = tree.baseY - tree.height;
  CHRISTMAS_LIGHTS.forEach((light, i) => {
    // Each light blinks at its own moment, and the colors move along the tree each second.
    if (Math.sin(time * 3 + i * 1.7) > -0.3) {
      ctx.fillStyle = CHRISTMAS_LIGHT_COLORS[(i + Math.floor(time)) % CHRISTMAS_LIGHT_COLORS.length];
      ctx.fillRect(tree.x + light.dx, topY + light.dy, 1, 1);
    }
  });

  // A star on top.
  ctx.fillStyle = CHRISTMAS_STAR_COLOR;
  ctx.fillRect(tree.x, topY - 4, 1, 5);
  ctx.fillRect(tree.x - 2, topY - 2, 5, 1);
}

// Everything in the winter scene that does not move.
function drawWinterLand(colors) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, colors.mountainSnow);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, colors.mountainSnow);
  drawFrozenLake(colors);
  drawFarPines(colors);
  drawSnowField(colors);
  drawSnowDrifts(colors);

  const pineColors = {
    leaves: colors.pine,
    leavesLight: colors.pineLight,
    leavesDark: colors.pineDark,
    trunk: colors.trunk,
    snow: colors.pineSnow,
    snowShade: colors.snowShadow,
  };
  WINTER_PINES.forEach((pine) => {
    drawStrokePine(pine.x, pine.baseY, pine.height, pineColors);
  });

  drawChristmasTree(colors);
}

function drawWinter(colors, time) {
  drawCached("winter", colors, () => drawWinterLand(colors));
  // The smoke and the lights move, so they are drawn in every frame.
  drawCabin(colors, time);
  drawChristmasLights(time);
  drawFallingThings(snowflakes, time, {
    colors: [colors.snowflake],
    size: FINE_PIXEL,
    fallSpeed: 8,
    windSpeed: 2,
    swayWidth: 2,
  });
}
