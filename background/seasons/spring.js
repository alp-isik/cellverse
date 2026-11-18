// Spring: green hills, a flower meadow, cherry trees in bloom and a butterfly.

// Daytime colors. At other times of day, the sky tint mixes into them.
const SPRING_COLORS = {
  farHill: ["#b8e27a", "#9cd164", "#86c257"],
  nearHill: ["#94d85c", "#76c24a", "#62ae3e"],
  meadow: ["#62b44a", "#57a643", "#4c983c"],
  grass: "#4a8a3c",
  grassTuft: ["#3f7a33", "#5fae3a", "#a6d84a"],
  flowers: ["#ffffff", "#ffd84d", "#ff8fb8", "#b48cff"],
  farBush: ["#2f6e3e", "#4f9448", "#86c25e"],
  blossomBush: ["#b8628c", "#e08ab4", "#ffd0e4"],
  trunkLight: "#b08060",
  trunk: "#7a5238",
  trunkShade: "#4e3222",
  bark: "#3a2418",
  // Cherry trees, from dark to light: green leaves below, pink blossoms on top.
  blossomTree: ["#2f6b2a", "#5a9a3a", "#e27aa8", "#f8c6dc"],
  petals: ["#e27aa8", "#f8c6dc"],
  butterfly: "#ffd84d",
};

const MEADOW_TOP_Y = 124;

const SPRING_TREES = [
  makeStrokeTree(24, 182, 90),
  makeStrokeTree(66, 166, 54),
  makeStrokeTree(258, 168, 58),
  makeStrokeTree(298, 182, 94),
];

// Grass tufts out in the meadow, away from the trees.
const SPRING_TUFTS = [
  { x: 120, y: 152 },
  { x: 150, y: 176 },
  { x: 196, y: 166 },
  { x: 222, y: 142 },
];

const BUTTERFLY_WINGS_OPEN = ["#.#", "###", "#.#"];
const BUTTERFLY_WINGS_CLOSED = [".#.", ".#.", ".#."];

const flowers = makeRandomPoints(70, MEADOW_TOP_Y + 6, HEIGHT - 1);
const grassBlades = makeRandomPoints(375 * PIXELS_PER_STEP, MEADOW_TOP_Y + 4, HEIGHT);
const fallingPetals = makeRandomPoints(40, 0, HEIGHT);

// The hill top always stays above the horizon, so no gap shows under the sky.
function getFarHillTopY(x) {
  return HORIZON_Y - 8 + toFinePixel(Math.sin(x * 0.02) * 5 + Math.sin(x * 0.05) * 2);
}

function getNearHillTopY(x) {
  return HORIZON_Y + 10 + toFinePixel(Math.sin(x * 0.015 + 2) * 6);
}

// One column of a hill: a sunlit edge on top, the hill color, and shade lower down.
// hillColors are 3 shades: light, middle, shade.
function drawHillColumn(x, topY, hillColors) {
  ctx.fillStyle = hillColors[0];
  ctx.fillRect(x, topY, FINE_PIXEL, 1);
  ctx.fillStyle = hillColors[1];
  ctx.fillRect(x, topY + 1, FINE_PIXEL, 6);
  ctx.fillStyle = hillColors[2];
  ctx.fillRect(x, topY + 7, FINE_PIXEL, HEIGHT - topY - 7);
}

function drawSpringHills(colors) {
  for (let x = 0; x < WIDTH; x += FINE_PIXEL) {
    const meadowTopY = MEADOW_TOP_Y + toFinePixel(Math.sin(x * 0.03 + 1) * 3);

    drawHillColumn(x, getFarHillTopY(x), colors.farHill);
    drawHillColumn(x, getNearHillTopY(x), colors.nearHill);
    ctx.fillStyle = colors.meadow[0];
    ctx.fillRect(x, meadowTopY, FINE_PIXEL, HEIGHT - meadowTopY);
    ctx.fillStyle = colors.meadow[1];
    ctx.fillRect(x, meadowTopY + 12, FINE_PIXEL, HEIGHT);
    ctx.fillStyle = colors.meadow[2];
    ctx.fillRect(x, meadowTopY + 30, FINE_PIXEL, HEIGHT);
  }
}

// A forest behind the far hill. Its tops show above the hill, and about one tree in four is in bloom.
function drawSpringForest(colors) {
  const getGroundY = (x) => getFarHillTopY(x) + 4;
  drawTreeline(getGroundY, 3, 6, [colors.farBush, colors.farBush, colors.farBush, colors.blossomBush]);
}

function drawMeadowDetails(colors) {
  drawGrassBlades(grassBlades, colors.grassTuft);

  // Each flower is a colored dot on a green stem.
  flowers.forEach((flower, i) => {
    ctx.fillStyle = colors.grass;
    ctx.fillRect(flower.x, flower.y + 1, 1, 1);
    ctx.fillStyle = colors.flowers[i % colors.flowers.length];
    ctx.fillRect(flower.x, flower.y, 1, 1);
  });
}

function drawButterfly(colors, time) {
  const x = Math.round(160 + Math.sin(time * 0.35) * 70);
  const y = Math.round(140 + Math.sin(time * 1.3) * 6 + Math.sin(time * 0.7) * 4);
  const isWingsOpen = Math.floor(time * 8) % 2 === 0;

  ctx.fillStyle = colors.butterfly;
  if (isWingsOpen) {
    drawPixelPicture(BUTTERFLY_WINGS_OPEN, x, y);
  } else {
    drawPixelPicture(BUTTERFLY_WINGS_CLOSED, x, y);
  }
}

function drawSpring(colors, time) {
  drawSpringForest(colors);
  drawSpringHills(colors);
  drawMeadowDetails(colors);

  const treeColors = {
    trunkLight: colors.trunkLight,
    trunk: colors.trunk,
    trunkShade: colors.trunkShade,
    bark: colors.bark,
    leaves: colors.blossomTree,
  };
  SPRING_TREES.forEach((tree) => {
    drawStrokeTree(tree, treeColors);
    // Some trees stand below the bottom edge, so keep the grass on screen.
    drawGrassTuft(tree.x, Math.min(tree.baseY, HEIGHT - 1), 16, colors.grassTuft);
  });
  SPRING_TUFTS.forEach((tuft) => {
    drawGrassTuft(tuft.x, tuft.y, 10, colors.grassTuft);
  });

  drawButterfly(colors, time);
  drawFallingThings(fallingPetals, time, {
    colors: colors.petals,
    size: FINE_PIXEL,
    fallSpeed: 7,
    windSpeed: 10,
    swayWidth: 3,
  });
}
