// The pine forest on the far shore in winter.

import { pseudoRandom } from "../../../core/math.js";
import { FINE_PIXEL, HORIZON_Y, WIDTH, ctx, toFinePixel } from "../../drawing/canvas.js";
import { mixColors, tintColors } from "../../drawing/colors.js";
import { makeModel } from "../../drawing/models.js";
import { FAR_PINE_WIDEST, drawPineTree } from "../../plants/far-pines.js";
import { getWinterPineColors } from "./snowy-pines.js";

// Each far pine has a place FAR_PINE_SPACING wide in its row, and stands at a random x in it.
// The front row's places sit halfway between the back row's places.
// They are here, above the models list, because the far pine models are made while this file loads.
const FAR_PINE_SPACING = 6;
// The lowest far pine and how much taller one can be, in grid steps, for each row. They are not
// much taller than the far trees of autumn, so the forest does not jump in height at a join.
const FAR_PINE_HEIGHTS = { back: { lowest: 9, extra: 7 }, front: { lowest: 7, extra: 7 } };

// A dense pine forest along the horizon, in two rows. The back row is paler, because it is further
// away. The front row has needle strokes and snow. Under the pines, a dark row fills the gaps
// between them, and a slim line of snow runs along the ice, like the beach of the island in summer.
// fromX and toX limit the forest to a part of the width. The pines stand on the same places in every
// part of the world, so the forest goes on without a break. pseudoRandom picks each pine's green
// and height, the same in every frame.
export function drawFarPines(colors, fromX = 0, toX = WIDTH) {
  getFarPineSpots(fromX, toX).forEach((spot) => drawFarPine(colors, spot));
  drawFarPineShore(colors, fromX, toX);
}

// Where the far pines stand: { isBack, x, baseY, height, seed } for each pine, the back row first.
// seed picks the pine's green. The rows reach a pine past fromX and toX, so no gap shows at the ends.
function getFarPineSpots(fromX, toX) {
  const spots = [];
  const firstPlace = Math.floor(fromX / FAR_PINE_SPACING) - 1;
  const lastPlace = Math.ceil(toX / FAR_PINE_SPACING) + 1;
  for (let place = firstPlace; place <= lastPlace; place++) {
    const x = place * FAR_PINE_SPACING + Math.round(pseudoRandom(place, 9) * 2);
    const height =
      FAR_PINE_HEIGHTS.back.lowest + Math.round(pseudoRandom(x, 9) * FAR_PINE_HEIGHTS.back.extra);
    spots.push({ isBack: true, x, baseY: HORIZON_Y - 2, height, seed: 8 });
  }
  for (let place = firstPlace; place <= lastPlace; place++) {
    const x =
      place * FAR_PINE_SPACING + FAR_PINE_SPACING / 2 + Math.round(pseudoRandom(place, 5) * 2) - 1;
    const height =
      FAR_PINE_HEIGHTS.front.lowest + Math.round(pseudoRandom(x, 5) * FAR_PINE_HEIGHTS.front.extra);
    spots.push({ isBack: false, x, baseY: HORIZON_Y - 1, height, seed: 6 });
  }
  return spots;
}

// One far pine. The back row is mixed toward the color of the far mountains, so it looks further away.
// Its snow is mixed less, so it still shows on every tree.
function drawFarPine(colors, spot) {
  const green = Math.floor(pseudoRandom(spot.x, spot.seed) * colors.pine.length);
  const pineColors = getWinterPineColors(colors, green);
  if (spot.isBack) {
    const paleColors = tintColors(pineColors, colors.farMountain, 0.6);
    paleColors.snowLit = mixColors(pineColors.snowLit, colors.farMountain, 0.15);
    paleColors.snowShaded = mixColors(pineColors.snowShaded, colors.farMountain, 0.15);
    drawPineTree(spot.x, spot.baseY, spot.height, paleColors);
  } else {
    drawPineTree(spot.x, spot.baseY, spot.height, pineColors);
  }
}

// Under the far pines: a dark row covers the foot of the pines and the gaps between them. It is
// 1.5 steps tall, with a ragged top, and mixed toward the far mountains, so it does not look like
// a hard bar. Under it, a slim line of snow.
export function drawFarPineShore(colors, fromX = 0, toX = WIDTH) {
  ctx.fillStyle = mixColors(getWinterPineColors(colors, 0).leavesDark, colors.farMountain, 0.3);
  ctx.fillRect(fromX, HORIZON_Y - 2.5, toX - fromX, 1.5);
  // pseudoRandom picks the columns that reach a fine pixel higher, the same in every frame.
  for (let x = toFinePixel(fromX); x < toX; x += FINE_PIXEL) {
    if (pseudoRandom(x, 17) < 0.5) {
      ctx.fillRect(x, HORIZON_Y - 3, FINE_PIXEL, FINE_PIXEL);
    }
  }
  ctx.fillStyle = colors.pineSnow;
  ctx.fillRect(fromX, HORIZON_Y - 1, toX - fromX, 1);
}

// The far pines of the scene itself as models, on the far layer. A far pine is at most
// FAR_PINE_WIDEST of its height wide on each side (see drawPineTree).
export function makeFarPineModels() {
  return getFarPineSpots(0, WIDTH).map((spot, i) => {
    const halfWidth = Math.ceil(spot.height * FAR_PINE_WIDEST);
    const box = {
      left: spot.x - halfWidth,
      top: spot.baseY - spot.height,
      width: 2 * halfWidth,
      height: spot.height,
    };
    const name = `far pine ${i + 1}`;
    return makeModel(name, box, (colors) => drawFarPine(colors, spot), "far");
  });
}
