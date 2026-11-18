// The log cabin in the winter scene, with its lantern, firewood, path, chimney smoke and window light.

// The window light glows, so the night does not make it darker. That is why it is not in WINTER_COLORS.
const WINDOW_LIGHT_COLOR = "#ffc861";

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
