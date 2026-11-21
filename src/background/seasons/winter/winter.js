// Winter: snowy mountains behind a frozen lake, a pine forest, a log cottage and a Christmas tree.

// Daytime colors. At other times of day, the sky tint mixes into them.
const WINTER_COLORS = {
  ...MOUNTAIN_HELPER_COLORS,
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
  // All pines come in 3 greens, like the 3 leaf colors of the autumn forest.
  // Each pine picks one place in these lists: its dark, middle and light shade.
  pineShadow: ["#0e2a20", "#112f24", "#0d271d"],
  pineDark: ["#163a2c", "#1a4232", "#14362a"],
  pine: ["#2a5e44", "#2f6b4c", "#26563f"],
  pineLight: ["#4f8f62", "#5a9a68", "#47825a"],
  // A test: the 4 teal shades of the pine in Alp's picture, from the shadow to the light.
  pineTeal: ["#213138", "#2d5656", "#317266", "#3d997a"],
  pineSnow: "#f4f8fc",
  // Snow on the pines: white on the lit left side, light blue on the shaded right side,
  // and a blue shadow line under each lump, so it stands out from the snow on the ground.
  treeSnowLit: "#ffffff",
  treeSnowShaded: "#d3e0ef",
  treeSnowShadow: "#9fb6d0",
  // The trunk of the big pines: the 3 browns of the pine in Alp's picture.
  trunk: "#683039",
  trunkLight: "#8e4839",
  trunkDark: "#3d2130",
  wreath: "#1f6b3a",
  cabinWall: "#7a4b32",
  cabinLog: "#5e3825",
  cabinLogLight: "#94603f",
  roof: "#4a2c22",
  door: "#3e2418",
  // The white trim around the door and the windows.
  trim: "#f2efe8",
  // Dark green shutters and red curtains on the windows.
  shutter: "#2e5a45",
  shutterLight: "#43795d",
  curtain: "#c8463c",
  // The flagstones of the path to the cabin: 4 warm stone tones, a lit top edge,
  // and the dark gaps between the stones.
  stone: ["#a39e98", "#b8b0a4", "#8f8c8a", "#c4bcae"],
  stoneLight: "#dcd6ca",
  stoneGap: "#6e6a68",
  // The red berries on the holly bushes and in the window boxes.
  berry: "#d6333a",
  chimney: "#6b6b75",
  smoke: "#c9ced8",
  snowflake: "#ffffff",
};

// Lights glow, so the night does not make them darker. That is why they are not in WINTER_COLORS.
const CHRISTMAS_LIGHT_COLORS = ["#ff4d4d", "#ffd84d", "#4dd2ff", "#7dff6a", "#ff7dd8"];
// The star on top of the Christmas tree, one fine pixel for each letter: l is the light side,
// y the yellow, and d the side in shade. The points are 1 fine pixel wide, so they look sharp.
const CHRISTMAS_STAR_COLORS = { l: "#fff6b8", y: "#ffd84a", d: "#e6a91f" };
const CHRISTMAS_STAR = [
  ".....l.....",
  ".....l.....",
  "....yld....",
  "....yld....",
  "yyylllyyydd",
  ".yyyllyyyd.",
  "..yyyyyyd..",
  "...yyydd...",
  "..yyy.ydd..",
  ".yy.....dd.",
];

const WINTER_PINES = [
  { x: 14, baseY: 182, height: 92 },
  { x: 50, baseY: 170, height: 62 },
  { x: 272, baseY: 168, height: 58 },
  { x: 302, baseY: 182, height: 96 },
];

// 2026-11-21: the Christmas tree is the small pine by the cabin, where Alp moved it in the edit mode.
const CHRISTMAS_TREE = { x: 155, baseY: 155, height: 32 };

// Where the lights hang, counted from the top of the Christmas tree, for a tree LIGHTS_TREE_HEIGHT tall.
// drawChristmasLights scales them to the real tree.
const LIGHTS_TREE_HEIGHT = 56;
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

// The parts of the winter scene, in the order they are drawn (see models.js).
// Each big pine has its own green (0, 1 or 2), so pines next to each other look different.
const WINTER_MODELS = [
  ...makeFarPineModels(),
  makeCabinModel(),
  makePathModel(),
  // Back to front, so a pine further back is drawn first. The layout follows Alp's edits of 2026-11-21:
  // the small Christmas tree by the cabin, a pine where the Christmas tree was, and a pine next to it.
  makeChristmasTreeModel(),
  makeBigPineModel("big pine 6", { x: 250, baseY: 164, height: 58 }, 1),
  makeBigPineModel("big pine 5", { x: 222, baseY: 168, height: 56 }, 2),
  makeBigPineModel("big pine 3", WINTER_PINES[2], 2),
  makeBigPineModel("big pine 2", WINTER_PINES[1], 1),
  makeBigPineModel("big pine 1", WINTER_PINES[0], 0),
  makeBigPineModel("big pine 4", WINTER_PINES[3], 0),
];

// All seasons have their shore at about y 140, so the shore stays level from season to season.
const SNOW_FIELD_TOP_Y = 140;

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

// getTopY gives the top edge at x. A join passes its own, so the edges of two seasons meet.
function drawSnowField(colors, fromX = 0, toX = WIDTH, getTopY = getSnowFieldTopY) {
  for (let x = fromX; x < toX; x += FINE_PIXEL) {
    const topY = getTopY(x);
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

// A dense pine forest along the horizon, in two rows. The back row is paler, because it is further
// away. The front row has needle strokes and snow. Under the pines, a dark row fills the gaps
// between them, and a slim line of snow runs along the ice, like the beach of the island in summer.
// fromX and toX limit the forest to a part of the width. The pines stand on the same places in every
// part of the world, so the forest goes on without a break. pseudoRandom picks each pine's green
// and height, the same in every frame.
function drawFarPines(colors, fromX = 0, toX = WIDTH) {
  getFarPineSpots(fromX, toX).forEach((spot) => drawFarPine(colors, spot));
  drawFarPineShore(colors, fromX, toX);
}

// Where the far pines stand: { isBack, x, baseY, height, seed } for each pine, the back row first.
// seed picks the pine's green.
function getFarPineSpots(fromX, toX) {
  const spots = [];
  const backFirstX = Math.floor((fromX - 3) / 5) * 5 + 3;
  for (let x = backFirstX; x < toX + 5; x += 5) {
    const height = 12 + Math.round(pseudoRandom(x, 9) * 10);
    spots.push({ isBack: true, x, baseY: HORIZON_Y - 2, height, seed: 8 });
  }
  const firstX = Math.floor((fromX - 1) / 4) * 4 + 1;
  for (let x = firstX; x < toX + 4; x += 4) {
    const height = 10 + Math.round(pseudoRandom(x, 5) * 10);
    spots.push({ isBack: false, x, baseY: HORIZON_Y - 1, height, seed: 6 });
  }
  return spots;
}

// One far pine. The back row is mixed toward the color of the far mountains, so it looks further away.
// Its snow is mixed less, so it still shows on every tree.
function drawFarPine(colors, spot) {
  const green = Math.floor(pseudoRandom(spot.x, spot.seed) * colors.pine.length);
  const pineColors = getWinterPineColors(colors, green);
  if (spot.isBack) {
    const paleColors = tintColors(pineColors, colors.farMountain, 0.45);
    paleColors.snowLit = mixColors(pineColors.snowLit, colors.farMountain, 0.15);
    paleColors.snowShaded = mixColors(pineColors.snowShaded, colors.farMountain, 0.15);
    drawPineTree(spot.x, spot.baseY, spot.height, paleColors);
  } else {
    drawPineTree(spot.x, spot.baseY, spot.height, pineColors);
  }
}

// Under the far pines: the dark row is 3 steps tall, so it covers the foot of the pines and the gaps
// between them. Under it, a slim line of snow.
function drawFarPineShore(colors, fromX = 0, toX = WIDTH) {
  ctx.fillStyle = getWinterPineColors(colors, 0).leavesDark;
  ctx.fillRect(fromX, HORIZON_Y - 4, toX - fromX, 3);
  ctx.fillStyle = colors.pineSnow;
  ctx.fillRect(fromX, HORIZON_Y - 1, toX - fromX, 1);
}

// The far pines of the scene itself as models, on the far layer. A far pine is at most
// 0.46 of its height wide on each side (see drawPineTree).
function makeFarPineModels() {
  return getFarPineSpots(0, WIDTH).map((spot, i) => {
    const halfWidth = Math.ceil(spot.height * 0.46);
    const box = { left: spot.x - halfWidth, top: spot.baseY - spot.height, width: 2 * halfWidth, height: spot.height };
    const name = `far pine ${i + 1}`;
    return makeModel(name, box, (colors) => drawFarPine(colors, spot), "far");
  });
}

// The cabin without its path. Its smoke and the window light on the snow move, so they are drawn
// in every frame. The box takes in the chimney smoke's start, the side wall and the snow along the walls.
function makeCabinModel() {
  const left = CABIN.centerX - CABIN.wallHalfWidth - 10;
  const top = getCabinRoofPeakY() - 8;
  const box = { left, top, width: CABIN.wallHalfWidth * 2 + CABIN.depth + 12, height: CABIN.baseY + 3 - top };
  const drawMovingParts = (colors, time, sky) => {
    drawChimneySmoke(colors, time);
    drawWindowLightOnSnow(sky.colors.starBrightness);
  };
  return makeModel("cabin", box, drawCabin, "front", drawMovingParts);
}

// The flagstone path from the door, with its kerbs and lanterns. The lanterns stand up to 4 steps
// right of the path.
function makePathModel() {
  let left = WIDTH;
  let right = 0;
  for (let distance = PATH_START; distance < PATH_LENGTH; distance += 1) {
    left = Math.min(left, getPathMiddleX(distance) - getPathHalfWidth(distance));
    right = Math.max(right, getPathMiddleX(distance) + getPathHalfWidth(distance) + 4);
  }
  const top = CABIN.baseY + PATH_START - 4;
  const box = { left: Math.floor(left), top, width: Math.ceil(right - left), height: HEIGHT - top };
  return makeModel("path", box, drawStonePath);
}

// A box around a swaying pine: its widest branches and its full height, with room for the sway.
function getSwayingPineBox(pine) {
  const branchLength = getPineMaxBranchLength(pine);
  return {
    left: Math.floor(pine.x - branchLength - 2),
    top: Math.floor(pine.baseY - pine.height - 2),
    width: Math.ceil(branchLength * 2 + 4),
    height: Math.ceil(pine.height + 2),
  };
}

// A big pine. It sways, so it is drawn in every frame. green picks one of the 3 greens.
function makeBigPineModel(name, pine, green) {
  const drawPine = (colors, time) => drawSwayingPine(name, pine, getWinterPineColors(colors, green), time);
  const model = makeModel(name, getSwayingPineBox(pine), drawNothing, "front", drawPine);
  model.makeVariant = (variant) => makeBigPineVariant(name, pine, green, variant);
  return model;
}

// How far apart in x the plans of two pine variants are, in grid steps (see makeBigPineVariant).
const PINE_VARIANT_SPACING = 37;

// A copy of a big pine with its own look. A pine's look comes from pseudoRandom with its x,
// so the copy plans a pine at another x, and moves it back to the pine's place when it draws it.
function makeBigPineVariant(name, pine, green, variant) {
  const shiftX = variant * PINE_VARIANT_SPACING;
  const plannedPine = { x: pine.x + shiftX, baseY: pine.baseY, height: pine.height };
  // The swaying pine caches its parts by name, so each variant needs its own name.
  const cacheName = name + "-variant-" + variant;
  const drawPine = (colors, time) => {
    ctx.save();
    ctx.translate(-shiftX, 0);
    drawSwayingPine(cacheName, plannedPine, getWinterPineColors(colors, green), time);
    ctx.restore();
  };
  return { box: getSwayingPineBox(pine), draw: drawNothing, drawEachFrame: drawPine };
}

// The Christmas tree, with its lights and the star. It is a pine like the big ones, with the same
// colors and snow. It sways, so it is drawn in every frame.
// Its copies look the same, because the lights hang on the branches of this one pine.
function makeChristmasTreeModel() {
  const drawTree = (colors, time) => {
    drawSwayingPine("christmas-tree", CHRISTMAS_TREE, getWinterPineColors(colors, 2), time);
    drawChristmasLights(time);
  };
  return makeModel("christmas tree", getSwayingPineBox(CHRISTMAS_TREE), drawNothing, "front", drawTree);
}

// The colors for a pine with snow, in one of the 3 greens (green is 0, 1 or 2).
// All winter pines use it: the big ones, the ones in the joins and the far ones.
function getWinterPineColors(colors, green) {
  const pineColors = {
    leavesShadow: colors.pineShadow[green],
    leavesDark: colors.pineDark[green],
    leaves: colors.pine[green],
    leavesLight: colors.pineLight[green],
    trunk: colors.trunk,
    trunkLight: colors.trunkLight,
    trunkDark: colors.trunkDark,
    snowLit: colors.treeSnowLit,
    snowShaded: colors.treeSnowShaded,
    snowShadow: colors.treeSnowShadow,
  };
  // A test: the teal of Alp's picture. Set it to false to see the 3 greens.
  const useTeal = true;
  if (useTeal) {
    pineColors.leavesShadow = colors.pineTeal[0];
    pineColors.leavesDark = colors.pineTeal[1];
    pineColors.leaves = colors.pineTeal[2];
    pineColors.leavesLight = colors.pineTeal[3];
  }
  return pineColors;
}

// Soft blue lines in the snow show where it is deeper.
function drawSnowDrifts(colors, fromX = 0, toX = WIDTH) {
  ctx.fillStyle = colors.snowShadow;
  for (let x = fromX; x < toX; x += FINE_PIXEL) {
    ctx.fillRect(x, SNOW_FIELD_TOP_Y + 14 + toFinePixel(Math.sin(x * 0.04) * 3), FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(x, SNOW_FIELD_TOP_Y + 36 + toFinePixel(Math.sin(x * 0.03 + 2) * 4), FINE_PIXEL, FINE_PIXEL);
  }
}

// Each light moves up and down with the branch it hangs on. The star sits on the trunk, so it stays still.
function drawChristmasLights(time) {
  const tree = CHRISTMAS_TREE;
  const topY = tree.baseY - tree.height;
  const tiers = getPineTiers(tree);
  const scale = tree.height / LIGHTS_TREE_HEIGHT;

  CHRISTMAS_LIGHTS.forEach((light, i) => {
    // Each light blinks at its own moment, and the colors move along the tree each second.
    if (Math.sin(time * 3 + i * 1.7) > -0.3) {
      const x = tree.x + toFinePixel(light.dx * scale);
      const y = topY + toFinePixel(light.dy * scale);
      // The tiers go from the lowest to the highest, so the first one at or above the light
      // is the one it hangs on. A light above all tiers hangs on the highest one.
      let tier = tiers.find((oneTier) => oneTier.y <= y);
      if (tier === undefined) {
        tier = tiers[tiers.length - 1];
      }
      const bend = getPineTierBend(tree, tier, time);
      ctx.fillStyle = CHRISTMAS_LIGHT_COLORS[(i + Math.floor(time)) % CHRISTMAS_LIGHT_COLORS.length];
      ctx.fillRect(x, y + getBranchBendOffset(tree, tier, bend, x), 1, 1);
    }
  });

  // A star on top. It is 11 fine pixels wide, so its middle column is on the spire at tree.x.
  // It sits low on the spire, so it touches the top branches.
  drawColorPicture(CHRISTMAS_STAR, CHRISTMAS_STAR_COLORS, tree.x - 2.5, topY - 2, FINE_PIXEL);
}

// The frozen lake and the snow field, without the details, for the strip between two seasons
// (see joins.js). getGroundTopY gives the top edge of the snow field.
function drawWinterBase(colors, time, fromX, toX, getGroundTopY) {
  drawWaterDownToBottom(colors.ice, SNOW_FIELD_TOP_Y + 6, fromX, toX);
  drawSnowField(colors, fromX, toX, getGroundTopY);
  drawSnowDrifts(colors, fromX, toX);
}

// The mountains and the far pines, for the strip between two seasons (see joins.js).
// Winter is never next to summer, but getHeightShare works here as in the other seasons.
function drawWinterFarLand(colors, fromX, toX, getHeightShare) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, colors.mountainSnow, colors, fromX, toX, getHeightShare);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, colors.mountainSnow, colors, fromX, toX, getHeightShare);
  drawFarPines(colors, fromX, toX);
}

// Everything in the winter scene that does not move.
function drawWinterLand(colors) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, colors.mountainSnow, colors);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, colors.mountainSnow, colors);
  drawFrozenLake(colors);
  drawModels(WINTER_MODELS, colors, "far");
  drawFarPineShore(colors);
  drawSnowField(colors);
  drawSnowDrifts(colors);
  drawModels(WINTER_MODELS, colors, "front");
}

function drawWinter(colors, time, sky) {
  drawCached("winter", colors, () => drawWinterLand(colors));
  // The smoke, the window light, the pines and the lights move, so they are drawn in every frame.
  drawModelsEachFrame(WINTER_MODELS, colors, time, sky, "front");
  drawFallingThings(snowflakes, time, {
    colors: [colors.snowflake],
    size: FINE_PIXEL,
    fallSpeed: 8,
    windSpeed: 2,
    swayWidth: 2,
  });
  drawPickedModel(WINTER_MODELS, colors, time, sky);
}
