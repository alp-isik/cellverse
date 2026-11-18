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
  cabinLogLight: "#94603f",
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

function drawSnowField(colors, fromX = 0, toX = WIDTH) {
  for (let x = fromX; x < toX; x += FINE_PIXEL) {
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
// fromX and toX limit the forest to a part of the width. The pines stand every 4 steps,
// on the same places in every part of the world, so the forest goes on without a break.
function drawFarPines(colors, fromX = 0, toX = WIDTH) {
  const pineColors = { leaves: colors.farPine, trunk: colors.farPine, snow: colors.pineSnow };
  const firstX = Math.floor((fromX - 1) / 4) * 4 + 1;
  for (let x = firstX; x < toX + 4; x += 4) {
    const height = 10 + Math.round(pseudoRandom(x, 5) * 10);
    drawPineTree(x, HORIZON_Y + 4, height, pineColors);
  }
  ctx.fillStyle = colors.farPine;
  ctx.fillRect(fromX, HORIZON_Y, toX - fromX, 3);
}

// Soft blue lines in the snow show where it is deeper.
function drawSnowDrifts(colors, fromX = 0, toX = WIDTH) {
  ctx.fillStyle = colors.snowShadow;
  for (let x = fromX; x < toX; x += FINE_PIXEL) {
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

// The right slope of the roof, seen from above: rows that go down to the right at 45 degrees,
// each as wide as the cabin is deep.
function drawRoofSlope(centerX, topY, bottomY, depth) {
  for (let y = topY; y < bottomY; y += FINE_PIXEL) {
    ctx.fillRect(centerX + (y - topY), y, depth, FINE_PIXEL);
  }
}

// The log cabin, seen from the front left: its front gable faces us and its right side goes back.
// depth is how far the side goes back, in grid steps.
const CABIN = { centerX: 101, wallHalfWidth: 14, wallTopY: 136, baseY: 152, overhang: 3, depth: 14 };

function getCabinRoofPeakY() {
  return CABIN.wallTopY + 1 - (CABIN.wallHalfWidth + CABIN.overhang);
}

// The chimney stands on the right slope of the roof.
function getChimneyX() {
  return CABIN.centerX + 9;
}

// The side wall goes back from the right corner of the front wall. It is in shade, so it is darker.
function drawCabinSide(colors) {
  const sideLeft = CABIN.centerX + CABIN.wallHalfWidth;
  ctx.fillStyle = colors.cabinLog;
  ctx.fillRect(sideLeft, CABIN.wallTopY, CABIN.depth, CABIN.baseY - CABIN.wallTopY);
  for (let y = CABIN.wallTopY + 2; y < CABIN.baseY; y += 3) {
    ctx.fillStyle = colors.roof;
    ctx.fillRect(sideLeft, y, CABIN.depth, FINE_PIXEL);
    ctx.fillStyle = colors.cabinWall;
    ctx.fillRect(sideLeft, y + FINE_PIXEL, CABIN.depth, FINE_PIXEL);
  }

  ctx.fillStyle = WINDOW_LIGHT_COLOR;
  ctx.fillRect(sideLeft + 5, CABIN.wallTopY + 4, 5, 5);
  ctx.fillStyle = colors.pineSnow;
  ctx.fillRect(sideLeft + 4, CABIN.wallTopY + 9, 7, 1);
}

// The right slope of the roof with snow on it, in shade, and a dark edge where it ends.
// Icicles hang from its lower edge.
function drawCabinRoofSlope(colors) {
  const peakY = getCabinRoofPeakY();
  const eaveY = CABIN.wallTopY + 1;
  ctx.fillStyle = colors.roof;
  drawRoofSlope(CABIN.centerX, peakY, eaveY, CABIN.depth);
  ctx.fillStyle = colors.snowShadow;
  drawRoofSlope(CABIN.centerX, peakY - 2, eaveY - 2, CABIN.depth);

  // pseudoRandom gives each icicle its own length, the same in every frame.
  ctx.fillStyle = colors.iceShine;
  const eaveLeft = CABIN.centerX + (eaveY - peakY);
  for (let x = eaveLeft + 1; x < eaveLeft + CABIN.depth; x += 2) {
    const length = toFinePixel(1 + pseudoRandom(x, 3) * 2);
    ctx.fillRect(x, eaveY, FINE_PIXEL, length);
  }
}

function drawChimney(colors) {
  const peakY = getCabinRoofPeakY();
  const chimneyX = getChimneyX();
  ctx.fillStyle = colors.chimney;
  ctx.fillRect(chimneyX, peakY - 5, 4, 9);
  ctx.fillStyle = colors.pineSnow;
  ctx.fillRect(chimneyX - FINE_PIXEL, peakY - 6, 5, 1);
}

// The front: snow on the roof, the dark roof edge, and the log wall with the gable on top.
// The roof is a few triangles on top of each other.
function drawCabinFront(colors) {
  const centerX = CABIN.centerX;
  const left = centerX - CABIN.wallHalfWidth;
  const width = CABIN.wallHalfWidth * 2;
  const peakY = getCabinRoofPeakY();

  // Snow on the front edge of the roof, lit on the left, in shade on the right.
  ctx.fillStyle = colors.pineSnow;
  drawGable(centerX, peakY - 2, CABIN.wallTopY - 1);
  ctx.fillStyle = colors.snowShadow;
  for (let y = peakY - 2; y < CABIN.wallTopY - 1; y += FINE_PIXEL) {
    ctx.fillRect(centerX, y, y - (peakY - 2), FINE_PIXEL);
  }
  ctx.fillStyle = colors.roof;
  drawGable(centerX, peakY, CABIN.wallTopY + 1);

  // The log walls, with a dark line between the logs.
  ctx.fillStyle = colors.cabinWall;
  drawGable(centerX, peakY + 3, CABIN.wallTopY + 1);
  ctx.fillRect(left, CABIN.wallTopY, width, CABIN.baseY - CABIN.wallTopY);
  // Each log has a dark line under it and a light top edge, so the logs look round.
  for (let y = peakY + 6; y < CABIN.baseY; y += 3) {
    const halfWidth = Math.min(CABIN.wallHalfWidth, y - (peakY + 3));
    ctx.fillStyle = colors.cabinLog;
    ctx.fillRect(centerX - halfWidth, y, halfWidth * 2, FINE_PIXEL);
    ctx.fillStyle = colors.cabinLogLight;
    ctx.fillRect(centerX - halfWidth, y + FINE_PIXEL, halfWidth * 2, FINE_PIXEL);
  }
  ctx.fillStyle = colors.cabinLog;
  // The log ends stick out at the corners.
  for (let y = CABIN.wallTopY + 1; y < CABIN.baseY; y += 3) {
    ctx.fillRect(left - 1, y, 1, 2);
    ctx.fillRect(left + width, y, 1, 2);
  }

  // Icicles hang from the front edges of the roof.
  ctx.fillStyle = colors.iceShine;
  ctx.fillRect(left - 2, CABIN.wallTopY + 1, FINE_PIXEL, 1.5);
  ctx.fillRect(left + width + 1.5, CABIN.wallTopY + 1, FINE_PIXEL, 1.5);
}

// The door with its frame, a handle, and a Christmas wreath. The windows glow, with snow on the sills.
function drawCabinDoorAndWindows(colors) {
  const left = CABIN.centerX - CABIN.wallHalfWidth;
  const peakY = getCabinRoofPeakY();
  const doorX = left + 4;
  const doorTopY = CABIN.baseY - 11;

  ctx.fillStyle = colors.cabinLog;
  ctx.fillRect(doorX - FINE_PIXEL, doorTopY - FINE_PIXEL, 7, 11.5);
  ctx.fillStyle = colors.door;
  ctx.fillRect(doorX, doorTopY, 6, 11);
  ctx.fillStyle = colors.smoke;
  ctx.fillRect(doorX + 4.5, doorTopY + 6, FINE_PIXEL, FINE_PIXEL);
  ctx.fillStyle = colors.christmasTree;
  drawCircle(doorX + 3, doorTopY + 3, 1.5);
  ctx.fillStyle = colors.door;
  ctx.fillRect(doorX + 2.5, doorTopY + 2.5, 1, 1);
  ctx.fillStyle = CHRISTMAS_LIGHT_COLORS[0];
  ctx.fillRect(doorX + 3, doorTopY + 4.5, FINE_PIXEL, FINE_PIXEL);

  const windowX = left + 16;
  const windowY = CABIN.wallTopY + 4;
  ctx.fillStyle = WINDOW_LIGHT_COLOR;
  ctx.fillRect(windowX, windowY, 8, 6);
  ctx.fillRect(CABIN.centerX - 2, peakY + 9, 4, 4);
  ctx.fillStyle = colors.cabinLog;
  ctx.fillRect(windowX + 4 - FINE_PIXEL, windowY, 1, 6);
  ctx.fillRect(windowX, windowY + 3 - FINE_PIXEL, 8, 1);
  ctx.fillStyle = colors.pineSnow;
  ctx.fillRect(windowX - 1, windowY + 6, 10, 1);
  ctx.fillRect(CABIN.centerX - 3, peakY + 13, 6, FINE_PIXEL);
}

// The door of the cabin, for the lantern, the path and the light at night.
function getCabinDoorX() {
  return CABIN.centerX - CABIN.wallHalfWidth + 4;
}

// A small lantern on the wall next to the door. Its light glows, so it is not tinted.
function drawLantern(colors) {
  const x = getCabinDoorX() + 8;
  const y = CABIN.baseY - 9;
  ctx.fillStyle = colors.door;
  ctx.fillRect(x, y - 1, 1.5, FINE_PIXEL);
  ctx.fillRect(x, y, 1.5, 2);
  ctx.fillStyle = WINDOW_LIGHT_COLOR;
  ctx.fillRect(x + FINE_PIXEL, y + FINE_PIXEL, FINE_PIXEL, 1);
}

// A trodden path from the door down through the snow: two soft blue edges with footprints between them.
// It gets wider as it comes closer, and it bends a little.
function drawSnowPath(colors) {
  const startX = getCabinDoorX() + 3;
  ctx.fillStyle = colors.snowShadow;
  for (let y = CABIN.baseY + 1; y < HEIGHT; y += FINE_PIXEL) {
    const distance = y - CABIN.baseY;
    const middleX = startX - distance * 0.5 + Math.sin(distance * 0.15) * 3;
    const halfWidth = 3 + distance * 0.12;
    ctx.fillRect(toFinePixel(middleX - halfWidth), y, FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(toFinePixel(middleX + halfWidth), y, FINE_PIXEL, FINE_PIXEL);
    // A footprint every few rows, left and right in turn.
    const step = Math.round(distance / FINE_PIXEL);
    if (step % 7 === 0) {
      let side = 1;
      if ((step / 7) % 2 === 0) {
        side = -1;
      }
      ctx.fillRect(toFinePixel(middleX + side * 1.2), y, 1, FINE_PIXEL);
    }
  }
}

// A stack of firewood by the left wall, with snow on top. The log ends show as light dots.
function drawFirewood(colors) {
  const right = CABIN.centerX - CABIN.wallHalfWidth - 2;
  const topY = CABIN.baseY - 6;
  ctx.fillStyle = colors.cabinLog;
  ctx.fillRect(right - 7, topY, 7, 6);
  ctx.fillStyle = colors.cabinWall;
  for (let y = topY + 1; y < CABIN.baseY; y += 1.5) {
    for (let x = right - 6.5; x < right; x += 1.5) {
      ctx.fillRect(x, y, 1, 1);
    }
  }
  ctx.fillStyle = colors.pineSnow;
  ctx.fillRect(right - 7.5, topY - 1, 8, 1);
}

// The whole cabin. The parts at the back go first, so the front covers them.
function drawCabin(colors) {
  drawCabinSide(colors);
  drawCabinRoofSlope(colors);
  drawChimney(colors);
  drawCabinFront(colors);
  drawCabinDoorAndWindows(colors);
  drawLantern(colors);
  drawFirewood(colors);
  drawSnowPath(colors);

  // Snow piles up along the bottom of the walls.
  const left = CABIN.centerX - CABIN.wallHalfWidth;
  ctx.fillStyle = colors.pineSnow;
  ctx.fillRect(left - 10, CABIN.baseY - 1, CABIN.wallHalfWidth * 2 + CABIN.depth + 12, 2);
  ctx.fillRect(left + 12, CABIN.baseY - 2, 6, 1);
}

// Round smoke puffs rise from the chimney, drift right, grow and fade away.
function drawChimneySmoke(colors, time) {
  const chimneyTopY = getCabinRoofPeakY() - 6;
  ctx.fillStyle = colors.smoke;
  for (let i = 0; i < 6; i++) {
    // age goes from 0 (just out of the chimney) to 1 (gone).
    const age = (time * 0.3 + i / 6) % 1;
    const radius = 1 + age * 2;
    const x = getChimneyX() + 2 + age * 12 + Math.sin(age * 6 + i) * 2;
    const y = chimneyTopY - 2 - age * 28;
    ctx.globalAlpha = 1 - age * 0.85;
    drawCircle(toFinePixel(x), toFinePixel(y), radius);
  }
  ctx.globalAlpha = 1;
}

// How far the window light reaches over the snow, in grid steps.
const WINDOW_LIGHT_REACH = 10;

// At night, warm light from the windows and the lantern falls on the snow in front of the cabin.
// It gets wider and fainter further from the wall, so it fades into the snow.
// brightness goes from 0 (day) to 1 (night).
function drawWindowLightOnSnow(brightness) {
  if (brightness <= 0) {
    return;
  }
  const lightX = getCabinDoorX() + 13;
  ctx.fillStyle = WINDOW_LIGHT_COLOR;
  for (let y = CABIN.baseY + 1; y < CABIN.baseY + WINDOW_LIGHT_REACH; y += FINE_PIXEL) {
    const distanceShare = (y - CABIN.baseY) / WINDOW_LIGHT_REACH;
    const halfWidth = 6 + distanceShare * 10;
    ctx.globalAlpha = brightness * 0.3 * (1 - distanceShare);
    ctx.fillRect(toFinePixel(lightX - halfWidth), y, toFinePixel(halfWidth * 2), FINE_PIXEL);
  }
  ctx.globalAlpha = 1;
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

// The mountains, frozen lake, far pines and snow field, without the details, for the strip
// between two seasons (see joins.js).
function drawWinterBase(colors, time, fromX, toX) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, colors.mountainSnow, fromX, toX);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, colors.mountainSnow, fromX, toX);
  drawBands(colors.ice, HORIZON_Y, SNOW_FIELD_TOP_Y + 6, fromX, toX);
  drawFarPines(colors, fromX, toX);
  drawSnowField(colors, fromX, toX);
  drawSnowDrifts(colors, fromX, toX);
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

  const pineColors = {
    leaves: colors.pine,
    leavesLight: colors.pineLight,
    leavesDark: colors.pineDark,
    trunk: colors.trunk,
    snow: colors.pineSnow,
    snowShade: colors.snowShadow,
  };
  WINTER_PINES.forEach((pine, i) => {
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
