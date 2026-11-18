// Winter: snowy mountains behind a frozen lake, a pine forest, a log cottage and a Christmas tree.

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
  // All pines come in 3 greens, like the 3 leaf colors of the autumn forest.
  // Each pine picks one place in these lists: its dark, middle and light shade.
  pineDark: ["#163a2c", "#1a4232", "#14362a"],
  pine: ["#2a5e44", "#2f6b4c", "#26563f"],
  pineLight: ["#4f8f62", "#5a9a68", "#47825a"],
  pineSnow: "#f4f8fc",
  trunk: "#4a3328",
  christmasTree: "#1f6b3a",
  christmasTreeLight: "#3a9a58",
  christmasTreeDark: "#124a28",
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
const CHRISTMAS_STAR_COLOR = "#ffe066";

// The star on top of the Christmas tree, one grid step for each "#".
const CHRISTMAS_STAR = ["..#..", ".###.", "#####", ".###.", ".#.#."];

const WINTER_PINES = [
  { x: 14, baseY: 182, height: 92 },
  { x: 50, baseY: 170, height: 62 },
  { x: 272, baseY: 168, height: 58 },
  { x: 302, baseY: 182, height: 96 },
];

const CHRISTMAS_TREE = { x: 222, baseY: 168, height: 56 };
const LIGHT_SPREAD = 1.3;

// Where the lights hang, counted from the top of the Christmas tree.
// The tree is wider than these numbers, so drawChristmasLights spreads them out with LIGHT_SPREAD.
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
  const backFirstX = Math.floor((fromX - 3) / 5) * 5 + 3;
  for (let x = backFirstX; x < toX + 5; x += 5) {
    const green = Math.floor(pseudoRandom(x, 8) * colors.pine.length);
    const paleGreen = mixColors(colors.pine[green], colors.farMountain, 0.45);
    const height = 12 + Math.round(pseudoRandom(x, 9) * 10);
    drawPineTree(x, HORIZON_Y - 2, height, { leaves: paleGreen, trunk: paleGreen, snow: colors.pineSnow });
  }

  const firstX = Math.floor((fromX - 1) / 4) * 4 + 1;
  for (let x = firstX; x < toX + 4; x += 4) {
    const green = Math.floor(pseudoRandom(x, 6) * colors.pine.length);
    const height = 10 + Math.round(pseudoRandom(x, 5) * 10);
    drawPineTree(x, HORIZON_Y - 1, height, {
      leaves: colors.pine[green],
      leavesLight: colors.pineLight[green],
      leavesDark: colors.pineDark[green],
      trunk: colors.pineDark[green],
      snow: colors.pineSnow,
    });
  }

  // The dark row is 3 steps tall, so it covers the trunks and the gaps between them.
  ctx.fillStyle = colors.pineDark[0];
  ctx.fillRect(fromX, HORIZON_Y - 4, toX - fromX, 3);
  ctx.fillStyle = colors.pineSnow;
  ctx.fillRect(fromX, HORIZON_Y - 1, toX - fromX, 1);
}

// The colors for a big pine with snow, in one of the 3 greens (green is 0, 1 or 2).
// The pines in the scene and in the joins use it.
function getWinterPineColors(colors, green) {
  return {
    leaves: colors.pine[green],
    leavesLight: colors.pineLight[green],
    leavesDark: colors.pineDark[green],
    trunk: colors.trunk,
    snow: colors.pineSnow,
    snowShade: colors.snowShadow,
  };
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

  CHRISTMAS_LIGHTS.forEach((light, i) => {
    // Each light blinks at its own moment, and the colors move along the tree each second.
    if (Math.sin(time * 3 + i * 1.7) > -0.3) {
      const x = tree.x + Math.round(light.dx * LIGHT_SPREAD);
      const y = topY + light.dy;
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

  // A star on top.
  ctx.fillStyle = CHRISTMAS_STAR_COLOR;
  drawPixelPicture(CHRISTMAS_STAR, tree.x - 2, topY - 4);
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
  drawMountains(FAR_MOUNTAINS, colors.farMountain, colors.mountainSnow, fromX, toX, getHeightShare);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, colors.mountainSnow, fromX, toX, getHeightShare);
  drawFarPines(colors, fromX, toX);
}

// Everything in the winter scene that does not move.
function drawWinterLand(colors) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, colors.mountainSnow);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, colors.mountainSnow);
  drawFrozenLake(colors);
  drawFarPines(colors);
  drawSnowField(colors);
  drawSnowDrifts(colors);
  drawCabin(colors);
}

function drawWinter(colors, time, sky) {
  drawCached("winter", colors, () => drawWinterLand(colors));
  // The smoke, the trees and the lights move, so they are drawn in every frame.
  drawChimneySmoke(colors, time);
  drawWindowLightOnSnow(sky.colors.starBrightness);

  // Each big pine has its own green, so pines next to each other look different.
  WINTER_PINES.forEach((pine, i) => {
    const pineColors = getWinterPineColors(colors, i % colors.pine.length);
    drawSwayingPine("winter-pine-" + i, pine, pineColors, time);
  });

  const christmasColors = {
    leaves: colors.christmasTree,
    leavesLight: colors.christmasTreeLight,
    leavesDark: colors.christmasTreeDark,
    trunk: colors.trunk,
  };
  drawSwayingPine("christmas-tree", CHRISTMAS_TREE, christmasColors, time);
  drawChristmasLights(time);
  drawFallingThings(snowflakes, time, {
    colors: [colors.snowflake],
    size: FINE_PIXEL,
    fallSpeed: 8,
    windSpeed: 2,
    swayWidth: 2,
  });
}
