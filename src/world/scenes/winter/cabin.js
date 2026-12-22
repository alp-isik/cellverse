// The house in the winter scene: a brown log cottage on a low stone base, with white window frames.
// It has the shape of an English cottage: a single window, an arched door and a wide window on the
// ground floor, a wide window on the side, and one big window in the gable.
// Also its lantern, firewood, steps, chimney smoke and window light. The path to it is in cabin-path.js.

import { FINE_PIXEL, ctx, drawLight, toFinePixel } from "../../drawing/canvas.js";
import { pseudoRandom } from "../../../core/math.js";
import { drawCircle } from "../../drawing/shapes.js";
import { drawBush } from "../../plants/far-forest.js";
import { getWindStrength } from "../../weather/wind.js";

// The window light glows, so the night does not make it darker. That is why it is not in WINTER_COLORS.
export const WINDOW_LIGHT_COLOR = "#ffc861";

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

// The house, seen from the front left: its front gable faces us and its right side goes back.
// wallTopY is the top of the ground floor. depth is how far the side goes back, in grid steps.
export const CABIN = {
  centerX: 104,
  wallHalfWidth: 17,
  wallTopY: 140,
  baseY: 156,
  overhang: 3,
  depth: 16,
};

// The middle of the door. It stands a little left of the middle of the house, so a single window fits
// on its left and a wide window on its right. The lantern and the path start from it.
export const DOOR_CENTER_X = CABIN.centerX - 3.5;

export function getCabinRoofPeakY() {
  return CABIN.wallTopY + 1 - (CABIN.wallHalfWidth + CABIN.overhang);
}

// The chimney stands on the right slope of the roof.
function getChimneyX() {
  return CABIN.centerX + 10;
}

// One flagstone with cut corners, so it looks rounded, and a lit top edge.
// Some have a dusting of snow on their top left. The stone walls, the steps and the path use it.
export function drawFlagstone(colors, x, y, width, height, tone, hasSnow) {
  ctx.fillStyle = colors.stone[tone];
  ctx.fillRect(x + FINE_PIXEL, y, width - 2 * FINE_PIXEL, height);
  ctx.fillRect(x, y + FINE_PIXEL, width, height - 2 * FINE_PIXEL);
  ctx.fillStyle = colors.stoneLight;
  ctx.fillRect(x + FINE_PIXEL, y, width - 2 * FINE_PIXEL, FINE_PIXEL);
  if (hasSnow) {
    ctx.fillStyle = colors.pineSnow;
    ctx.fillRect(x + FINE_PIXEL, y, toFinePixel(width / 2), FINE_PIXEL);
  }
}

// A wall of stones in rows, 2 steps tall each, with dark gaps between them. Each row starts at
// another place, so the gaps do not line up. pseudoRandom picks each stone's width and tone, the same
// in every frame. seed makes each wall different.
function drawStoneWall(colors, left, topY, width, height, seed) {
  ctx.fillStyle = colors.stoneGap;
  ctx.fillRect(left, topY, width, height);
  let row = 0;
  for (let y = topY; y < topY + height; y += 2) {
    const rowHeight = Math.min(2, topY + height - y);
    let x = left - (row % 2) * 2;
    let stone = 0;
    while (x < left + width) {
      const stoneWidth = toFinePixel(3 + pseudoRandom(stone + seed, row + 11) * 2);
      const fromX = Math.max(x, left);
      const toX = Math.min(x + stoneWidth, left + width);
      const tone = Math.floor(pseudoRandom(row + 12, stone + seed) * colors.stone.length);
      if (toX - fromX >= 1 && rowHeight >= 1) {
        drawFlagstone(
          colors,
          fromX,
          y,
          toX - fromX - FINE_PIXEL,
          rowHeight - FINE_PIXEL,
          tone,
          false,
        );
      }
      x += stoneWidth;
      stone++;
    }
    row++;
  }
}

// How tall the stone base under the log walls is, in grid steps.
const STONE_BASE_HEIGHT = 2;

// Brown logs lying on top of each other, 3 steps tall each. Each log has a dark line under it and a light
// top edge, so the logs look round.
function drawLogWall(colors, left, topY, width, height) {
  ctx.fillStyle = colors.cabinWall;
  ctx.fillRect(left, topY, width, height);
  for (let y = topY + 2; y < topY + height; y += 3) {
    ctx.fillStyle = colors.cabinLog;
    ctx.fillRect(left, y, width, FINE_PIXEL);
    ctx.fillStyle = colors.cabinLogLight;
    ctx.fillRect(left, y + FINE_PIXEL, width, FINE_PIXEL);
  }
}

// The side wall goes back from the right corner of the front wall: logs on a stone base, in shade,
// so a dark layer lies over it. It has a wide window with shutters, like the one in the gable.
function drawCabinSide(colors) {
  const sideLeft = CABIN.centerX + CABIN.wallHalfWidth;
  const logBottomY = CABIN.baseY - STONE_BASE_HEIGHT;
  drawLogWall(colors, sideLeft, CABIN.wallTopY, CABIN.depth, logBottomY - CABIN.wallTopY);
  drawStoneWall(colors, sideLeft, logBottomY, CABIN.depth, STONE_BASE_HEIGHT, 40);
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = colors.roof;
  ctx.fillRect(sideLeft, CABIN.wallTopY, CABIN.depth, CABIN.baseY - CABIN.wallTopY);
  ctx.globalAlpha = 1;

  drawCottageWindow(colors, toFinePixel(sideLeft + CABIN.depth / 2 - 4), CABIN.wallTopY + 4, 8, 6);
}

// Curtains tied back in the two top corners of a window: a cloth triangle on each side,
// wide at the top and narrow at the bottom. size is how wide each one is at the top.
function drawCurtains(colors, windowX, windowY, windowWidth, size) {
  ctx.fillStyle = colors.curtain;
  for (let row = 0; row < size * 2; row += FINE_PIXEL) {
    const width = toFinePixel(size - row / 2) + FINE_PIXEL;
    ctx.fillRect(windowX, windowY + row, width, FINE_PIXEL);
    ctx.fillRect(windowX + windowWidth - width, windowY + row, width, FINE_PIXEL);
  }
}

// The snow hangs over the dark front edge of the roof in soft round scallops, like icing on a cake.
// On the left slope it is lit. On the right slope it is in shade.
function drawRoofIcing(colors) {
  const peakY = getCabinRoofPeakY();
  const edgeLength = CABIN.wallHalfWidth + CABIN.overhang;
  // distance is how far a column is from the middle. There, the dark edge starts distance below the peak.
  // It stops 1 step before the corner, so no snow hangs below the eave.
  for (let distance = 1; distance < edgeLength - 1; distance += FINE_PIXEL) {
    // A wave makes round scallops about 4 steps apart, 0 to 1.5 steps deep.
    const depth = toFinePixel(0.75 + 0.75 * Math.sin(distance * 1.6));
    if (depth <= 0) {
      continue;
    }
    const edgeY = peakY + distance;
    ctx.fillStyle = colors.pineSnow;
    ctx.fillRect(CABIN.centerX - distance, edgeY, FINE_PIXEL, depth);
    ctx.fillStyle = colors.snowShadow;
    ctx.fillRect(CABIN.centerX + distance - FINE_PIXEL, edgeY, FINE_PIXEL, depth);
  }
}

// Dark green wooden shutters, open, on both sides of a window, with a light top edge.
// A narrow window gets narrower shutters, so they do not look too heavy for it.
function drawShutters(colors, windowX, windowY, windowWidth, windowHeight) {
  let shutterWidth = 1.5;
  if (windowWidth < 7) {
    shutterWidth = 1;
  }
  [windowX - shutterWidth - FINE_PIXEL, windowX + windowWidth + FINE_PIXEL].forEach((x) => {
    ctx.fillStyle = colors.shutter;
    ctx.fillRect(x, windowY, shutterWidth, windowHeight);
    ctx.fillStyle = colors.shutterLight;
    ctx.fillRect(x, windowY, shutterWidth, FINE_PIXEL);
    ctx.fillRect(x, windowY + windowHeight / 2, shutterWidth, FINE_PIXEL);
  });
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

// A stone chimney with snow on top, on the right slope of the roof.
function drawChimney(colors) {
  const peakY = getCabinRoofPeakY();
  const chimneyX = getChimneyX();
  drawStoneWall(colors, chimneyX, peakY - 5, 4, 10, 60);
  ctx.fillStyle = colors.pineSnow;
  ctx.fillRect(chimneyX - FINE_PIXEL, peakY - 6, 5, 1);
}

// The front: snow on the roof, the dark roof edge, the log gable and walls, and the stone base.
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

  drawLogGable(colors);
  const logBottomY = CABIN.baseY - STONE_BASE_HEIGHT;
  drawLogWall(colors, left, CABIN.wallTopY, width, logBottomY - CABIN.wallTopY);
  drawStoneWall(colors, left, logBottomY, width, STONE_BASE_HEIGHT, 0);
  drawLogEnds(colors);

  // Icicles hang from the front edges of the roof.
  ctx.fillStyle = colors.iceShine;
  ctx.fillRect(left - 2, CABIN.wallTopY + 1, FINE_PIXEL, 1.5);
  ctx.fillRect(left + width + 1.5, CABIN.wallTopY + 1, FINE_PIXEL, 1.5);

  drawRoofIcing(colors);
}

// The gable above the ground floor, in logs. Each log is as wide as the gable is at its height.
function drawLogGable(colors) {
  const centerX = CABIN.centerX;
  const gableTopY = getCabinRoofPeakY() + 3;
  ctx.fillStyle = colors.cabinWall;
  drawGable(centerX, gableTopY, CABIN.wallTopY + 1);
  for (let y = gableTopY + 3; y < CABIN.wallTopY; y += 3) {
    const halfWidth = y - gableTopY;
    ctx.fillStyle = colors.cabinLog;
    ctx.fillRect(centerX - halfWidth, y, halfWidth * 2, FINE_PIXEL);
    ctx.fillStyle = colors.cabinLogLight;
    ctx.fillRect(centerX - halfWidth, y + FINE_PIXEL, halfWidth * 2, FINE_PIXEL);
  }
}

// The log ends stick out at both front corners, every 3 steps.
function drawLogEnds(colors) {
  const left = CABIN.centerX - CABIN.wallHalfWidth;
  const right = CABIN.centerX + CABIN.wallHalfWidth;
  ctx.fillStyle = colors.cabinLog;
  for (let y = CABIN.wallTopY + 1; y < CABIN.baseY - STONE_BASE_HEIGHT; y += 3) {
    ctx.fillRect(left - 1, y, 1, 2);
    ctx.fillRect(right, y, 1, 2);
  }
}

// Fills a shape with straight sides and a round top, like an arched door, one fine row at a time.
// topY is the top of the arch.
function drawArch(centerX, topY, width, height, color) {
  const radius = width / 2;
  ctx.fillStyle = color;
  for (let row = 0; row < height; row += FINE_PIXEL) {
    let halfWidth = radius;
    if (row < radius) {
      const rise = radius - row - FINE_PIXEL / 2;
      halfWidth = Math.sqrt(radius * radius - rise * rise);
    }
    const left = toFinePixel(centerX - halfWidth);
    ctx.fillRect(
      left,
      topY + row,
      toFinePixel(centerX + halfWidth) - left + FINE_PIXEL,
      FINE_PIXEL,
    );
  }
}

// The door: an arched wooden door with planks, a handle and a Christmas wreath, in a white arch frame.
function drawArchedDoor(colors) {
  const centerX = DOOR_CENTER_X;
  const topY = CABIN.baseY - 12;
  drawArch(centerX, topY - 1, 9, 13, colors.trim);
  drawArch(centerX, topY, 7, 12, colors.door);
  ctx.fillStyle = colors.roof;
  ctx.fillRect(centerX - 2, topY + 1.5, FINE_PIXEL, 10.5);
  ctx.fillRect(centerX + 1.5, topY + 1.5, FINE_PIXEL, 10.5);
  ctx.fillStyle = colors.smoke;
  ctx.fillRect(centerX + 2.5, topY + 7, FINE_PIXEL, FINE_PIXEL);
  ctx.fillStyle = colors.wreath;
  drawCircle(centerX, topY + 4.5, 1.5);
  ctx.fillStyle = colors.door;
  ctx.fillRect(centerX - FINE_PIXEL, topY + 4, 1, 1);
  ctx.fillStyle = colors.berry;
  ctx.fillRect(centerX, topY + 6, FINE_PIXEL, FINE_PIXEL);
}

// A window box under a window: greens with red berries, a little snow, and the wooden box.
function drawWindowBox(colors, windowX, boxY, windowWidth) {
  ctx.fillStyle = colors.pine[1];
  ctx.fillRect(windowX - FINE_PIXEL, boxY, windowWidth + 1, 1);
  ctx.fillStyle = colors.berry;
  ctx.fillRect(windowX + 1.5, boxY, FINE_PIXEL, FINE_PIXEL);
  ctx.fillRect(windowX + windowWidth - 2, boxY, FINE_PIXEL, FINE_PIXEL);
  ctx.fillStyle = colors.pineSnow;
  ctx.fillRect(windowX + windowWidth / 2 - 1, boxY, 2, FINE_PIXEL);
  ctx.fillStyle = colors.trim;
  ctx.fillRect(windowX - 1, boxY + 1, windowWidth + 2, 1.5);
  ctx.fillStyle = colors.snowShadow;
  ctx.fillRect(windowX - 1, boxY + 2, windowWidth + 2, FINE_PIXEL);
}

// The glass of one sash: the warm light, curtains in its top corners, and a white cross.
function drawWindowSash(colors, x, y, width, height) {
  drawLight(() => {
    ctx.fillStyle = WINDOW_LIGHT_COLOR;
    ctx.fillRect(x, y, width, height);
  });
  // Narrow sashes get small curtains, so the light still shows.
  let curtainSize = 2;
  if (width < 7) {
    curtainSize = 1;
  }
  drawCurtains(colors, x, y, width, curtainSize);
  ctx.fillStyle = colors.trim;
  ctx.fillRect(toFinePixel(x + width / 2) - FINE_PIXEL, y, 1, height);
  ctx.fillRect(x, toFinePixel(y + height / 2) - FINE_PIXEL, width, 1);
}

// A window in a white frame, with shutters on both sides and a window box under it.
function drawCottageWindow(colors, windowX, windowY, width, height) {
  drawShutters(colors, windowX, windowY, width, height);
  ctx.fillStyle = colors.trim;
  ctx.fillRect(windowX - FINE_PIXEL, windowY - FINE_PIXEL, width + 1, height + 1);
  drawWindowSash(colors, windowX, windowY, width, height);
  drawWindowBox(colors, windowX, windowY + height, width);
}

// The ground floor: a single window, the arched door, and a wide window like the one in the gable.
// All windows have shutters. One big window in the gable.
function drawCabinDoorAndWindows(colors) {
  const centerX = CABIN.centerX;
  drawArchedDoor(colors);
  drawCottageWindow(colors, centerX - 15, CABIN.wallTopY + 4, 5, 6);
  drawCottageWindow(colors, centerX + 6, CABIN.wallTopY + 4, 8, 6);
  drawCottageWindow(colors, centerX - 4, CABIN.wallTopY - 8, 8, 5.5);
}

// 2 stone steps up to the door, and a holly bush with snow and red berries on each side.
function drawEntrance(colors) {
  const centerX = DOOR_CENTER_X;
  ctx.fillStyle = colors.stoneGap;
  ctx.fillRect(centerX - 6.5, CABIN.baseY - 1, 13, 3.5);
  drawFlagstone(colors, centerX - 5, CABIN.baseY - FINE_PIXEL, 10, 1.5, 3, false);
  drawFlagstone(colors, centerX - 6, CABIN.baseY + 1, 12, 1.5, 0, false);

  [centerX - 9, centerX + 9].forEach((bushX) => {
    drawBush(bushX, CABIN.baseY + 2, 2.5, [
      colors.pineDark[1],
      colors.pine[1],
      colors.pineLight[1],
    ]);
    ctx.fillStyle = colors.pineSnow;
    ctx.fillRect(bushX - 1.5, CABIN.baseY - 3, 3, FINE_PIXEL);
    ctx.fillRect(bushX - 1, CABIN.baseY - 3.5, 2, FINE_PIXEL);
    ctx.fillStyle = colors.berry;
    ctx.fillRect(bushX - 1, CABIN.baseY - 1.5, FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(bushX + 1, CABIN.baseY - 1, FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(bushX, CABIN.baseY + FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
  });
}

// A small lantern on the wall next to the door. Its light glows, so it is not tinted.
function drawLantern(colors) {
  const x = DOOR_CENTER_X + 5;
  const y = CABIN.baseY - 9;
  ctx.fillStyle = colors.door;
  ctx.fillRect(x, y - 1, 1.5, FINE_PIXEL);
  ctx.fillRect(x, y, 1.5, 2);
  drawLight(() => {
    ctx.fillStyle = WINDOW_LIGHT_COLOR;
    ctx.fillRect(x + FINE_PIXEL, y + FINE_PIXEL, FINE_PIXEL, 1);
  });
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
export function drawCabin(colors) {
  drawCabinSide(colors);
  drawCabinRoofSlope(colors);
  drawChimney(colors);
  drawCabinFront(colors);
  drawCabinDoorAndWindows(colors);
  drawLantern(colors);
  drawFirewood(colors);

  // Snow piles up along the bottom of the walls.
  const left = CABIN.centerX - CABIN.wallHalfWidth;
  ctx.fillStyle = colors.pineSnow;
  ctx.fillRect(left - 10, CABIN.baseY - 1, CABIN.wallHalfWidth * 2 + CABIN.depth + 12, 2);

  // The steps go after the snow, so they lie on top of it. The path is its own model (see winter.js),
  // drawn right after the cabin.
  drawEntrance(colors);
}

// Round smoke puffs rise from the chimney, drift right, grow and fade away. A stronger wind blows
// them further to the right and keeps them lower (see wind.js). In calm or light wind, windStrength is 1.
export function drawChimneySmoke(colors, time) {
  const chimneyTopY = getCabinRoofPeakY() - 6;
  const windStrength = getWindStrength();
  ctx.fillStyle = colors.smoke;
  for (let i = 0; i < 6; i++) {
    // age goes from 0 (just out of the chimney) to 1 (gone).
    const age = (time * 0.3 + i / 6) % 1;
    const radius = 1 + age * 2;
    const x = getChimneyX() + 2 + age * 12 * windStrength + Math.sin(age * 6 + i) * 2;
    const y = chimneyTopY - 2 - (age * 28) / windStrength;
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
export function drawWindowLightOnSnow(brightness) {
  if (brightness <= 0) {
    return;
  }
  const lightX = CABIN.centerX;
  ctx.fillStyle = WINDOW_LIGHT_COLOR;
  for (let y = CABIN.baseY + 1; y < CABIN.baseY + WINDOW_LIGHT_REACH; y += FINE_PIXEL) {
    const distanceShare = (y - CABIN.baseY) / WINDOW_LIGHT_REACH;
    const halfWidth = 14 + distanceShare * 10;
    ctx.globalAlpha = brightness * 0.3 * (1 - distanceShare);
    ctx.fillRect(toFinePixel(lightX - halfWidth), y, toFinePixel(halfWidth * 2), FINE_PIXEL);
  }
  ctx.globalAlpha = 1;
}
