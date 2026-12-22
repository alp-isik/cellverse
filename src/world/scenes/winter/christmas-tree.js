// The Christmas tree by the cabin, with its blinking lights and the star.

import { FINE_PIXEL, ctx, toFinePixel } from "../../drawing/canvas.js";
import { drawNothing, makeModel } from "../../drawing/models.js";
import { drawColorPicture } from "../../drawing/shapes.js";
import {
  drawSwayingPine,
  getBranchBendOffset,
  getPineTierBend,
  getPineTiers,
} from "../../plants/pines.js";
import { getBigPineColors, getSwayingPineBox } from "./snowy-pines.js";

// Lights glow, so the night does not make them darker. That is why they are not in WINTER_COLORS.
const CHRISTMAS_LIGHT_COLORS = ["#ff4d4d", "#ffd84d", "#4dd2ff", "#7dff6a", "#ff7dd8"];
// The star on top of the Christmas tree, one fine pixel for each letter: l is the light side,
// y the yellow, and d the side in shade. The points are 1 fine pixel wide, so they look sharp.
const CHRISTMAS_STAR_COLORS = { l: "#fff6b8", y: "#ffd84a", d: "#e6a91f" };
const CHRISTMAS_STAR = [
  ".....l.....",
  ".....l.....",
  "....yld....",
  "....yld....",
  "yyylllyyydd",
  ".yyyllyyyd.",
  "..yyyyyyd..",
  "...yyydd...",
  "..yyy.ydd..",
  ".yy.....dd.",
];

// The Christmas tree is the small pine by the cabin.
const CHRISTMAS_TREE = { x: 155, baseY: 155, height: 32 };

// Where the lights hang, counted from the top of the Christmas tree, for a tree LIGHTS_TREE_HEIGHT tall.
// drawChristmasLights scales them to the real tree.
const LIGHTS_TREE_HEIGHT = 56;
const CHRISTMAS_LIGHTS = [
  { dx: -1, dy: 6 },
  { dx: 2, dy: 10 },
  { dx: -3, dy: 13 },
  { dx: 3, dy: 18 },
  { dx: -5, dy: 21 },
  { dx: 6, dy: 25 },
  { dx: 2, dy: 27 },
  { dx: -8, dy: 28 },
  { dx: -4, dy: 34 },
  { dx: 7, dy: 36 },
  { dx: -10, dy: 40 },
  { dx: 1, dy: 42 },
  { dx: 11, dy: 43 },
  { dx: -14, dy: 45 },
  { dx: -6, dy: 46 },
  { dx: 13, dy: 46 },
];

// The Christmas tree, with its lights and the star. It is a pine like the big ones, with the same
// colors and snow. It sways, so it is drawn in every frame.
export function makeChristmasTreeModel() {
  const drawTree = (colors, time) => {
    drawSwayingPine(
      "christmas-tree",
      CHRISTMAS_TREE,
      getBigPineColors(colors, 2, CHRISTMAS_TREE),
      time,
    );
    drawChristmasLights(time);
  };
  return makeModel(
    "christmas tree",
    getSwayingPineBox(CHRISTMAS_TREE),
    drawNothing,
    "front",
    drawTree,
  );
}

// Each light moves up and down with the branch it hangs on. The star sits on the trunk, so it stays still.
function drawChristmasLights(time) {
  const tree = CHRISTMAS_TREE;
  const topY = tree.baseY - tree.height;
  const tiers = getPineTiers(tree);
  const scale = tree.height / LIGHTS_TREE_HEIGHT;

  CHRISTMAS_LIGHTS.forEach((light, i) => {
    // Each light blinks at its own moment, and the colors move along the tree each second.
    if (Math.sin(time * 3 + i * 1.7) > -0.3) {
      const x = tree.x + toFinePixel(light.dx * scale);
      const y = topY + toFinePixel(light.dy * scale);
      // The tiers go from the lowest to the highest, so the first one at or above the light
      // is the one it hangs on. A light above all tiers hangs on the highest one.
      let tier = tiers.find((oneTier) => oneTier.y <= y);
      if (tier === undefined) {
        tier = tiers[tiers.length - 1];
      }
      const bend = getPineTierBend(tree, tier, time);
      ctx.fillStyle =
        CHRISTMAS_LIGHT_COLORS[(i + Math.floor(time)) % CHRISTMAS_LIGHT_COLORS.length];
      ctx.fillRect(x, y + getBranchBendOffset(tree, tier, bend, x), 1, 1);
    }
  });

  // A star on top. It is 11 fine pixels wide, so its middle column is on the spire at tree.x.
  // It sits low on the spire, so it touches the top branches.
  drawColorPicture(CHRISTMAS_STAR, CHRISTMAS_STAR_COLORS, tree.x - 2.5, topY - 2, FINE_PIXEL);
}
