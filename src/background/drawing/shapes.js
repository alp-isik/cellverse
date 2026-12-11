// Basic shapes: circles, pixel pictures, color bands and lines.

import {
  FINE_PIXEL,
  PIXELS_PER_STEP,
  WIDTH,
  ctx,
  getCachedCanvas,
  toFinePixel,
  worldOffsetX,
} from "./canvas.js";

// Draws a circle one fine row at a time, so the edges stay sharp.
// The extra 0.25 stops a lone pixel from poking out at the top, bottom and sides.
export function drawCircle(centerX, centerY, radius) {
  const roundedRadius = radius + 0.25;
  for (let dy = -radius; dy <= radius; dy += FINE_PIXEL) {
    const halfWidth = toFinePixel(Math.sqrt(roundedRadius * roundedRadius - dy * dy));
    ctx.fillRect(centerX - halfWidth, centerY + dy, halfWidth * 2 + FINE_PIXEL, FINE_PIXEL);
  }
}

// Turns a picture made of "#" and "." rows into a list of [column, row] cells, one for each "#".
export function pictureToCells(rows) {
  const cells = [];
  rows.forEach((row, rowIndex) => {
    for (let column = 0; column < row.length; column++) {
      if (row[column] === "#") {
        cells.push([column, rowIndex]);
      }
    }
  });
  return cells;
}

// Draws a picture in several colors. Each letter in rows is a key of palette, for example
// { y: "#ffd84a" }. "." is empty. pixelSize is the size of one letter, in grid steps.
// Cells of the same letter side by side are drawn as one box, so it draws fast.
// clip, when given, is { fromX, toX, bottomY }: only the part between fromX and toX and above bottomY
// is drawn.
export function drawColorPicture(rows, palette, x, y, pixelSize, clip = null) {
  for (let row = 0; row < rows.length; row++) {
    const top = y + row * pixelSize;
    if (clip !== null && top >= clip.bottomY) {
      return;
    }
    const cells = rows[row];
    let column = 0;
    while (column < cells.length) {
      const letter = cells[column];
      let end = column + 1;
      while (end < cells.length && cells[end] === letter) {
        end++;
      }
      const color = palette[letter];
      let runLeft = x + column * pixelSize;
      let runRight = x + end * pixelSize;
      if (clip !== null) {
        runLeft = Math.max(clip.fromX, runLeft);
        runRight = Math.min(clip.toX, runRight);
      }
      if (color !== undefined && runRight > runLeft) {
        ctx.fillStyle = color;
        ctx.fillRect(runLeft, top, runRight - runLeft, pixelSize);
      }
      column = end;
    }
  }
}

// Draws color bands from top to bottom, with a fine checkered row between two bands.
// fromX and toX limit the bands to a part of the width. They must be whole steps.
// The bands are drawn once on a hidden canvas and copied in each frame. They are drawn again when
// their colors change: in every frame of a fast dusk, for the sky.
export function drawBands(bandColors, topY, bottomY, fromX = 0, toX = WIDTH) {
  const bandHeight = (bottomY - topY) / bandColors.length;
  // The bands start on a whole step, and the last one ends on a whole step, so the copy stays sharp.
  const areaTopY = Math.floor(topY);
  const areaBottomY =
    Math.floor(topY + (bandColors.length - 1) * bandHeight) + Math.ceil(bandHeight);
  const area = { x: fromX, y: areaTopY, width: toX - fromX, height: areaBottomY - areaTopY };
  // Each scene has its own world x, so 2 scenes with bands at the same place get their own canvas.
  const name = `bands ${worldOffsetX} ${fromX} ${toX} ${topY} ${bottomY}`;
  const bandsCanvas = getCachedCanvas(
    name,
    bandColors,
    () => drawBandsNow(bandColors, topY, bottomY, area),
    area,
  );
  ctx.drawImage(bandsCanvas, area.x, area.y, area.width, area.height);
}

// Draws the bands on their hidden canvas, which holds area (see drawBands).
function drawBandsNow(bandColors, topY, bottomY, area) {
  const bandHeight = (bottomY - topY) / bandColors.length;

  for (let i = 0; i < bandColors.length; i++) {
    ctx.fillStyle = bandColors[i];
    ctx.fillRect(area.x, Math.floor(topY + i * bandHeight), area.width, Math.ceil(bandHeight));
  }

  for (let i = 1; i < bandColors.length; i++) {
    const y = Math.floor(topY + i * bandHeight) - 1;
    drawCheckeredRow(bandColors[i], y - area.y, area.width);
  }
}

// A tile of 2 x 2 canvas pixels for the checkered rows of the bands.
const checkerTile = document.createElement("canvas");
checkerTile.width = 2;
checkerTile.height = 2;
const checkerTileCtx = checkerTile.getContext("2d");

// The checkered row between two bands: color on every other fine pixel, and in the next fine row on
// the ones between. It is one fill with a pattern of the 2 x 2 tile, with its top left and bottom
// right pixels on, not a fillRect for each fine pixel. The pattern starts at the canvas corner, so
// the fill is in canvas pixels: y is in grid steps from the top of the canvas, and width in steps.
function drawCheckeredRow(color, y, width) {
  checkerTileCtx.clearRect(0, 0, 2, 2);
  checkerTileCtx.fillStyle = color;
  checkerTileCtx.fillRect(0, 0, 1, 1);
  checkerTileCtx.fillRect(1, 1, 1, 1);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = ctx.createPattern(checkerTile, "repeat");
  ctx.fillRect(0, y * PIXELS_PER_STEP, width * PIXELS_PER_STEP, PIXELS_PER_STEP);
  ctx.restore();
}

// A straight line, for branches. thickness is in grid steps.
export function drawLine(fromX, fromY, toX, toY, thickness) {
  const steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY)) * PIXELS_PER_STEP;
  for (let i = 0; i <= steps; i++) {
    const x = fromX + ((toX - fromX) * i) / steps;
    const y = fromY + ((toY - fromY) * i) / steps;
    ctx.fillRect(toFinePixel(x), toFinePixel(y), thickness, thickness);
  }
}

// The picture turned left to right, for an animal that walks or swims the other way.
export function mirrorPicture(rows) {
  return rows.map((row) => row.split("").reverse().join(""));
}

// The picture turned a quarter to the left: its right edge becomes the top, for an animal that faces
// right and climbs up. All rows must be as long.
export function turnPictureLeft(rows) {
  const turned = [];
  for (let column = rows[0].length - 1; column >= 0; column -= 1) {
    turned.push(rows.map((row) => row[column]).join(""));
  }
  return turned;
}
