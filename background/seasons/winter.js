// Winter: a snowy forest with a cabin and a Christmas tree.

// Daytime colors. At other times of day, the sky tint mixes into them.
const WINTER_COLORS = {
  farMountain: "#a9bde0",
  mountain: "#7f98c6",
  mountainSnow: "#eef3fa",
  snow: ["#dfe8f3", "#e8eff7", "#f1f5fa", "#f7f9fc"],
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

const snowflakes = makeRandomPoints(90, 0, HEIGHT);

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
    ctx.fillRect(x, 122 + toFinePixel(Math.sin(x * 0.04) * 3), FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(x, 158 + toFinePixel(Math.sin(x * 0.03 + 2) * 4), FINE_PIXEL, FINE_PIXEL);
  }
}

function drawCabin(colors, time) {
  const left = 86;
  const width = 38;
  const centerX = left + width / 2;
  const roofTopY = 120;
  const wallTopY = 134;
  const baseY = 152;

  // The chimney goes first, so the roof covers its bottom.
  ctx.fillStyle = colors.chimney;
  ctx.fillRect(left + 26, roofTopY - 2, 4, 10);

  ctx.fillStyle = colors.cabinWall;
  ctx.fillRect(left, wallTopY, width, baseY - wallTopY);
  ctx.fillStyle = colors.cabinLog;
  for (let y = wallTopY + 2; y < baseY; y += 3) {
    ctx.fillRect(left, y, width, 1);
  }

  // The roof is a triangle that is wider than the walls. Snow covers all but its edge.
  const roofHeight = wallTopY - roofTopY;
  const roofHalfWidth = width / 2 + 4;
  for (let row = 0; row < roofHeight; row++) {
    const halfWidth = Math.floor((row * roofHalfWidth) / roofHeight);
    if (row < roofHeight - 2) {
      ctx.fillStyle = colors.pineSnow;
    } else {
      ctx.fillStyle = colors.roof;
    }
    ctx.fillRect(centerX - halfWidth, roofTopY + row, halfWidth * 2 + 1, 1);
  }

  ctx.fillStyle = colors.door;
  ctx.fillRect(left + 5, baseY - 11, 6, 11);

  ctx.fillStyle = WINDOW_LIGHT_COLOR;
  ctx.fillRect(left + 21, wallTopY + 4, 10, 7);
  ctx.fillStyle = colors.cabinLog;
  ctx.fillRect(left + 26, wallTopY + 4, 1, 7);
  ctx.fillRect(left + 21, wallTopY + 7, 10, 1);

  // Smoke puffs rise from the chimney, drift right and grow.
  ctx.fillStyle = colors.smoke;
  for (let i = 0; i < 5; i++) {
    // age goes from 0 (just out of the chimney) to 1 (gone).
    const age = (time * 0.4 + i / 5) % 1;
    const size = 2 + Math.floor(age * 3);
    const x = left + 27 + Math.round(age * 10 + Math.sin(age * 6 + i) * 2);
    const y = roofTopY - 4 - Math.round(age * 26);
    ctx.fillRect(x, y, size, size);
  }
}

function drawChristmasTree(colors, time) {
  const tree = CHRISTMAS_TREE;
  const topY = tree.baseY - tree.height;
  drawPineTree(tree.x, tree.baseY, tree.height, {
    leaves: colors.christmasTree,
    leavesLight: colors.christmasTreeLight,
    leavesDark: colors.christmasTreeDark,
    trunk: colors.trunk,
  });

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

function drawWinter(colors, time) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, colors.mountainSnow);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, colors.mountainSnow);
  drawBands(colors.snow, HORIZON_Y, HEIGHT);
  drawFarPines(colors);
  drawSnowDrifts(colors);
  drawCabin(colors, time);

  const pineColors = {
    leaves: colors.pine,
    leavesLight: colors.pineLight,
    leavesDark: colors.pineDark,
    trunk: colors.trunk,
    snow: colors.pineSnow,
  };
  WINTER_PINES.forEach((pine) => {
    drawPineTree(pine.x, pine.baseY, pine.height, pineColors);
  });

  drawChristmasTree(colors, time);
  drawFallingThings(snowflakes, time, {
    colors: [colors.snowflake],
    size: FINE_PIXEL,
    fallSpeed: 8,
    windSpeed: 2,
    swayWidth: 2,
  });
}
