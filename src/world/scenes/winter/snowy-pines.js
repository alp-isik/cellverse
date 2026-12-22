// The big snowy pines of the winter, and the 3 greens of all winter pines.

import { deriveColors, tintColors } from "../../drawing/colors.js";
import { drawNothing, makeModel } from "../../drawing/models.js";
import { drawSwayingPine, getPineMaxBranchLength } from "../../plants/pines.js";

// A box around a swaying pine: its widest branches and its full height, with room for the sway.
export function getSwayingPineBox(pine) {
  const branchLength = getPineMaxBranchLength(pine);
  return {
    left: Math.floor(pine.x - branchLength - 2),
    top: Math.floor(pine.baseY - pine.height - 2),
    width: Math.ceil(branchLength * 2 + 4),
    height: Math.ceil(pine.height + 2),
  };
}

// A big pine. It sways, so it is drawn in every frame. green picks one of the 3 greens.
export function makeBigPineModel(name, pine, green) {
  const drawPine = (colors, time) =>
    drawSwayingPine(name, pine, getBigPineColors(colors, green, pine), time);
  return makeModel(name, getSwayingPineBox(pine), drawNothing, "front", drawPine);
}

// The colors for a pine with snow, in one of the 3 greens (green is 0, 1 or 2).
// All winter pines use it: the big ones, the ones in the joins and the far ones.
export function getWinterPineColors(colors, green) {
  const pineColors = {
    leavesShadow: colors.pineShadow[green],
    leavesDark: colors.pineDark[green],
    leaves: colors.pine[green],
    leavesLight: colors.pineLight[green],
    trunk: colors.trunk,
    trunkLight: colors.trunkLight,
    trunkDark: colors.trunkDark,
    snowLit: colors.treeSnowLit,
    snowShaded: colors.treeSnowShaded,
    snowShadow: colors.treeSnowShadow,
    // The blue shadow on the snow at the foot of a big pine (see drawSwayingPine).
    footShadow: colors.snowShadow,
  };
  return pineColors;
}

// The ground line of the nearest big pines, and how much the pine furthest back is mixed toward
// the ice. A pine further back is a little paler, so a group of pines does not merge into one.
const NEAREST_PINE_BASE_Y = 172;
const FURTHEST_PINE_BASE_Y = 155;
const FURTHEST_PINE_PALENESS = 0.15;

// The colors of a big pine in one of the 3 greens, paler the further back it stands.
// The pine caches its parts, so the colors keep the day colors (see deriveColors in colors.js).
export function getBigPineColors(colors, green, pine) {
  const distance =
    (NEAREST_PINE_BASE_Y - pine.baseY) / (NEAREST_PINE_BASE_Y - FURTHEST_PINE_BASE_Y);
  const paleness = Math.min(1, Math.max(0, distance)) * FURTHEST_PINE_PALENESS;
  return deriveColors(colors, (setColors) =>
    tintColors(getWinterPineColors(setColors, green), setColors.ice[0], paleness),
  );
}
