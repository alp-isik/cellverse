// The line at the top for land with no postcard on the globe: a press or a push there opens nothing. The sea has no line. It goes
// with the next press or key.

import { getGlobePoint, isGlobeChosen, isGlobeZooming } from "../world/globe/globe.js";
import {
  FIRST_LAND,
  getMapIndex,
  getWorldMapCells,
  waitForWorldMap,
} from "../world/globe/world-map.js";
import { clearMessage, showMessage } from "./top-message.js";

const TEXT = "No postcard from here yet. Search a place for its time and weather.";
// Near the edge of the ball a pixel is a wide strip of land. 1 in the middle, 0 at the edge.
const LEAST_TO_VIEWER = 0.15;

let isLineShown = false;
let lastAsk = 0;

// Without its map, like without a network, all counts as land: a press with no answer feels broken.
function isLand({ latitude, longitude }) {
  const cells = getWorldMapCells();
  return cells === null || cells[getMapIndex(latitude, longitude)] >= FIRST_LAND;
}

// point: a point of the page, { x, y }. The map of the land loads with the first press.
export async function noteEmptyLand(point) {
  lastAsk += 1;
  const ask = lastAsk;
  const ground = getGlobePoint(point);
  if (ground === null || ground.toViewer < LEAST_TO_VIEWER) {
    return;
  }
  await waitForWorldMap();
  const isOver = ask !== lastAsk || !isGlobeChosen() || isGlobeZooming();
  if (!isOver && isLand(ground)) {
    showMessage(TEXT);
    isLineShown = true;
  }
}

function takeLineAway() {
  if (isLineShown) {
    isLineShown = false;
    clearMessage();
  }
}

document.addEventListener("pointerdown", takeLineAway, { capture: true });
document.addEventListener("keydown", takeLineAway, { capture: true });
