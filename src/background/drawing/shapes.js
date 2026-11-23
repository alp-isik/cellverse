// Basic shapes: circles, pixel pictures, color bands and lines.

import { FINE_PIXEL, PIXELS_PER_STEP, WIDTH, ctx, toFinePixel } from "./canvas.js";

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

// Draws a picture made of "#" and "." rows, one grid step for each "#".
export function drawPixelPicture(rows, x, y) {
  pictureToCells(rows).forEach(([column, row]) => {
    ctx.fillRect(x + column, y + row, 1, 1);
  });
}

// Draws a picture in several colors. Each letter in rows is a key of palette, for example
// { y: "#ffd84a" }. "." is empty. pixelSize is the size of one letter, in grid steps.
export function drawColorPicture(rows, palette, x, y, pixelSize) {
  rows.forEach((row, rowIndex) => {
    for (let column = 0; column < row.length; column++) {
      const color = palette[row[column]];
      if (color !== undefined) {
        ctx.fillStyle = color;
        ctx.fillRect(x + column * pixelSize, y + rowIndex * pixelSize, pixelSize, pixelSize);
      }
    }
  });
}

// Draws color bands from top to bottom, with a fine checkered row between two bands.
// fromX and toX limit the bands to a part of the width. They must be whole steps.
export function drawBands(bandColors, topY, bottomY, fromX = 0, toX = WIDTH) {
  const bandHeight = (bottomY - topY) / bandColors.length;

  for (let i = 0; i < bandColors.length; i++) {
    ctx.fillStyle = bandColors[i];
    ctx.fillRect(fromX, Math.floor(topY + i * bandHeight), toX - fromX, Math.ceil(bandHeight));
  }

  for (let i = 1; i < bandColors.length; i++) {
    const y = Math.floor(topY + i * bandHeight) - 1;
    ctx.fillStyle = bandColors[i];
    for (let fineRow = 0; fineRow < PIXELS_PER_STEP; fineRow++) {
      const rowY = y + fineRow * FINE_PIXEL;
      for (let x = fromX + fineRow * FINE_PIXEL; x < toX; x += 2 * FINE_PIXEL) {
        ctx.fillRect(x, rowY, FINE_PIXEL, FINE_PIXEL);
      }
    }
  }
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
