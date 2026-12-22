// Shows the scene in the picked look (see look-settings.js). frame-loop.js calls showLook as the last
// step of each frame. It draws the finished scene of #background again on the #cells canvas over it,
// in the picked display mode (see src/cells/). Pixel at cell 1 needs nothing: #cells hides, and
// #background shows. The clock, the place name and the weather are their own canvases over both, so
// they stay in the pixel font.

import { canvas, getCoverScale } from "../world/drawing/canvas.js";
import { getGridSize } from "../cells/cell-math.js";
import { getMode } from "../cells/character-sets.js";
import { createCellView } from "../cells/cell-view.js";
import { getTestValue, setTestValue } from "../core/test-values.js";
import { LOOK_STORAGE_KEY, isPlainPixels, readLook, readSavedLook } from "./look-settings.js";
import { getGlobeShareOnScreen } from "../world/globe/globe.js";
import { saveJson } from "../core/storage.js";

const cellsCanvas = document.getElementById("cells");
const cellView = createCellView(cellsCanvas);

let look = readLook(new URLSearchParams(window.location.search), readSavedLook());
// How long a whole frame takes to draw (the scene and the cells), on average. frame-loop.js measures it.
let frameMs = 0;

export function getLook() {
  return look;
}

// Changes the look, and saves it in the browser. A look value that is in the address changes there too,
// so a reload keeps the new look.
export function setLook(newLook) {
  look = newLook;
  saveJson(LOOK_STORAGE_KEY, look);
  const addressValues = { mode: look.mode, cell: String(look.cell) };
  for (const [name, value] of Object.entries(addressValues)) {
    if (getTestValue(name) !== null) {
      setTestValue(name, value);
    }
  }
}

export function setFrameMs(ms) {
  frameMs = ms;
}

// The grid of the look and the ms a frame takes, for the menu.
export function getLookStats() {
  const grid = getGridSize(canvas.width, canvas.height, look.cell);
  return { columns: grid.columns, rows: grid.rows, ms: frameMs };
}

// How many screen pixels wide the scene shows: the canvas covers the window, like #background.
function getScreenWidth() {
  return Math.round(canvas.width * getCoverScale() * window.devicePixelRatio);
}

// How #cells is scaled to the screen. Sharp ("pixelated") at a whole factor. At a factor that is not
// whole, like 1.32 on a phone, sharp scaling makes some 1-pixel lines 2 pixels wide and leaves others,
// which shows as a grid of thick dark lines in Mosaic and the character modes, so they scale smooth.
// Pixel mode stays sharp: its cells are big blocks, and smooth would blur them.
function getCellsScaling(screenWidth) {
  const factor = screenWidth / cellsCanvas.width;
  if (getMode(look.mode).kind === "pixel" || Number.isInteger(factor)) {
    return "pixelated";
  }
  return "auto";
}

// The picture for the cells. A painted view lies on its own canvas under #background (see
// painted/painted-pictures.js), so the globe that fades over it is on the other one: then both go together on
// #background. A cell counts the pixels of #background, also on the finer picture.
function getCellSource(painted) {
  if (painted === null) {
    return { source: canvas, unit: 1 };
  }
  if (getGlobeShareOnScreen() === 0) {
    return { source: painted.canvas, unit: painted.unit };
  }
  const ctx = canvas.getContext("2d");
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "destination-over";
  ctx.drawImage(painted.canvas, 0, 0, canvas.width, canvas.height);
  ctx.restore();
  return { source: canvas, unit: 1 };
}

// Draws the finished scene in the look. painted: the painted view that shows, { canvas, unit }, or null. Gives the
// canvas of the cells, or null when it hides.
export function showLook(painted = null) {
  if (isPlainPixels(look)) {
    cellsCanvas.hidden = true;
    return null;
  }
  cellsCanvas.hidden = false;
  const screenWidth = getScreenWidth();
  const { source, unit } = getCellSource(painted);
  cellView.draw(source, { ...look, cell: look.cell * unit }, screenWidth);
  const scaling = getCellsScaling(screenWidth);
  if (cellsCanvas.style.imageRendering !== scaling) {
    cellsCanvas.style.imageRendering = scaling;
  }
  return cellsCanvas;
}
