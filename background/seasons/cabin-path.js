// The flagstone path from the cottage door down through the snow, with its kerbs and lantern posts.
// It uses CABIN and the colors of the winter scene (see cabin.js and winter.js).

// How long the path is, from the cottage to the bottom edge of the screen, in grid steps.
const PATH_LENGTH = HEIGHT - CABIN.baseY;
// The path starts below the steps to the door.
const PATH_START = 2.5;

// The middle of the path at a distance below the cabin. It goes down to the left in a mild S:
// one slow wave over the whole length of the path.
function getPathMiddleX(distance) {
  // The path starts at the middle of the door.
  const startX = getCabinDoorX() + 3.5;
  return startX - distance * 0.45 + Math.sin((distance / PATH_LENGTH) * 2 * Math.PI) * 3;
}

// Half the width of the path at a distance below the cabin. It gets wider as it comes closer.
function getPathHalfWidth(distance) {
  return 2.5 + distance * 0.2;
}

// A path of flagstones from the door down through the snow, like an English cottage path.
// It gets wider as it comes closer. The stones lie in rows, packed close, with dark gaps between them.
// A kerb line runs along each side. Two small lantern posts stand beside the path.
function drawStonePath(colors) {
  // A clip keeps the stones inside the path. Its edges go one fine row at a time, so they stay sharp.
  ctx.save();
  ctx.beginPath();
  for (let distance = PATH_START; distance < PATH_LENGTH; distance += FINE_PIXEL) {
    const leftX = toFinePixel(getPathMiddleX(distance) - getPathHalfWidth(distance));
    ctx.lineTo(leftX, CABIN.baseY + distance);
    ctx.lineTo(leftX, CABIN.baseY + distance + FINE_PIXEL);
  }
  for (let distance = PATH_LENGTH - FINE_PIXEL; distance >= PATH_START; distance -= FINE_PIXEL) {
    const rightX = toFinePixel(getPathMiddleX(distance) + getPathHalfWidth(distance));
    ctx.lineTo(rightX, CABIN.baseY + distance + FINE_PIXEL);
    ctx.lineTo(rightX, CABIN.baseY + distance);
  }
  ctx.closePath();
  ctx.clip();

  let distance = PATH_START;
  let row = 0;
  while (distance < PATH_LENGTH) {
    const rowHeight = toFinePixel(1.5 + distance * 0.06);
    // The row is drawn a little wider than the path. The clip cuts it to the path's edges.
    const middleX = getPathMiddleX(distance + rowHeight / 2);
    const rowHalfWidth = getPathHalfWidth(distance + rowHeight) + 2;
    drawFlagstoneRow(colors, row, middleX - rowHalfWidth, middleX + rowHalfWidth, CABIN.baseY + distance, rowHeight, distance);
    distance += rowHeight;
    row++;
  }
  ctx.restore();

  drawPathKerbs(colors);

  drawPathLantern(colors, getPathMiddleX(9) + getPathHalfWidth(9) + 2.5, CABIN.baseY + 9);
  drawPathLantern(colors, getPathMiddleX(19) + getPathHalfWidth(19) + 3, CABIN.baseY + 19);
}

// A kerb line along each side of the path: 1 step of edging stone, with a dark joint on its inside.
function drawPathKerbs(colors) {
  for (let distance = PATH_START; distance < PATH_LENGTH; distance += FINE_PIXEL) {
    const y = CABIN.baseY + distance;
    const leftX = toFinePixel(getPathMiddleX(distance) - getPathHalfWidth(distance));
    const rightX = toFinePixel(getPathMiddleX(distance) + getPathHalfWidth(distance));
    ctx.fillStyle = colors.stone[2];
    ctx.fillRect(leftX - 1, y, 1, FINE_PIXEL);
    ctx.fillRect(rightX, y, 1, FINE_PIXEL);
    ctx.fillStyle = colors.stoneGap;
    ctx.fillRect(leftX, y, FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(rightX - FINE_PIXEL, y, FINE_PIXEL, FINE_PIXEL);
  }
}

// One row of flagstones from leftX to rightX. The stones are about as wide as the row is far from
// the cabin allows, and each row starts at another place, so the gaps do not line up.
// pseudoRandom picks each stone's width, tone and snow, the same in every frame.
function drawFlagstoneRow(colors, row, leftX, rightX, topY, rowHeight, distance) {
  const left = toFinePixel(leftX);
  const right = toFinePixel(rightX);
  ctx.fillStyle = colors.stoneGap;
  ctx.fillRect(left, topY, right - left, rowHeight);

  const usualWidth = 2.5 + distance * 0.12;
  let stoneX = left - pseudoRandom(row, 1) * usualWidth;
  let stone = 0;
  while (stoneX < right) {
    const width = toFinePixel(usualWidth * (0.7 + 0.6 * pseudoRandom(row, stone + 2)));
    const fromX = Math.max(toFinePixel(stoneX), left);
    const toX = Math.min(toFinePixel(stoneX + width), right);
    if (toX - fromX >= 1) {
      const tone = Math.floor(pseudoRandom(stone, row + 3) * colors.stone.length);
      const hasSnow = pseudoRandom(row + 5, stone) > 0.7;
      drawFlagstone(colors, fromX, topY, toX - fromX - FINE_PIXEL, rowHeight - FINE_PIXEL, tone, hasSnow);
    }
    stoneX += width;
    stone++;
  }
}

// One flagstone with cut corners, so it looks rounded, and a lit top edge.
// Some have a dusting of snow on their top left.
function drawFlagstone(colors, x, y, width, height, tone, hasSnow) {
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

// A small lantern on a post beside the path, with a snow cap. Its light glows, so it is not tinted.
// baseY is where the post stands in the snow.
function drawPathLantern(colors, x, baseY) {
  const postX = toFinePixel(x);
  ctx.fillStyle = colors.snowShadow;
  ctx.fillRect(postX - FINE_PIXEL, baseY, 2, FINE_PIXEL);
  ctx.fillStyle = colors.door;
  ctx.fillRect(postX, baseY - 4, 1, 4);
  ctx.fillRect(postX - FINE_PIXEL, baseY - 6.5, 2, 2.5);
  ctx.fillStyle = WINDOW_LIGHT_COLOR;
  ctx.fillRect(postX, baseY - 6, 1, 1.5);
  ctx.fillStyle = colors.pineSnow;
  ctx.fillRect(postX - FINE_PIXEL, baseY - 7, 2, FINE_PIXEL);
}

