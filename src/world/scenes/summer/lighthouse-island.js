// The island far out at sea in summer: its hills, the lighthouse on a rock at its left tip, the keeper's
// cottage and the dock where the sailboat moors. At night the lighthouse light turns and the window glows.

import { FINE_PIXEL, HORIZON_Y, WIDTH, ctx, toFinePixel } from "../../drawing/canvas.js";
import { pseudoRandom } from "../../../core/math.js";
import { drawColorPicture } from "../../drawing/shapes.js";
import { makeModel } from "../../drawing/models.js";
import { drawBush } from "../../plants/far-forest.js";
import { WINDOW_LIGHT_COLOR } from "../winter/cabin.js";

// The lighthouse lamp glows, so the night does not make it darker. That is why it is not in SUMMER_COLORS.
const LIGHTHOUSE_LAMP_COLOR = "#fff1a8";

// The island starts at ISLAND_LEFT and goes past the right edge. The lighthouse stands on a rock
// at its left tip. All in grid steps.
// They stay right of the clock, so the clock never covers the lighthouse.
const ISLAND_LEFT = 230;
// The island goes past the right edge of the scene and ends there, in the scene's margin.
export const ISLAND_RIGHT = WIDTH + 36;
const LIGHTHOUSE = { x: 226, baseY: HORIZON_Y - 2, height: 10 };

// The hill at the back of the island: a tall round hill on the right, and a lower one before it.
function getIslandBackHeight(x) {
  const bigHill = 13 * Math.exp(-Math.pow((x - 300) / 28, 2));
  const smallHill = 6 * Math.exp(-Math.pow((x - 262) / 14, 2));
  return bigHill + smallHill;
}

// The front of the island: it rises from the low tip on the left, then stays low and bumpy.
function getIslandFrontHeight(x) {
  if (x < ISLAND_LEFT || x > ISLAND_RIGHT) {
    return 0;
  }
  const rise = Math.min(1, (x - ISLAND_LEFT) / 20, (ISLAND_RIGHT - x) / 20);
  return rise * (4 + Math.sin(x * 0.15));
}

// The pale back hill, with a lit top edge and a few lighter dots for its far-away trees.
function drawIslandBackHill(colors) {
  for (let x = ISLAND_LEFT + 10; x < ISLAND_RIGHT; x += FINE_PIXEL) {
    const height = toFinePixel(getIslandBackHeight(x));
    if (height < 1) {
      continue;
    }
    const topY = HORIZON_Y - height;
    ctx.fillStyle = colors.islandFar[0];
    ctx.fillRect(x, topY, FINE_PIXEL, height);
    ctx.fillStyle = colors.islandFar[1];
    ctx.fillRect(x, topY, FINE_PIXEL, FINE_PIXEL);
    // pseudoRandom keeps the tree dots in the same places in every frame.
    for (let y = topY + 2; y < HORIZON_Y; y += 1.5) {
      if (pseudoRandom(x, y) > 0.85) {
        ctx.fillRect(x, y, FINE_PIXEL, FINE_PIXEL);
      }
    }
  }
}

// The green front of the island, covered in round tree tops of different sizes, with gaps.
function drawIslandFront(colors) {
  ctx.fillStyle = colors.island[0];
  for (let x = ISLAND_LEFT; x < ISLAND_RIGHT; x += FINE_PIXEL) {
    const height = toFinePixel(getIslandFrontHeight(x));
    ctx.fillRect(x, HORIZON_Y - height, FINE_PIXEL, height);
  }
  // pseudoRandom gives each tree top its own size and leaves some places empty.
  for (let x = ISLAND_LEFT + 3; x < ISLAND_RIGHT - 6; x += 2) {
    if (pseudoRandom(x, 31) < 0.3) {
      continue;
    }
    const radius = 1 + Math.floor(pseudoRandom(x, 32) * 2.5);
    drawBush(x, HORIZON_Y - getIslandFrontHeight(x) + radius + 0.5, radius, colors.island);
  }
}

// A thin sandy edge at the waterline, and the island's dark reflection in the water under it.
function drawIslandShore(colors) {
  ctx.fillStyle = colors.islandSand;
  ctx.fillRect(ISLAND_LEFT + 2, HORIZON_Y - 1, ISLAND_RIGHT - ISLAND_LEFT - 4, 1);
  ctx.fillStyle = colors.islandReflection;
  for (let y = HORIZON_Y; y < HORIZON_Y + 4; y += FINE_PIXEL) {
    // It ends where the island's tree tops end, so it does not cover the far shore in the join after
    // summer.
    for (let x = LIGHTHOUSE.x - 2; x < ISLAND_RIGHT - 6; x += 2) {
      // The reflection breaks up further from the island, so fewer lines show lower down.
      if (pseudoRandom(x, y) > 0.3 + (y - HORIZON_Y) * 0.15) {
        ctx.fillRect(x, y, 2, FINE_PIXEL);
      }
    }
  }
}

// The lighthouse on a rock at the left tip: a white tower, shaded on the right,
// with a red band, a red gallery and a red roof. The lamp is drawn on its own, because it flashes.
function drawLighthouse(colors) {
  const x = LIGHTHOUSE.x;
  const towerTopY = LIGHTHOUSE.baseY - LIGHTHOUSE.height;

  ctx.fillStyle = colors.rock;
  ctx.fillRect(x - 2, LIGHTHOUSE.baseY, 7, 2);
  ctx.fillRect(x - 1, LIGHTHOUSE.baseY - 1, 5, 1);
  ctx.fillStyle = colors.rockShade;
  ctx.fillRect(x + 3, LIGHTHOUSE.baseY, 2, 2);

  ctx.fillStyle = colors.lighthouse;
  ctx.fillRect(x, towerTopY, 2, LIGHTHOUSE.height);
  ctx.fillStyle = colors.lighthouseShade;
  ctx.fillRect(x + 1.5, towerTopY, FINE_PIXEL, LIGHTHOUSE.height);
  ctx.fillStyle = colors.lighthouseTop;
  ctx.fillRect(x, towerTopY + 4, 2, 1.5);
  ctx.fillRect(x - FINE_PIXEL, towerTopY - 1, 3, 1);
  ctx.fillRect(x + FINE_PIXEL, towerTopY - 3, 1, FINE_PIXEL);
}

// An island far out at sea, from back to front. The lighthouse is its own model.
function drawIsland(colors) {
  drawIslandBackHill(colors);
  drawIslandFront(colors);
  drawIslandShore(colors);
}

// The island, with its back hill and its reflection under it. It reaches into the join after summer,
// where the autumn shore goes on from it.
export function makeIslandModel() {
  const box = {
    left: ISLAND_LEFT,
    top: HORIZON_Y - 14,
    width: ISLAND_RIGHT - ISLAND_LEFT,
    height: 18,
  };
  return makeModel("island", box, drawIsland, "far");
}

// The lighthouse with its keeper's cottage and its dock. The lamp, the light and the cottage window
// move or glow, so they are drawn in every frame.
export function makeLighthouseModel() {
  const top = LIGHTHOUSE.baseY - LIGHTHOUSE.height - 3;
  const left = LIGHTHOUSE_DOCK.fromX;
  const right = KEEPER_COTTAGE_X + KEEPER_COTTAGE[0].length * FINE_PIXEL;
  const box = { left, top, width: right - left, height: LIGHTHOUSE.baseY + 2 - top };
  const drawPlace = (colors) => {
    drawLighthouseDock(colors);
    drawLighthouse(colors);
    drawKeeperCottage(colors);
  };
  const drawLampAndLight = (colors, time, sky) => {
    drawLighthouseLamp(colors, time);
    drawLighthouseLight(time, sky.colors.starBrightness);
    drawKeeperCottageWindowLight(sky.colors.starBrightness);
  };
  return makeModel("lighthouse", box, drawPlace, "far", drawLampAndLight);
}

// The keeper's cottage on the island, right of the lighthouse, white with a red roof like the tower.
// One character per fine pixel: r is the roof, w the wall, s its shaded side, y the window, d the door.
const KEEPER_COTTAGE = [
  "...rrrr...",
  "..rrrrrr..",
  ".rrrrrrrr.",
  "rrrrrrrrrr",
  ".wwwwwwws.",
  ".wywwdwws.",
  ".wwwwdwws.",
];

const KEEPER_COTTAGE_X = LIGHTHOUSE.x + 5.5;

// It stands on the island's sand line, at the horizon.
const KEEPER_COTTAGE_Y = HORIZON_Y - 1 - KEEPER_COTTAGE.length * FINE_PIXEL;

function drawKeeperCottage(colors) {
  const palette = {
    r: colors.lighthouseTop,
    w: colors.lighthouse,
    s: colors.lighthouseShade,
    y: colors.rockShade,
    d: colors.rockShade,
  };
  drawColorPicture(KEEPER_COTTAGE, palette, KEEPER_COTTAGE_X, KEEPER_COTTAGE_Y, FINE_PIXEL);
}

// At night, the cottage window glows. The light is not in SUMMER_COLORS, so the night does not darken it.
function drawKeeperCottageWindowLight(brightness) {
  if (brightness <= 0) {
    return;
  }
  ctx.globalAlpha = brightness;
  drawColorPicture(
    KEEPER_COTTAGE,
    { y: WINDOW_LIGHT_COLOR },
    KEEPER_COTTAGE_X,
    KEEPER_COTTAGE_Y,
    FINE_PIXEL,
  );
  ctx.globalAlpha = 1;
}

// A small wooden dock from the lighthouse rock out to the left, where the sailboat moors (see sailboat.js).
// It is like the pier on the cape: a plank deck with a dark edge under it, on posts.
export const LIGHTHOUSE_DOCK = { fromX: LIGHTHOUSE.x - 6.5, length: 5 };

function drawLighthouseDock(colors) {
  const dock = LIGHTHOUSE_DOCK;
  ctx.fillStyle = colors.dockShade;
  ctx.fillRect(dock.fromX + 1, HORIZON_Y - 1, FINE_PIXEL, 1.5);
  ctx.fillRect(dock.fromX + 3.5, HORIZON_Y - 1, FINE_PIXEL, 1.5);
  ctx.fillRect(dock.fromX, HORIZON_Y - 1.5, dock.length, FINE_PIXEL);
  ctx.fillStyle = colors.dock;
  ctx.fillRect(dock.fromX, HORIZON_Y - 2, dock.length, FINE_PIXEL);
}

// How many seconds the lighthouse light takes to turn around once. The lamp flashes when the light
// faces us, for the first 0.8 seconds of each turn (see drawLighthouseLamp).
const LIGHTHOUSE_TURN_SECONDS = 4;

const LIGHTHOUSE_BEAM_LENGTH = 50;

// How far down the light streak on the sea reaches, in grid steps.
const LIGHTHOUSE_STREAK_LENGTH = 22;

// When it is dark, the lighthouse light shows. brightness goes from 0 (day) to 1 (night).
// A beam sweeps out to the sides as the light turns. It is longest when it points to the side,
// and short when it points at us or away. When it faces us, it throws a streak of light on the sea.
// The light glows, so it is not in SUMMER_COLORS and the night does not darken it.
function drawLighthouseLight(time, brightness) {
  if (brightness <= 0) {
    return;
  }
  const lampX = LIGHTHOUSE.x + 1;
  const lampY = LIGHTHOUSE.baseY - LIGHTHOUSE.height - 2;
  // angle 0 points at us, in the middle of the flash.
  const turnShare = (time % LIGHTHOUSE_TURN_SECONDS) / LIGHTHOUSE_TURN_SECONDS;
  const angle = 2 * Math.PI * (turnShare - 0.1);
  const sideShare = Math.sin(angle);
  const isFacingUs = Math.cos(angle) > 0;

  ctx.fillStyle = LIGHTHOUSE_LAMP_COLOR;
  // The beam: one column per fine pixel, a little wider further out. It is bright at the lamp and
  // fades fast toward its end, so it looks like light, not like a bar. It is fainter when it points
  // away from us.
  const beamLength = Math.abs(sideShare) * LIGHTHOUSE_BEAM_LENGTH;
  const direction = Math.sign(sideShare);
  let beamBrightness = brightness * 0.7;
  if (!isFacingUs) {
    beamBrightness = brightness * 0.3;
  }
  for (let distance = 1; distance < beamLength; distance += FINE_PIXEL) {
    const halfHeight = toFinePixel(FINE_PIXEL + distance * 0.06);
    const fade = 1 - distance / LIGHTHOUSE_BEAM_LENGTH;
    ctx.globalAlpha = beamBrightness * fade * fade * fade;
    ctx.fillRect(lampX + direction * distance, lampY - halfHeight, FINE_PIXEL, halfHeight * 2);
  }

  // The streak on the sea, while the lamp flashes: short lines under the lighthouse, every other
  // fine row, wider and fainter further down, like the moon's glade.
  if (time % LIGHTHOUSE_TURN_SECONDS < 0.8) {
    for (let distance = 1; distance < LIGHTHOUSE_STREAK_LENGTH; distance += 1) {
      const share = distance / LIGHTHOUSE_STREAK_LENGTH;
      const halfWidth = toFinePixel(1 + distance * 0.15);
      ctx.globalAlpha = brightness * 0.5 * (1 - share);
      ctx.fillRect(lampX - halfWidth, HORIZON_Y + distance, halfWidth * 2, FINE_PIXEL);
    }
  }
  ctx.globalAlpha = 1;
}

// The lighthouse lamp flashes for a moment every few seconds, as its light turns around.
function drawLighthouseLamp(colors, time) {
  ctx.fillStyle = colors.lighthouseShade;
  if (time % 4 < 0.8) {
    ctx.fillStyle = LIGHTHOUSE_LAMP_COLOR;
  }
  ctx.fillRect(LIGHTHOUSE.x, LIGHTHOUSE.baseY - LIGHTHOUSE.height - 2.5, 2, 1.5);
}
