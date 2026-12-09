// Shows the scene in the picked look (see look-settings.js). main.js calls showLook as the last step of
// each frame. It draws the finished scene of #background again on the #cells canvas over it, in the
// picked display mode (see src/cells/). Pixel at cell 1 needs nothing: #cells hides, and #background
// shows. The clock, the place name and the weather are their own canvases over both, so they stay in
// the pixel font.

import { canvas } from "../background/drawing/canvas.js";
import { getGridSize } from "../cells/cell-math.js";
import { createCellView } from "../cells/cell-view.js";
import { getTestValue, setTestValue } from "../core/test-values.js";
import { LOOK_STORAGE_KEY, isPlainPixels, readLook } from "./look-settings.js";

const cellsCanvas = document.getElementById("cells");
const cellView = createCellView(cellsCanvas);

let look = readLook(new URLSearchParams(window.location.search), readStoredLook());
// How long a whole frame takes to draw (the scene and the cells), on average. main.js measures it.
let frameMs = 0;

function readStoredLook() {
  try {
    return localStorage.getItem(LOOK_STORAGE_KEY);
  } catch (error) {
    // The storage can be blocked, for example in a private window. Then the look starts as Pixel.
    return null;
  }
}

export function getLook() {
  return look;
}

// Changes the look, and saves it in the browser. A look value that is in the address changes there too,
// so a reload keeps the new look.
export function setLook(newLook) {
  look = newLook;
  try {
    localStorage.setItem(LOOK_STORAGE_KEY, JSON.stringify(look));
  } catch (error) {
    // Not saved. The look goes back to the saved one when the page loads again.
  }
  const addressValues = { mode: look.mode, cell: String(look.cell), color: look.color };
  for (const [name, value] of Object.entries(addressValues)) {
    if (getTestValue(name) !== null) {
      setTestValue(name, value);
    }
  }
}

export function setFrameMs(ms) {
  frameMs = ms;
}

// The grid of the look and the ms a frame takes, for the panel.
export function getLookStats() {
  const grid = getGridSize(canvas.width, canvas.height, look.cell);
  return { columns: grid.columns, rows: grid.rows, ms: frameMs };
}

// How many screen pixels wide the scene shows: the canvas covers the window, like #background.
function getScreenWidth() {
  const scale = Math.max(window.innerWidth / canvas.width, window.innerHeight / canvas.height);
  return Math.round(canvas.width * scale * window.devicePixelRatio);
}

// Draws the finished scene in the look. The edit mode shows Pixel, so its boxes stay sharp.
export function showLook(isEditing) {
  if (isEditing || isPlainPixels(look)) {
    cellsCanvas.hidden = true;
    return;
  }
  cellsCanvas.hidden = false;
  cellView.draw(canvas, { mode: look.mode, cell: look.cell, color: look.color }, getScreenWidth());
}
