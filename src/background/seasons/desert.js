// The hot desert: the scene of every season at a hot, dry place, like Cairo, Riyadh or Phoenix (see
// getPlaceSceneRing in season.js). Sand dunes in warm colors with wind ripples, red rock mesas and
// pale bare hills far away, date palms around a spring, sandstone boulders and dry grass. By day a
// warm haze lies over the horizon (see haze.js), and the night is clear. The water of the place shows
// too (see water.js): with no water, dunes run to the horizon, with an oasis pool in the middle; by a
// river, palms stand on its far bank; by a lake or the sea, the water reaches a sandy far shore.

import {
  FINE_PIXEL,
  HORIZON_Y,
  SHORE_Y,
  WIDTH,
  WORLD_HEIGHT,
  ctx,
  drawCached,
  toFinePixel,
  worldOffsetX,
} from "../drawing/canvas.js";
import { mixColors } from "../drawing/colors.js";
import { pseudoRandom, toRadians } from "../../core/math.js";
import { makeRandomPoints } from "../drawing/points.js";
import { drawModels, drawModelsEachFrame, makeModel } from "../drawing/models.js";
import { drawCloudShadows } from "../weather/cloud-shadows.js";
import {
  FAR_MOUNTAINS,
  MOUNTAIN_HELPER_COLORS,
  drawMountains,
  getPlaceMountainShare,
} from "../drawing/mountains.js";
import { drawShoreLine } from "../drawing/trees.js";
import { drawGrassTuft, makeGrassTuftModel } from "../drawing/grass.js";
import { drawSkyline } from "../places/skyline.js";
import { drawWalkPath } from "../drawing/walk-path.js";
import { metersToSteps } from "../drawing/sizes.js";
import { makePalmModel } from "../drawing/palms.js";
import { drawHaze } from "../drawing/haze.js";
import {
  SEA_SHORE_COLORS,
  drawPlaceWater,
  drawSeaShore,
  drawWaterDownToBottom,
  getPlaceWaterColors,
  getShownWaterKind,
  getWaterTopY,
  hasWaterToTheHorizon,
} from "../drawing/water.js";

// Daytime colors. At other times of day, the sky tint mixes into them.
export const DESERT_COLORS = {
  ...MOUNTAIN_HELPER_COLORS,
  // Pale, bare hills far away in the haze, and the red sandstone of the mesas in front of them. The
  // skyline mixes farMountain into its buildings (see skyline.js).
  farMountain: "#d4b8a0",
  mountain: "#b87a52",
  mesaLight: "#d89c6c",
  mesaShade: "#8c5638",
  mesaBand: "#a2683f",
  // The warm haze of a hot day over the horizon (see haze.js).
  haze: "#f2e0c4",
  hazeStrength: 0.55,
  // An oasis lake or a river: green-blue. By the sea: the turquoise of a warm, shallow sea.
  lake: ["#3f9a9c", "#348a8e", "#2a7a80"],
  lakeShine: "#a6dcd4",
  sea: ["#3aa6b6", "#2f96aa", "#26849a"],
  seaShine: "#b4e6e8",
  ...SEA_SHORE_COLORS,
  seaRock: "#a8825e",
  seaRockLight: "#d0a87c",
  seaRockShade: "#6e5038",
  seaweed: "#8a7a4a",
  // The far dunes, mixed toward farSandHaze with the distance.
  farSand: "#e2bc82",
  farSandShade: "#c89a62",
  farSandHaze: "#ead8bc",
  // The sand of the near dunes, from the far row to the near row, the sunny crests, the shaded slip
  // faces, and the wind ripples with their lit edge.
  sand: ["#ecc68a", "#e4ba7a", "#dcae6c"],
  sandLight: "#f6dcaa",
  sandShade: "#c4935c",
  ripple: "#d0a066",
  rippleLight: "#f4d8a2",
  // The sandy far shore of a lake or the sea, and the green strip on the far bank of a river.
  farShore: "#e6c890",
  riverBank: "#5e7a3a",
  // The track where the people walk: packed sand with footprints (see walk-path.js).
  walkPath: "#d6b07a",
  walkPathEdge: "#bc935e",
  walkPathMark: "#c49a62",
  // Dry desert grass and a grey-green desert shrub.
  grassTuft: ["#8c7a46", "#b4a060", "#d8c68a"],
  shrub: ["#66704a", "#848e62", "#a6ae80"],
  // The sandstone boulders, lit from the left.
  rock: "#b88660",
  rockLight: "#dcae82",
  rockShade: "#7c5438",
  // The date palms: a grey-brown trunk with frond stubs, grey-green fronds and orange dates.
  palmTrunkLight: "#b4946a",
  palmTrunk: "#8c6e4c",
  palmRing: "#5e4630",
  palmLeafHighlight: "#c8d090",
  palmLeafLight: "#98ac68",
  palmLeaf: "#6e8a50",
  palmLeafShade: "#4c6a3c",
  palmLeafBack: "#3c5632",
  dates: "#a8522a",
  datesLight: "#e08a3a",
  // The small far palms: dark, mid and light green.
  farPalm: ["#3c5432", "#566e40", "#7c8e56"],
  // The water of the oasis pool.
  pool: "#3a8e90",
  poolShine: "#b4e0d8",
};

// The date palms in front: where the trunk stands, its height from sizes.js, how far its top leans
// to the right, and the size of the crown next to the big palm of the beach. They stand where the big
// trees of the other scenes stand, so none stands on the walk path or covers the people.
const DATE_PALMS = [
  { name: "date palm 1", baseX: 24, baseY: 172, meters: 9, trunkBend: 3, size: 0.72 },
  { name: "date palm 2", baseX: 64, baseY: 165, meters: 8, trunkBend: -2, size: 0.62 },
  { name: "young date palm", baseX: 294, baseY: 174, meters: 5, trunkBend: -3, size: 0.52 },
];

// The oasis in the dunes, with no other water near: a pool fed by a spring, with date palms around
// it. OASIS_GROUND_Y is the y of the near edge of the pool. The palms stand around it.
const OASIS_GROUND_Y = 128;
const OASIS_POOL = { x: 194, width: 46, depth: 5 };
const OASIS_PALMS = [
  { name: "oasis palm 1", baseX: 186, baseY: 127.5, meters: 10, trunkBend: -2 },
  { name: "oasis palm 2", baseX: 197, baseY: 128.5, meters: 7, trunkBend: 1.5 },
  { name: "oasis palm 3", baseX: 236, baseY: 127, meters: 11, trunkBend: 2 },
  { name: "oasis palm 4", baseX: 247, baseY: 128, meters: 8, trunkBend: -1.5 },
];
// The crown of a date palm in front, 9 m tall at y 172, has size 0.72. A palm keeps the same shape
// at every size, so its crown grows with its trunk.
const CROWN_SIZE_PER_STEP = 0.72 / metersToSteps(9, 172);

// The palms along the far bank of a river, and at the far shore of a lake or the sea, stand in groves
// every GROVE_SPACING steps. Each grove of a river bank has a few palms of real size, and each grove
// at the horizon a few small palms, like the far forest of the other scenes.
const GROVE_SPACING = 46;
const RIVER_BANK_Y = 125.5;

// The sandstone boulders: { x, groundY, meters } for each one, the biggest first. meters is the
// height. A boulder is about one and a half times as wide.
const BOULDERS = [
  { x: 250, groundY: 160, meters: 1.6 },
  { x: 240, groundY: 161, meters: 0.9 },
  { x: 260, groundY: 161.5, meters: 0.6 },
];

// The parts of the desert scene sceneName, in the order they are drawn (see models.js). Each desert
// scene of the ring has its own date palms: a palm keeps its cached crown by its name (see palms.js),
// and two desert scenes show at once in a join.
export function makeDesertModels(sceneName) {
  return [
    ...DESERT_PARTS,
    ...DATE_PALMS.map((palm) => makeDatePalmModel(sceneName, palm)),
    ...OASIS_PALMS.map((palm) => makeOasisModel(makeDatePalmModel(sceneName, palm))),
  ];
}

// The parts of the desert that every desert scene shares.
const DESERT_PARTS = [
  makeOasisModel(makeModel("oasis", getOasisBox(), drawOasis, "far")),
  makeModel(
    "far palms",
    { left: 0, top: HORIZON_Y - 8, width: WIDTH, height: 8 },
    (colors) => drawFarShorePalms(colors, 0, WIDTH),
    "far",
  ),
  makeModel(
    "river palms",
    { left: 0, top: RIVER_BANK_Y - 30, width: WIDTH, height: 30 },
    (colors) => drawRiverBankPalms(colors, 0, WIDTH),
    "far",
  ),
  makeModel("boulders", getBouldersBox(), drawBoulders),
  makeDesertShrubModel("desert shrub", 212, 157, 1.2),
  makeGrassTuftModel("tuft 1", 120, 152),
  makeGrassTuftModel("tuft 2", 150, 168),
  makeGrassTuftModel("tuft 3", 196, 166),
  makeGrassTuftModel("tuft 4", 276, 160),
];

// The wind ripples on the near sand: one random start for each ripple line.
const RIPPLE_SEED = 701;
// The near dunes, far to near: their crest at y, how far it goes up and down, how long its waves are
// (frequency), and the sand color of the slope in front of it.
const NEAR_DUNES = [
  { y: 147, amplitude: 2.5, frequency: 0.045, phase: 0.6, sandIndex: 0 },
  { y: 156, amplitude: 3, frequency: 0.032, phase: 2.1, sandIndex: 1 },
  { y: 166, amplitude: 3.5, frequency: 0.026, phase: 4, sandIndex: 2 },
];
// The far dunes, from the horizon down: how far away each row of crests is, in meters, on the scale
// of sizes.js (the ground at the shore, y 140, is about 60 m away). A dune is about this tall.
const FAR_DUNE_METERS = [2400, 1300, 800, 520, 340, 230, 160, 115, 85];
const DUNE_HEIGHT_METERS = 2.5;
// The scale of sizes.js for the far rows (see far-fields.js): a thing twice as far away stands half as
// far below the horizon.
const NEAR_GROUND_METERS = 60;

const poolShines = makeRandomPoints(7, 0, 1, 702);
const lakeShines = makeRandomPoints(20, HORIZON_Y + 6, SHORE_Y - 4, 703);

// The top edge of the sand in front goes gently up and down, a bit other than in the other scenes.
export function getDuneTopY(x) {
  return SHORE_Y + toFinePixel(Math.sin(x * 0.03 + 1) * 3);
}

// The y of the crest of a near dune at a world x: two waves, so the dunes do not look the same.
function getNearCrestY(dune, worldX) {
  const wave = Math.sin(worldX * dune.frequency + dune.phase);
  const smallWave = Math.sin(worldX * dune.frequency * 2.7 + dune.phase * 1.3);
  return dune.y + dune.amplitude * (wave + 0.35 * smallWave);
}

// The sand in front, from getTopY(x) down: the near dunes, far to near, each with its crest lit where
// it rises to the right and a shaded slip face where it falls, and wind ripples between them. The light
// comes from the left. Everything follows the world x, so the dunes go on into a join.
function drawNearDunes(colors, fromX, toX, getTopY) {
  for (let x = toFinePixel(fromX); x < toX; x += FINE_PIXEL) {
    const worldX = x + worldOffsetX;
    const topY = getTopY(x);
    ctx.fillStyle = colors.sand[0];
    ctx.fillRect(x, topY, FINE_PIXEL, WORLD_HEIGHT - topY);
    ctx.fillStyle = colors.sandLight;
    ctx.fillRect(x, topY, FINE_PIXEL, 1);
    let ripplesTopY = topY + 2;
    NEAR_DUNES.forEach((dune) => {
      const crestY = toFinePixel(getNearCrestY(dune, worldX));
      if (crestY < topY + 2) {
        return;
      }
      drawRipples(colors, x, worldX, ripplesTopY, crestY - 1);
      ctx.fillStyle = colors.sand[dune.sandIndex];
      ctx.fillRect(x, crestY, FINE_PIXEL, WORLD_HEIGHT - crestY);
      const fall = getNearCrestY(dune, worldX + FINE_PIXEL) - getNearCrestY(dune, worldX);
      if (fall > 0) {
        // The slip face falls away from the light: the steeper, the deeper its shade.
        ctx.fillStyle = colors.sandShade;
        const depth = Math.min(3, toFinePixel(fall * 14) + FINE_PIXEL);
        ctx.fillRect(x, crestY, FINE_PIXEL, depth);
      } else {
        ctx.fillStyle = colors.sandLight;
        ctx.fillRect(x, crestY, FINE_PIXEL, FINE_PIXEL);
      }
      ripplesTopY = crestY + 3;
    });
    drawRipples(colors, x, worldX, ripplesTopY, WORLD_HEIGHT);
  }
}

// The wind ripples in one fine column from topY to bottomY: thin lines across the sand, a dark one with
// a lit one above it, that wave a little and break now and then. They get further apart nearer to us.
function drawRipples(colors, x, worldX, topY, bottomY) {
  const fineColumn = Math.round(worldX / FINE_PIXEL);
  for (let line = 0; line < 40; line++) {
    const baseY = 141 + line * (1.6 + line * 0.06);
    const y = toFinePixel(baseY + Math.sin(worldX * 0.21 + line * 1.7) * 0.6);
    if (y >= bottomY) {
      return;
    }
    if (y < topY + FINE_PIXEL) {
      continue;
    }
    // pseudoRandom breaks the lines into pieces, the same in every frame.
    if (pseudoRandom(Math.floor(fineColumn / 6) + line * 97, RIPPLE_SEED) < 0.25) {
      continue;
    }
    ctx.fillStyle = colors.ripple;
    ctx.fillRect(x, y, FINE_PIXEL, FINE_PIXEL);
    ctx.fillStyle = colors.rippleLight;
    ctx.fillRect(x, y - FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
  }
}

// The y of a far row that is meters away (see sizes.js).
function getFarRowY(meters) {
  return HORIZON_Y + ((SHORE_Y - HORIZON_Y) * NEAR_GROUND_METERS) / meters;
}

// The far dunes from the horizon down to getBottomY(x): rows of crests, each mixed more toward the
// haze the further away it is. Where a crest falls to the right, away from the light, its slip face is
// in the shade: deepest under the top of the dune, and none in the trough. Where it rises, its crest
// is lit. Under the far row, the plain in the haze fills up to the horizon, so no sky shows under it.
// They follow the world x, so they go on into a join.
function drawFarDunes(colors, fromX, toX, getBottomY) {
  ctx.fillStyle = colors.farSandHaze;
  for (let x = toFinePixel(fromX); x < toX; x += FINE_PIXEL) {
    ctx.fillRect(x, HORIZON_Y, FINE_PIXEL, Math.max(0, getBottomY(x) - HORIZON_Y));
  }
  FAR_DUNE_METERS.forEach((meters, row) => {
    const rowY = getFarRowY(meters);
    const height = metersToSteps(DUNE_HEIGHT_METERS, rowY);
    const haze = Math.min(1, meters / 2600) * 0.8;
    const sandColor = mixColors(colors.farSand, colors.farSandHaze, haze);
    const shadeColor = mixColors(colors.farSandShade, colors.farSandHaze, haze);
    const lightColor = mixColors(colors.sandLight, colors.farSandHaze, haze);
    for (let x = toFinePixel(fromX); x < toX; x += FINE_PIXEL) {
      const worldX = x + worldOffsetX;
      const bottomY = getBottomY(x);
      const crestY = toFinePixel(rowY - height * getFarDuneShare(worldX, row));
      if (crestY >= bottomY) {
        continue;
      }
      ctx.fillStyle = sandColor;
      ctx.fillRect(x, crestY, FINE_PIXEL, bottomY - crestY);
      const share = getFarDuneShare(worldX, row);
      if (getFarDuneShare(worldX + FINE_PIXEL, row) < share) {
        const depth = toFinePixel(height * share * 0.7) + FINE_PIXEL;
        ctx.fillStyle = shadeColor;
        ctx.fillRect(x, crestY, FINE_PIXEL, Math.min(bottomY - crestY, depth));
      } else {
        ctx.fillStyle = lightColor;
        ctx.fillRect(x, crestY, FINE_PIXEL, FINE_PIXEL);
      }
    }
  });
}

// How high a far dune stands at a world x, from 0 to 1: humps of different widths in each row.
function getFarDuneShare(worldX, row) {
  const frequency = 0.05 + row * 0.012;
  const wave = Math.sin(worldX * frequency + row * 2.3) + 0.5 * Math.sin(worldX * frequency * 2.3);
  return Math.max(0, wave + 0.6) / 2.1;
}

// The mesas: flat tops of hard rock with steep cliffs, and slopes of fallen stones below them. Each
// cell of MESA_CELL steps of the world x has one, or none. The cliffs show bands of rock. The left side
// of a mesa faces the light. getHeightShare(x) lets a join sink them into the sea.
const MESA_CELL = 72;
const MESA_SEED = 704;

// The mesa of a cell: its middle, the half width of its flat top, its height, and how wide its slope
// is. null when the cell has none.
function getMesa(cell) {
  if (pseudoRandom(cell, MESA_SEED) < 0.25) {
    return null;
  }
  const height = (7 + pseudoRandom(cell, MESA_SEED + 1) * 10) * getPlaceMountainShare();
  return {
    middleX: cell * MESA_CELL + 16 + pseudoRandom(cell, MESA_SEED + 2) * 40,
    topHalfWidth: 4 + pseudoRandom(cell, MESA_SEED + 3) * 14,
    height,
    slopeWidth: 4 + height * 0.8,
  };
}

// How high a mesa stands at a world x: its flat top, a cliff of a third of its height at the edge of
// the top, and its slope down to the plain.
function getMesaHeightAt(mesa, worldX) {
  const distance = Math.abs(worldX - mesa.middleX) - mesa.topHalfWidth;
  if (distance <= 0) {
    return mesa.height;
  }
  const slopeShare = 1 - distance / mesa.slopeWidth;
  if (slopeShare <= 0) {
    return 0;
  }
  return mesa.height * 0.68 * Math.pow(slopeShare, 1.4);
}

function drawMesas(colors, fromX, toX, getHeightShare = () => 1) {
  for (let x = toFinePixel(fromX); x < toX; x += FINE_PIXEL) {
    const worldX = x + worldOffsetX;
    const cell = Math.floor(worldX / MESA_CELL);
    // The highest mesa at this x, of this cell and the 2 next to it.
    let highest = null;
    let height = 0;
    for (let near = cell - 1; near <= cell + 1; near++) {
      const mesa = getMesa(near);
      if (mesa === null) {
        continue;
      }
      const mesaHeight = getMesaHeightAt(mesa, worldX);
      if (mesaHeight > height) {
        height = mesaHeight;
        highest = mesa;
      }
    }
    height = toFinePixel(height * getHeightShare(x));
    if (highest === null || height <= 0) {
      continue;
    }
    const topY = HORIZON_Y - height;
    const isTop = Math.abs(worldX - highest.middleX) <= highest.topHalfWidth;
    let sideColor = colors.mesaShade;
    if (worldX < highest.middleX) {
      sideColor = colors.mesaLight;
    }
    ctx.fillStyle = isTop ? colors.mountain : sideColor;
    ctx.fillRect(x, topY, FINE_PIXEL, height);
    if (isTop) {
      // The cliff under the flat top shows its bands of rock, a fine pixel each step down.
      const cliffHeight = toFinePixel(highest.height * 0.32 * getHeightShare(x));
      ctx.fillStyle = colors.mesaBand;
      for (let band = 1; band < cliffHeight; band += 1) {
        ctx.fillRect(x, topY + band, FINE_PIXEL, FINE_PIXEL);
      }
      ctx.fillStyle = colors.mesaLight;
      ctx.fillRect(x, topY, FINE_PIXEL, FINE_PIXEL);
    } else if (pseudoRandom(Math.round(worldX / FINE_PIXEL), MESA_SEED + 5) < 0.3) {
      // Fallen stones on the slope.
      ctx.fillStyle = colors.mesaBand;
      const stoneY = topY + toFinePixel(pseudoRandom(worldX, MESA_SEED + 6) * height);
      ctx.fillRect(x, stoneY, FINE_PIXEL, FINE_PIXEL);
    }
  }
}

// A small palm, like those far away: a thin trunk and a crown of fronds that hang more the lower they
// start. colors.farPalm is dark, mid and light. height is in grid steps.
function drawSmallPalm(colors, x, groundY, height, lean) {
  const trunkHeight = toFinePixel(height * 0.72);
  const topX = toFinePixel(x + lean);
  // A bigger palm, nearer to us, has a trunk of 2 fine pixels in the trunk colors, lit on the left.
  const isBig = height > 14;
  for (let rise = 0; rise < trunkHeight; rise += FINE_PIXEL) {
    const trunkX = toFinePixel(x + (lean * rise) / trunkHeight);
    const y = groundY - rise - FINE_PIXEL;
    if (isBig) {
      ctx.fillStyle = colors.palmTrunkLight;
      ctx.fillRect(trunkX - FINE_PIXEL, y, FINE_PIXEL, FINE_PIXEL);
      ctx.fillStyle = colors.palmTrunk;
    } else {
      ctx.fillStyle = colors.farPalm[0];
    }
    ctx.fillRect(trunkX, y, FINE_PIXEL, FINE_PIXEL);
  }
  const topY = groundY - trunkHeight;
  const frondLength = height * 0.32;
  const angles = [-160, -128, -100, -75, -48, -18, 165, 15];
  angles.forEach((angle, i) => {
    const radians = toRadians(angle);
    const droop = frondLength * (0.35 + Math.abs(Math.cos(radians)) * 0.35);
    ctx.fillStyle = colors.farPalm[i % 2 === 0 ? 1 : 0];
    for (let along = FINE_PIXEL; along <= frondLength; along += FINE_PIXEL) {
      const share = along / frondLength;
      const frondX = toFinePixel(topX + Math.cos(radians) * along);
      const frondY = toFinePixel(topY + Math.sin(radians) * along + droop * share * share);
      ctx.fillRect(frondX, frondY, FINE_PIXEL, FINE_PIXEL);
      // The leaflets hang under the rib of a bigger palm, longest in the middle of the frond.
      if (isBig && share > 0.15 && share < 0.95) {
        const leaflet = toFinePixel(Math.sin(share * Math.PI) * 1.5) + FINE_PIXEL;
        ctx.fillRect(frondX, frondY + FINE_PIXEL, FINE_PIXEL, leaflet);
      }
    }
  });
  ctx.fillStyle = colors.farPalm[2];
  ctx.fillRect(topX - FINE_PIXEL, topY - FINE_PIXEL, 2 * FINE_PIXEL, FINE_PIXEL);
}

// The palms of the groves from fromX to toX, standing at groundY: in each cell of GROVE_SPACING steps
// one grove of 2 to 4 palms, or none. getHeight(i) gives the height of the palm. They follow the
// world x, so they go on into a join. seed keeps the groves of the river and of the horizon apart.
function drawGroves(colors, fromX, toX, groundY, getHeight, seed) {
  const firstCell = Math.floor((fromX + worldOffsetX) / GROVE_SPACING) - 1;
  const lastCell = Math.floor((toX + worldOffsetX) / GROVE_SPACING) + 1;
  for (let cell = firstCell; cell <= lastCell; cell++) {
    if (pseudoRandom(cell, seed) < 0.35) {
      continue;
    }
    const count = 2 + Math.floor(pseudoRandom(cell, seed + 1) * 3);
    for (let i = 0; i < count; i++) {
      const worldX = cell * GROVE_SPACING + 6 + i * 5 + pseudoRandom(cell * 7 + i, seed + 2) * 4;
      const x = toFinePixel(worldX - worldOffsetX);
      if (x < fromX - 10 || x > toX + 10) {
        continue;
      }
      const lean = (pseudoRandom(cell * 7 + i, seed + 3) - 0.5) * 3;
      drawSmallPalm(colors, x, groundY, getHeight(cell * 7 + i), lean);
    }
  }
}

// The small palms at the sandy far shore of a lake or the sea, not to scale, like the far forest of
// the other scenes.
function drawFarShorePalms(colors, fromX, toX) {
  if (!hasWaterToTheHorizon()) {
    return;
  }
  drawGroves(colors, fromX, toX, HORIZON_Y - 1, (i) => 5 + pseudoRandom(i, 705) * 3, 706);
}

// The palms on the far bank of a river, about 8 to 12 m tall (see sizes.js), over a green strip of
// fields and reeds along the water.
function drawRiverBankPalms(colors, fromX, toX) {
  if (getShownWaterKind() !== "river") {
    return;
  }
  ctx.fillStyle = colors.riverBank;
  ctx.fillRect(fromX, RIVER_BANK_Y - FINE_PIXEL, toX - fromX, 1);
  drawGroves(
    colors,
    fromX,
    toX,
    RIVER_BANK_Y,
    (i) => metersToSteps(8 + pseudoRandom(i, 707) * 4, RIVER_BANK_Y),
    708,
  );
}

function getOasisBox() {
  const pool = OASIS_POOL;
  return {
    left: pool.x - 4,
    top: OASIS_GROUND_Y - pool.depth - 1,
    width: pool.width + 8,
    height: pool.depth + 2,
  };
}

// The oasis and its palms stand in the dunes only where the place has no other water.
function makeOasisModel(model) {
  model.fitsPlace = () => getShownWaterKind() === "none";
  return model;
}

// The oasis pool: an oval, flat as seen from the dunes, with a dark far edge, lines of light on it, a
// rim of wet sand, and green reeds at both ends.
function drawOasis(colors) {
  const pool = OASIS_POOL;
  const middleY = OASIS_GROUND_Y - pool.depth / 2;
  for (let x = pool.x; x < pool.x + pool.width; x += FINE_PIXEL) {
    const share = (x + FINE_PIXEL / 2 - pool.x) / pool.width;
    const halfDepth = toFinePixel((pool.depth / 2) * Math.sqrt(1 - (2 * share - 1) ** 2));
    if (halfDepth <= 0) {
      continue;
    }
    ctx.fillStyle = colors.sandShade;
    ctx.fillRect(x, middleY - halfDepth - FINE_PIXEL, FINE_PIXEL, 2 * halfDepth + 2 * FINE_PIXEL);
    ctx.fillStyle = colors.pool;
    ctx.fillRect(x, middleY - halfDepth, FINE_PIXEL, 2 * halfDepth);
    ctx.fillStyle = colors.farPalm[0];
    ctx.fillRect(x, middleY - halfDepth, FINE_PIXEL, FINE_PIXEL);
  }
  ctx.fillStyle = colors.poolShine;
  poolShines.forEach((shine, i) => {
    const x = toFinePixel(pool.x + 8 + (shine.x / WIDTH) * (pool.width - 18));
    const y = toFinePixel(middleY - 1 + (i % 3) * FINE_PIXEL * 2);
    ctx.fillRect(x, y, shine.length, FINE_PIXEL);
  });
  drawGrassTuft(pool.x + 3, OASIS_GROUND_Y - 1.5, 5, colors.farPalm);
  drawGrassTuft(pool.x + pool.width - 4, OASIS_GROUND_Y - 1.5, 6, colors.farPalm);
}

function getBouldersBox() {
  const biggest = metersToSteps(BOULDERS[0].meters, BOULDERS[0].groundY);
  const left = BOULDERS[1].x - biggest;
  return {
    left,
    top: BOULDERS[0].groundY - biggest - 1,
    width: BOULDERS[2].x + biggest - left,
    height: biggest + 3,
  };
}

const BOULDER_SEED = 711;

// The sandstone boulders (see drawBoulder), each with a shadow on the sand to the right.
function drawBoulders(colors) {
  BOULDERS.forEach((boulder, i) => {
    const height = toFinePixel(metersToSteps(boulder.meters, boulder.groundY));
    const halfWidth = toFinePixel(height * 0.75);
    ctx.fillStyle = colors.sandShade;
    ctx.fillRect(boulder.x, boulder.groundY - FINE_PIXEL, toFinePixel(halfWidth * 1.5), 1);
    drawBoulder(colors, boulder.x, boulder.groundY, halfWidth, height, BOULDER_SEED + i);
  });
}

// A weathered sandstone boulder, one fine column at a time: a round top that is a bit lumpy, a broad
// foot, the top left in the light, the right side in the shade, a band in the stone, and sand blown
// against its foot.
function drawBoulder(colors, middleX, groundY, halfWidth, height, seed) {
  const bandY = toFinePixel(groundY - height * (0.35 + 0.2 * pseudoRandom(0, seed)));
  for (let x = toFinePixel(middleX - halfWidth); x < middleX + halfWidth; x += FINE_PIXEL) {
    const share = (x + FINE_PIXEL / 2 - middleX) / halfWidth;
    const lump = 1 + (pseudoRandom(Math.floor((x - middleX) / 1.5), seed) - 0.5) * 0.12;
    const topY = toFinePixel(groundY - height * Math.pow(1 - share * share, 0.35) * lump);
    if (topY >= groundY) {
      continue;
    }
    let sideColor = colors.rock;
    if (share > 0.35) {
      sideColor = colors.rockShade;
    }
    ctx.fillStyle = sideColor;
    ctx.fillRect(x, topY, FINE_PIXEL, groundY - topY);
    if (share < 0.2) {
      ctx.fillStyle = colors.rockLight;
      ctx.fillRect(x, topY, FINE_PIXEL, toFinePixel((groundY - topY) * 0.3) + FINE_PIXEL);
    }
    if (bandY > topY + FINE_PIXEL) {
      ctx.fillStyle = colors.mesaBand;
      ctx.fillRect(x, bandY, FINE_PIXEL, FINE_PIXEL);
    }
    ctx.fillStyle = colors.rockShade;
    ctx.fillRect(x, groundY - FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
  }
  ctx.fillStyle = colors.sand[1];
  ctx.fillRect(toFinePixel(middleX - halfWidth - 1), groundY - FINE_PIXEL, 1.5, FINE_PIXEL);
}

// A desert shrub: a low, wide bush of small grey-green leaves, open at its edges, on a few bare
// stems, with dry grass at its foot. meters is its height. It is about twice as wide.
function makeDesertShrubModel(name, x, groundY, meters) {
  const height = toFinePixel(metersToSteps(meters, groundY));
  const halfWidth = height;
  const box = {
    left: x - halfWidth - 1,
    top: groundY - height - 1,
    width: 2 * halfWidth + 2,
    height: height + 2,
  };
  return makeModel(name, box, (colors) => {
    ctx.fillStyle = colors.palmRing;
    ctx.fillRect(x - 1, toFinePixel(groundY - height * 0.4), FINE_PIXEL, toFinePixel(height * 0.4));
    ctx.fillRect(
      x + 1.5,
      toFinePixel(groundY - height * 0.3),
      FINE_PIXEL,
      toFinePixel(height * 0.3),
    );
    for (let dx = -halfWidth; dx < halfWidth; dx += FINE_PIXEL) {
      const share = (dx + FINE_PIXEL / 2) / halfWidth;
      const column = Math.round(dx / FINE_PIXEL);
      const random = pseudoRandom(column, 709);
      const topY = toFinePixel(
        groundY - height * Math.sqrt(1 - share * share) * (0.8 + 0.2 * random),
      );
      const bottomY = toFinePixel(groundY - height * 0.3 * (1 - Math.abs(share)));
      for (let y = topY; y < bottomY; y += FINE_PIXEL) {
        const leafRandom = pseudoRandom(column * 41 + y * 2, 710);
        const isEdge = y < topY + 1 || Math.abs(share) > 0.8;
        if (leafRandom < 0.15 || (isEdge && leafRandom < 0.35)) {
          continue;
        }
        let color = colors.shrub[1];
        if (share > 0.3 || y > bottomY - 1.5) {
          color = colors.shrub[0];
        } else if (share < -0.1 && y < topY + 1.5) {
          color = colors.shrub[2];
        }
        ctx.fillStyle = color;
        ctx.fillRect(x + dx, y, FINE_PIXEL, FINE_PIXEL);
      }
    }
    drawGrassTuft(x, groundY, 2 * halfWidth - 4, colors.grassTuft);
  });
}

// A date palm of the desert scene sceneName. It sways a little in the wind, so it is drawn in every
// frame (see palms.js). A palm with no size of its own gets a crown that fits the height of its trunk.
function makeDatePalmModel(sceneName, palm) {
  const trunkHeight = metersToSteps(palm.meters, palm.baseY);
  return makePalmModel(sceneName + " " + palm.name, {
    baseX: palm.baseX,
    baseY: palm.baseY,
    trunkHeight,
    trunkBend: palm.trunkBend,
    size: palm.size ?? trunkHeight * CROWN_SIZE_PER_STEP,
    isDatePalm: true,
  });
}

// The water, the far dunes and the sand in front, for the strip between two scenes (see joins.js).
// getGroundTopY gives the top edge of the sand, and getWaterTopY where the water starts: the far
// dunes go down to it.
export function drawDesertBase(colors, time, fromX, toX, getGroundTopY, getWaterTopY) {
  drawWaterDownToBottom(getPlaceWaterColors(colors), SHORE_Y + 6, fromX, toX);
  drawFarDunes(colors, fromX, toX, getWaterTopY);
  drawRiverBankPalms(colors, fromX, toX);
  drawNearDunes(colors, fromX, toX, getGroundTopY);
  drawSeaShore(colors, fromX, toX, getGroundTopY, getWaterTopY);
  drawWalkPath(colors, false, fromX, toX);
}

// The pale hills, the mesas, the far shore and the skyline, for the strip between two scenes (see
// joins.js). getHeightShare makes the hills sink into the sea, in the join next to the beach.
export function drawDesertFarLand(colors, fromX, toX, getHeightShare) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, null, colors, fromX, toX, getHeightShare);
  drawMesas(colors, fromX, toX, getHeightShare);
  drawFarShore(colors, fromX, toX);
  drawSkyline(colors, fromX, toX, getHeightShare);
}

// The sandy far shore of a lake or the sea, with its palms.
function drawFarShore(colors, fromX, toX) {
  if (!hasWaterToTheHorizon()) {
    return;
  }
  drawFarShorePalms(colors, fromX, toX);
  drawShoreLine(colors.farShore, fromX, toX);
}

// Everything in the desert that does not move. models are the parts of the scene (see
// makeDesertModels).
function drawDesertLand(colors, models) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, null, colors);
  drawMesas(colors, 0, WIDTH);
  drawFarDunes(colors, 0, WIDTH, (x) => getWaterTopY(x, getDuneTopY(x)));
  drawModels(models, colors, "far");
  if (hasWaterToTheHorizon()) {
    drawShoreLine(colors.farShore);
  }
  // A big city has buildings at the horizon (see skyline.js).
  drawSkyline(colors);
  drawNearDunes(colors, 0, WIDTH, getDuneTopY);
  drawSeaShore(colors, 0, WIDTH, getDuneTopY);
  drawWalkPath(colors, false);
}

// The desert scene sceneName, with its models (see makeDesertModels). Its caches are named after the
// scene, because two desert scenes show at once in a join, each at its own place in the world.
export function drawDesert(colors, time, sky, sceneName, models) {
  // The water moves, so it is drawn in every frame. The land covers its edges.
  drawPlaceWater(colors, lakeShines, time, sky, SHORE_Y + 6);
  drawCached(sceneName, colors, (dayColors) => drawDesertLand(dayColors, models));
  drawHaze(colors);
  // The cloud shadows lie on the ground, so the rocks and the palms in front cover them.
  drawCloudShadows(sky, time, WIDTH);
  drawCached(sceneName + "-front", colors, (dayColors) => drawModels(models, dayColors, "front"));
  // The date palms sway, so they are drawn in every frame.
  drawModelsEachFrame(models, colors, time, sky, "front");
}
