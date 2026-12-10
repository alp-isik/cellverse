// Summer: a beach with the trees of the place (palms, a stone pine, leafy trees or a birch), and an
// island with a lighthouse far out at sea.

import {
  FINE_PIXEL,
  HEIGHT,
  HORIZON_Y,
  WIDTH,
  ctx,
  drawCached,
  getCachedCanvas,
  toFinePixel,
  worldOffsetX,
} from "../drawing/canvas.js";
import { easeInOut, makeRandomPoints, pseudoRandom, toRadians } from "../drawing/math.js";
import { drawBands, drawColorPicture, drawLine } from "../drawing/shapes.js";
import {
  drawModels,
  drawModelsEachFrame,
  drawNothing,
  drawPickedModel,
  makeModel,
} from "../drawing/models.js";
import { UMBRELLA_CROWN, drawBush, makeStrokeTreeModel } from "../drawing/trees.js";
import { drawReflection } from "../sky/sky.js";
import { WINDOW_LIGHT_COLOR } from "./winter/cabin.js";
import { drawBoatOnPiece } from "../world/boat.js";
import { drawRainRings } from "../weather/rain.js";
import { drawCloudShadows } from "../weather/cloud-shadows.js";
import { SUMMER_FIREFLY_COUNT, drawFireflies, drawGulls, isNight } from "../life/animals.js";
import { getWindStrength, isTooStormyToBeOut } from "../weather/wind.js";
import { getWeatherLook } from "../weather/weather.js";
import { getStepsPerMeter, metersToSteps } from "../drawing/sizes.js";
import { getPointsInStrip } from "../drawing/landscape.js";
import { drawWalkPath } from "../drawing/walk-path.js";

// Daytime colors. At other times of day, the sky tint mixes into them.
export const SUMMER_COLORS = {
  sea: ["#3f8fd0", "#2f7cc0", "#2569ad", "#1d5898"],
  wave: "#7cc0ec",
  foam: "#ffffff",
  wetSand: "#c9a27a",
  sand: "#f2d39b",
  sandDot: "#d9b680",
  // The boardwalk where the people walk (see walk-path.js): the boards, the gaps and edges, and knots.
  walkPath: "#b48a5e",
  walkPathEdge: "#7e5a3a",
  walkPathMark: "#9a7450",
  palmTrunkLight: "#c49a64",
  palmTrunk: "#a0784a",
  palmRing: "#6b4f31",
  palmLeafHighlight: "#d6ec7a",
  palmLeafLight: "#a6d84a",
  palmLeaf: "#5fae3a",
  palmLeafShade: "#2e7a2e",
  palmLeafBack: "#245e2a",
  // Coconuts, in the style of a pixel-art coconut: a dark outline, a brown shell with a light side,
  // and white flesh with a grey middle in a cracked one.
  coconutOutline: "#3a2a22",
  coconutLight: "#c8783a",
  coconut: "#8a5a2a",
  coconutDark: "#5e3c1e",
  coconutFlesh: "#f4f1ea",
  coconutCore: "#9a9a9a",
  coconutCoreLight: "#c4c4c4",
  // The island is far away, so its greens are a bit blue and pale. 3 shades, dark first.
  island: ["#2f6b4c", "#4d9156", "#80bd6c"],
  // The hill at the back is even further away, so it is paler still. Body, then the lit top edge.
  islandFar: ["#7aa596", "#9cc2a8"],
  islandSand: "#e9d9ae",
  islandReflection: "#2f74b4",
  rock: "#8a8f96",
  rockShade: "#5f646b",
  lighthouse: "#f4f1ea",
  lighthouseShade: "#c9c4bb",
  lighthouseTop: "#c8423a",
  // The keeper's dock by the lighthouse, where the sailboat moors.
  dock: "#8a6242",
  dockShade: "#5c3f2a",
  // The 2 beach towels: one with stripes of blue, white and yellow, one of teal, white and coral.
  // Both have a white fringe at the ends.
  towelBlue: "#2f6fc4",
  towelWhite: "#f4f1e8",
  towelYellow: "#f2c23a",
  towelTeal: "#2a9a8a",
  towelCoral: "#f08a6a",
  // The beach umbrella: red and white stripes, a darker rim and a light pole.
  beachUmbrella: "#d8483a",
  beachUmbrellaLight: "#f4f1e8",
  beachUmbrellaRim: "#a8332a",
  beachUmbrellaPole: "#d8d4cc",
};

// The trees on the beach of the shown place: "palms", "stonePines", "leafyTrees" or "birch" (see
// getBeachTreesWith in climate.js). main.js sets it in each frame with setBeachTrees.
let beachTrees = "palms";

export function setBeachTrees(kind) {
  beachTrees = kind;
}

// True when the beach of the shown place has these trees.
function hasBeachTrees(kind) {
  if (beachTrees === kind) {
    return true;
  }
  return false;
}

// The colors of the trees on the beach, for each kind of trees. The palm colors are in SUMMER_COLORS,
// because the bay and the joins use them too.
const BEACH_TREE_COLORS = {
  palms: {},
  // The brown trunks and the leaves of the leafy trees of the bay and the summer lake.
  leafyTrees: {
    trunkLight: "#a88466",
    trunk: "#76543c",
    trunkShade: "#4c3424",
    bark: "#3a2618",
    leafyTree: ["#1f5424", "#367e30", "#5fae3a", "#a6d84a"],
    grassTuft: ["#36742e", "#5aa83a", "#a2d448"],
  },
  // A stone pine: red-brown bark in plates, and dark grey-green needles.
  stonePines: {
    trunkLight: "#b07a56",
    trunk: "#80503a",
    trunkShade: "#523226",
    bark: "#2e1c14",
    stonePineNeedles: ["#1c3a26", "#2c5632", "#47753c", "#7ea45a"],
    grassTuft: ["#36742e", "#5aa83a", "#a2d448"],
  },
  // A birch: the white bark of the autumn birches, with small light green summer leaves.
  birch: {
    trunkLight: "#ffffff",
    trunk: "#e8e4dc",
    trunkShade: "#9a948c",
    bark: "#2e2a28",
    birchLeaves: ["#2c5e26", "#4a8a32", "#7cbc46", "#c2e27a"],
    grassTuft: ["#36742e", "#5aa83a", "#a2d448"],
  },
};

// The last summer colors for each kind of trees, so the colors are not copied in every frame.
const summerColorsByTrees = {};

// The summer colors for the shown place: SUMMER_COLORS with the colors of its beach trees.
export function getSummerColors() {
  if (summerColorsByTrees[beachTrees] === undefined) {
    summerColorsByTrees[beachTrees] = { ...SUMMER_COLORS, ...BEACH_TREE_COLORS[beachTrees] };
  }
  return summerColorsByTrees[beachTrees];
}

// The lighthouse lamp glows, so the night does not make it darker. That is why it is not in SUMMER_COLORS.
const LIGHTHOUSE_LAMP_COLOR = "#fff1a8";

// The middle of the water line. All seasons have their shore at about y 140, so the shore stays
// level from season to season. The tide moves it up and down from here.
export const SHORE_Y = 140;
// Near the left and right edges of the scene, the tide and the ripples fade out over this width,
// in grid steps. Then the water line meets the joins at a fixed height.
const TIDE_EDGE_WIDTH = 60;

// The island starts at ISLAND_LEFT and goes past the right edge. The lighthouse stands on a rock
// at its left tip. All in grid steps.
// They stay right of the clock, so the clock never covers the lighthouse.
const ISLAND_LEFT = 230;
// The island goes past the right edge of the scene and ends there, in the scene's margin.
export const ISLAND_RIGHT = WIDTH + 36;
const LIGHTHOUSE = { x: 226, baseY: HORIZON_Y - 2, height: 10 };

// The palm's leaves (fronds). They all start at the top of the trunk and spread out like a fan.
// They are drawn in this order, so the last ones are in front.
// angle: the direction a frond starts in, in degrees. 0 is right, -90 is up, 90 is down.
// length: in grid steps. droop: how far the tip hangs below a straight line.
// isBack: back fronds are darker, so the crown looks deep.
// The wind blows to the right, so the right fronds are a bit longer.
const PALM_FRONDS = [
  { angle: -125, length: 28, droop: 20, isBack: true },
  { angle: -55, length: 32, droop: 24, isBack: true },
  { angle: -95, length: 24, droop: 26, isBack: true },
  { angle: -170, length: 38, droop: 28, isBack: false },
  { angle: 150, length: 28, droop: 14, isBack: false },
  { angle: -10, length: 46, droop: 32, isBack: false },
  { angle: 30, length: 32, droop: 16, isBack: false },
  { angle: -140, length: 32, droop: 26, isBack: false },
  { angle: -40, length: 36, droop: 30, isBack: false },
  { angle: 75, length: 22, droop: 6, isBack: false },
];

// Each frond is painted in layers, like the marker strokes in the inspiration.
// The dark strokes are close together, so they make one solid shape with separate tips at the edge.
// The lighter strokes on top are further apart, so each one shows.
// spacing: the space between two strokes along the rib, in grid steps.
// lengthShare: how long the strokes are, compared to the full leaflet.
// width: how wide a stroke starts, in grid steps. It gets thinner toward the tip.
// strokeShare: how many of the places get a stroke.
const FRONT_FROND_LAYERS = [
  { colorName: "palmLeafShade", spacing: 0.5, lengthShare: 1, width: 2, strokeShare: 1 },
  { colorName: "palmLeaf", spacing: 1, lengthShare: 0.7, width: 1.5, strokeShare: 0.9 },
  { colorName: "palmLeafLight", spacing: 1.5, lengthShare: 0.45, width: 1, strokeShare: 0.7 },
  { colorName: "palmLeafHighlight", spacing: 2, lengthShare: 0.25, width: 1, strokeShare: 0.5 },
];
const BACK_FROND_LAYERS = [
  { colorName: "palmLeafBack", spacing: 0.5, lengthShare: 1, width: 2, strokeShare: 1 },
  { colorName: "palmLeafShade", spacing: 1.5, lengthShare: 0.7, width: 1, strokeShare: 0.8 },
];

// Leaflets grow on both sides of the rib. The side that faces down shows the full leaflets,
// and the side that faces up shows shorter ones.
const UPPER_SIDE_SHARE = 0.4;

const waveDashes = makeRandomPoints(30, HORIZON_Y + 4, SHORE_Y - 4, 301);
const sandDots = makeRandomPoints(50, SHORE_Y + 10, HEIGHT, 302);

function drawSea(colors, time, sky) {
  drawBands(colors.sea, HORIZON_Y, HEIGHT);

  ctx.fillStyle = colors.wave;
  waveDashes.forEach((dash, i) => {
    const drift = Math.round(Math.sin(time * 0.8 + i) * 3);
    ctx.fillRect(dash.x + drift, dash.y, dash.length, 1);
  });

  drawReflection(sky, HORIZON_Y, SHORE_Y, time);
  drawRainRings(HORIZON_Y, SHORE_Y, time, sky);
}

// The water line moves in and out like the tide, with small ripples along it.
// Near the edges of the scene, and outside it, it stays still at SHORE_Y.
export function getWaterLineY(x, time) {
  const ripple = Math.sin(x * 0.06 + time) * 2;
  const tide = Math.sin(time * 0.6) * 4;
  const distanceFromEdge = Math.min(x, WIDTH - x);
  const motionShare = easeInOut(Math.min(1, Math.max(0, distanceFromEdge / TIDE_EDGE_WIDTH)));
  return toFinePixel(SHORE_Y + (ripple + tide) * motionShare);
}

// fromX and toX limit the shore to a part of the width.
// getLineY gives the water line at x. A join passes its own, so the edges of two seasons meet.
// The dry sand then moves with it, and keeps the same distance from the water line.
function drawShore(colors, time, fromX = 0, toX = WIDTH, getLineY = (x) => getWaterLineY(x, time)) {
  // The tops of the wet sand, the dry sand and the foam in each column, one fine pixel wide.
  const waterLineYs = [];
  const drySandYs = [];
  const foamYs = [];
  for (let x = fromX; x < toX; x += FINE_PIXEL) {
    const ownWaterLineY = getWaterLineY(x, time);
    const waterLineY = getLineY(x);
    waterLineYs.push(waterLineY);
    drySandYs.push(SHORE_Y + 7 + Math.round(Math.sin(x * 0.1)) + (waterLineY - ownWaterLineY));
    foamYs.push(waterLineY - 1);
  }

  // The columns do not overlap, so each column still gets the wet sand, then the dry sand, then the foam.
  ctx.fillStyle = colors.wetSand;
  fillColumns(fromX, waterLineYs, (topY) => HEIGHT - topY);
  ctx.fillStyle = colors.sand;
  fillColumns(fromX, drySandYs, (topY) => HEIGHT - topY);
  ctx.fillStyle = colors.foam;
  fillColumns(fromX, foamYs, () => 3 * FINE_PIXEL);
}

// Fills columns one fine pixel wide from fromX: column i from topYs[i] down by getHeight(topYs[i]).
// Columns next to each other with the same top are one fillRect. That gives the same pixels with far
// fewer calls, because the shore is drawn in every frame.
function fillColumns(fromX, topYs, getHeight) {
  let runStart = 0;
  for (let i = 1; i <= topYs.length; i++) {
    if (i === topYs.length || topYs[i] !== topYs[runStart]) {
      const topY = topYs[runStart];
      ctx.fillRect(fromX + runStart * FINE_PIXEL, topY, (i - runStart) * FINE_PIXEL, getHeight(topY));
      runStart = i;
    }
  }
}

// The dark dots in the sand. A join gives its own points (see drawSummerBase).
function drawSandDots(colors, dots = sandDots) {
  ctx.fillStyle = colors.sandDot;
  dots.forEach((dot) => {
    ctx.fillRect(dot.x, dot.y, 1, 1);
  });
}

// The sea and the beach, without the details, for the strip between two seasons (see joins.js).
// getGroundTopY gives the water line.
export function drawSummerBase(colors, time, fromX, toX, getGroundTopY) {
  drawBands(colors.sea, HORIZON_Y, HEIGHT, fromX, toX);
  drawShore(colors, time, fromX, toX, getGroundTopY);
  // The sand dots go on into the join, and fade out with this side of it.
  drawSandDots(colors, getPointsInStrip(sandDots, fromX, toX, getGroundTopY));
  drawWalkPath(colors, true, fromX, toX);
}

// The trunk bends to the right as it goes up. It is wide at the bottom and thin at the top.
// It has a light left edge and a shaded right side, with short bark lines across it.
// Returns the middle of the trunk top, where the fronds start.
function drawPalmTrunk(colors, baseX, baseY, trunkHeight, trunkBend, size = 1) {
  let topX = baseX;
  for (let i = 0; i < trunkHeight; i += FINE_PIXEL) {
    const share = i / trunkHeight;
    const middleX = baseX + Math.sin(share * (Math.PI / 2)) * trunkBend;
    const width = toFinePixel((6 + 4 * Math.pow(1 - share, 2)) * size);
    const leftX = toFinePixel(middleX - width / 2);
    const shadeWidth = toFinePixel(width * 0.35);
    const y = baseY - i;

    ctx.fillStyle = colors.palmTrunk;
    ctx.fillRect(leftX, y, width, FINE_PIXEL);
    ctx.fillStyle = colors.palmTrunkLight;
    ctx.fillRect(leftX, y, 1, FINE_PIXEL);
    ctx.fillStyle = colors.palmRing;
    ctx.fillRect(leftX + width - shadeWidth, y, shadeWidth, FINE_PIXEL);

    // Short bark lines at uneven places, so the trunk does not look like a ladder.
    if (pseudoRandom(i, 1) > 0.8) {
      const barkStartX = leftX + 1 + toFinePixel(pseudoRandom(i, 2) * width * 0.4);
      ctx.fillRect(barkStartX, y, toFinePixel(width * 0.4), FINE_PIXEL);
    }
    topX = middleX;
  }
  return topX;
}

// The points along a frond's rib, one per fine pixel.
// The frond bends down more toward the tip, like a branch under its own weight.
// The wind moves the tip the most.
function getFrondRib(frond, topX, topY, sway) {
  const angle = toRadians(frond.angle);
  const rib = [];
  for (let distance = 0; distance <= frond.length; distance += FINE_PIXEL) {
    const share = distance / frond.length;
    const hang = (frond.droop + sway * 2) * share * share;
    rib.push({
      share: share,
      x: topX + Math.cos(angle) * distance,
      y: topY + Math.sin(angle) * distance + hang,
    });
  }
  return rib;
}

// Returns the directions the two leaflets at a point of the rib grow in, as steps of length 1.
// The side that faces down comes first. Each leaflet grows out to its side of the rib
// and leans toward the tip of the frond.
function getLeafletDirections(rib, index) {
  const nextPoint = rib[Math.min(index + 1, rib.length - 1)];
  const previousPoint = rib[Math.max(index - 1, 0)];
  const alongX = nextPoint.x - previousPoint.x;
  const alongY = nextPoint.y - previousPoint.y;
  const alongLength = Math.hypot(alongX, alongY);
  const tipwardX = alongX / alongLength;
  const tipwardY = alongY / alongLength;

  // The two sides of the rib point at a right angle to it.
  let sides = [
    { x: -tipwardY, y: tipwardX },
    { x: tipwardY, y: -tipwardX },
  ];
  if (sides[1].y > sides[0].y) {
    sides = [sides[1], sides[0]];
  }

  return sides.map((side) => {
    const directionX = side.x + tipwardX * 0.6;
    const directionY = side.y + tipwardY * 0.6;
    const directionLength = Math.hypot(directionX, directionY);
    return { x: directionX / directionLength, y: directionY / directionLength };
  });
}

// One marker stroke: it keeps its width for the first half, then gets thin toward the tip.
// It bends down a little at the end, the way a leaflet hangs.
function drawLeafletStroke(fromX, fromY, direction, length, startWidth) {
  for (let distance = 0; distance < length; distance += FINE_PIXEL) {
    const widthShare = Math.min(1, (1 - distance / length) * 2);
    const width = Math.max(FINE_PIXEL, toFinePixel(startWidth * widthShare));
    const hang = (distance * distance * 0.25) / length;
    const x = fromX + direction.x * distance - width / 2;
    const y = fromY + direction.y * distance + hang - width / 2;
    ctx.fillRect(toFinePixel(x), toFinePixel(y), width, width);
  }
}

// A frond is a rib with leaflets on both sides, like a feather.
// The leaflets are longest a bit before the middle of the frond, and short at both ends.
function drawFrond(frond, frondIndex, topX, topY, sway, colors) {
  const rib = getFrondRib(frond, topX, topY, sway);
  let layers = FRONT_FROND_LAYERS;
  if (frond.isBack) {
    layers = BACK_FROND_LAYERS;
  }

  layers.forEach((layer, layerIndex) => {
    ctx.fillStyle = colors[layer.colorName];
    const pointsPerStroke = Math.round(layer.spacing / FINE_PIXEL);
    for (let index = 0; index < rib.length; index += pointsPerStroke) {
      // pseudoRandom picks the same leaflets in every frame. The numbers give each frond and layer its own pick.
      if (pseudoRandom(frondIndex * 100 + index, layerIndex) >= layer.strokeShare) {
        continue;
      }
      const point = rib[index];
      const fullLength = frond.length * 0.24 * Math.sin(Math.PI * Math.pow(point.share, 0.75));
      // Each leaflet is a bit longer or shorter than the next one, so the edge looks hand-painted.
      const randomShare = 0.85 + pseudoRandom(frondIndex, index) * 0.3;
      const leafletLength = fullLength * randomShare * layer.lengthShare;
      const [lowerSide, upperSide] = getLeafletDirections(rib, index);

      drawLeafletStroke(point.x, point.y, upperSide, leafletLength * UPPER_SIDE_SHARE, layer.width);
      drawLeafletStroke(point.x, point.y, lowerSide, leafletLength, layer.width);
    }
  });

  // The rib: a light line from the trunk top to the tip of the frond.
  ctx.fillStyle = colors.palmLeafLight;
  if (frond.isBack) {
    ctx.fillStyle = colors.palmLeaf;
  }
  for (let i = 1; i < rib.length; i++) {
    drawLine(rib[i - 1].x, rib[i - 1].y, rib[i].x, rib[i].y, FINE_PIXEL);
  }
}

// The palms: where the trunk stands, how tall it is, how far its top leans to the right
// (minus is to the left), and its size compared to the big palm (the crown and the trunk's width).
const BIG_PALM = { baseX: 32, baseY: 172, trunkHeight: 78, trunkBend: 16, size: 1 };
// The small palm stands at the left edge, in front, where Alp moved it in the edit mode (2026-11-21).
const SMALL_PALM = { baseX: 13, baseY: 172, trunkHeight: 45, trunkBend: -8, size: 0.54 };

// name keeps the cached crowns of each palm apart.
function drawPalmTree(colors, time, palm, name) {
  const topY = palm.baseY - palm.trunkHeight;
  const topX = drawPalmTrunk(colors, palm.baseX, palm.baseY, palm.trunkHeight, palm.trunkBend, palm.size);

  // The crown sways in a loop. It takes long to draw, so each of PALM_CROWN_MOMENTS moments in the
  // loop is drawn once and cached, and a frame only copies the picture of the moment closest to now.
  const moment = Math.floor(((time % PALM_SWAY_LOOP_SECONDS) / PALM_SWAY_LOOP_SECONDS) * PALM_CROWN_MOMENTS);
  const momentTime = (moment / PALM_CROWN_MOMENTS) * PALM_SWAY_LOOP_SECONDS;
  // Whole fine pixels, so the crown stays sharp. It takes in the fronds that reach out from the top of
  // the trunk, and lower down, where the fronds hang.
  const size = palm.size;
  const area = {
    x: toFinePixel(topX) - Math.ceil(60 * size),
    y: topY - Math.ceil(44 * size),
    width: Math.ceil(120 * size),
    height: Math.ceil(100 * size),
  };
  // A stronger wind makes the fronds flap wider (see wind.js). It is rounded to quarter steps, so only
  // a few sets of moments are cached.
  const windStrength = Math.round(getWindStrength() * 4) / 4;
  const drawCrown = () => drawPalmCrown(colors, momentTime, topX, topY, size, windStrength);
  const cacheName = name + "-crown-" + moment + "-wind-" + windStrength;
  const crownCanvas = getCachedCanvas(cacheName, colors, drawCrown, area);
  ctx.drawImage(crownCanvas, area.x, area.y, area.width, area.height);
}

// Each frond sways with Math.sin(time * 1.5 + ...), so the crown's sway repeats after this many seconds.
const PALM_SWAY_LOOP_SECONDS = (2 * Math.PI) / 1.5;
// How many moments of the loop are cached. 96 moments in 4.2 seconds are about 23 a second, close
// to the 30 frames per second of the scene.
const PALM_CROWN_MOMENTS = 96;

// The coconut pictures, one character per fine pixel: o is the outline, L the light side of the
// shell, l a lighter spot on it, b the shell, d its dark side, w the white flesh, g its grey middle and
// G the light part of the middle. A smaller one on the tree, and a whole one and a cracked half on the
// sand. The dark strokes on the whole one are the hairy husk. The cracked half shows the thick brown
// shell at its lower right.
const COCONUT_ON_TREE = [
  "..oooo..",
  ".oLLbbo.",
  "oLLbbbbo",
  "oLbbbbdo",
  "obbbbbdo",
  "obbbbddo",
  ".obdddo.",
  "..oooo..",
];

// Like on a cartoon palm, the coconuts sit in a tight bunch right where the fronds meet, in front of
// the frond bases. From the top of the trunk, in grid steps. It is the top left corner of each picture.
// The back ones come first, so the front ones overlap them.
const COCONUTS_ON_TREE = [
  { dx: -4.5, dy: -0.5 },
  { dx: 0.5, dy: -0.5 },
  { dx: -2, dy: 2 },
  { dx: 2, dy: 2.5 },
];

const COCONUT_ON_SAND = [
  "....oooooooo....",
  "..ooLLLLbbbboo..",
  ".oLLLlLLbbbbbbo.",
  ".oLLlLLbbbbdbbo.",
  "oLLLLbbbbbbbdbbo",
  "oLlLbbbbdbbbbbdo",
  "oLLbbbbbbbbbbddo",
  "obbbbdbbbbbbbddo",
  "obbbbbbbbbbbdddo",
  ".obbbbbbbbbdddo.",
  ".obbbbbbbdddddo.",
  "..oobbdddddddo..",
  "....oooooooo....",
];
const CRACKED_COCONUT = [
  "....oooooo....",
  "..oowwwwwwoo..",
  ".owwwwwwwwwwo.",
  ".owwwgggggwwbo",
  "owwwgGGGggwwbo",
  "owwgGGGgggwwbo",
  "owwggGgggwwwbo",
  "obwwgggggwwbbo",
  ".obwwwwwwwwbbo",
  ".obbwwwwwwbbdo",
  "..obbbbbbbbdo.",
  "....oooooooo..",
];

function getCoconutPalette(colors) {
  return {
    o: colors.coconutOutline,
    L: colors.coconutLight,
    b: colors.coconut,
    d: colors.coconutDark,
    w: colors.coconutFlesh,
    g: colors.coconutCore,
    G: colors.coconutCoreLight,
  };
}

// 2 beach towels and a beach umbrella on the dry sand, right of the middle and behind the boardwalk.
// Real sizes (see sizes.js): a towel is 1.8 x 0.9 m, the umbrella 2.1 m tall and 1.8 m wide.
// The towels point out to the sea, one on each side of the umbrella. x is the left side of the left
// towel, and groundY the near end of both.
const TOWEL = { x: 228, groundY: 168 };
// The stripes of each towel, as names of colors, in order from the far end to the near end.
const LEFT_TOWEL_STRIPES = ["towelBlue", "towelWhite", "towelYellow", "towelWhite"];
const RIGHT_TOWEL_STRIPES = ["towelTeal", "towelWhite", "towelCoral", "towelWhite"];
// The room between the 2 towels, where the umbrella pole stands, in grid steps.
const TOWEL_GAP = 4;
// We look down from a hill, so a length that goes away from us looks shorter. The real share is about
// 0.45. The towels use a bit more, so they look longer than wide, like a towel, not like a box.
const TOWEL_DEPTH_SHARE = 0.65;

function makeBeachTowelModel() {
  const width = metersToSteps(0.9, TOWEL.groundY);
  const length = metersToSteps(1.8 * TOWEL_DEPTH_SHARE, TOWEL.groundY);
  const umbrellaHeight = metersToSteps(2.1, TOWEL.groundY);
  const umbrellaHalfWidth = metersToSteps(0.9, TOWEL.groundY);
  const rightTowelX = TOWEL.x + width + TOWEL_GAP;
  // The umbrella stands in the middle between the 2 towels, by their far half.
  const poleX = toFinePixel(TOWEL.x + width + TOWEL_GAP / 2);
  const poleGroundY = toFinePixel(TOWEL.groundY - length * 0.6);
  const left = Math.min(TOWEL.x, poleX - umbrellaHalfWidth) - 1;
  const right = Math.max(rightTowelX + width, poleX + umbrellaHalfWidth) + 1;
  const top = poleGroundY - umbrellaHeight - 1;
  const box = { left, top, width: right - left, height: TOWEL.groundY + 1 - top };
  // The sand moves with the tide, so the towels are drawn in every frame, like the coconuts.
  const drawTowelsAndUmbrella = (colors, time, sky) => {
    const isOpen = isBeachUmbrellaOpen(sky);
    if (isOpen) {
      // The shade of the umbrella on the sand, under it.
      ctx.fillStyle = colors.sandDot;
      ctx.fillRect(poleX - umbrellaHalfWidth + 1, poleGroundY - FINE_PIXEL, 2 * umbrellaHalfWidth - 1, 2 * FINE_PIXEL);
    }
    drawBeachUmbrella(colors, poleX, poleGroundY, umbrellaHeight, umbrellaHalfWidth, isOpen);
    drawBeachTowel(colors, LEFT_TOWEL_STRIPES, TOWEL.x, TOWEL.groundY, width, length);
    drawBeachTowel(colors, RIGHT_TOWEL_STRIPES, rightTowelX, TOWEL.groundY, width, length);
  };
  return makeModel("beach towels and umbrella", box, drawNothing, "front", drawTowelsAndUmbrella);
}

// The umbrella is open by day in good weather, and folded at night, in rain or snow and in a storm.
function isBeachUmbrellaOpen(sky) {
  const look = getWeatherLook();
  if (isNight(sky) || look.rain > 0 || look.snow > 0 || isTooStormyToBeOut()) {
    return false;
  }
  return true;
}

// A towel that lies flat and points out to the sea, seen from the hill: stripes across it, from its
// far end to its near end, a white fringe at both ends, and a thin shade on the sand on its right
// side, away from the sun. The far end is a bit narrower, because it is further away. stripes are
// the names of its colors, in order. x is its left side at the near end.
const TOWEL_STRIPE_HEIGHT = 2 * FINE_PIXEL;
const TOWEL_FAR_WIDTH_SHARE = 0.8;

function drawBeachTowel(colors, stripes, x, groundY, width, length) {
  const topY = groundY - length;
  const middleX = x + width / 2;
  let rowLeftX = x;
  let rowRightX = x + width;
  for (let dy = 0; dy < length; dy += FINE_PIXEL) {
    // From the far end (0) to the near end (1).
    const nearShare = dy / (length - FINE_PIXEL);
    const rowHalfWidth = toFinePixel((width / 2) * (TOWEL_FAR_WIDTH_SHARE + (1 - TOWEL_FAR_WIDTH_SHARE) * nearShare));
    rowLeftX = toFinePixel(middleX) - rowHalfWidth;
    rowRightX = toFinePixel(middleX) + rowHalfWidth;
    const stripe = Math.floor(dy / TOWEL_STRIPE_HEIGHT) % stripes.length;
    ctx.fillStyle = colors[stripes[stripe]];
    ctx.fillRect(rowLeftX, topY + dy, rowRightX - rowLeftX, FINE_PIXEL);
    ctx.fillStyle = colors.sandDot;
    ctx.fillRect(rowRightX, topY + dy, FINE_PIXEL, FINE_PIXEL);
  }

  // The fringe: a white thread on every other column, 1 fine pixel past each end.
  ctx.fillStyle = colors.towelWhite;
  const farHalfWidth = toFinePixel((width / 2) * TOWEL_FAR_WIDTH_SHARE);
  for (let fringeX = toFinePixel(middleX) - farHalfWidth; fringeX < toFinePixel(middleX) + farHalfWidth; fringeX += 2 * FINE_PIXEL) {
    ctx.fillRect(fringeX, topY - FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
  }
  for (let fringeX = rowLeftX; fringeX < rowRightX; fringeX += 2 * FINE_PIXEL) {
    ctx.fillRect(fringeX, groundY, FINE_PIXEL, FINE_PIXEL);
  }
}

// A beach umbrella on a pole. Open, it is a flat dome with red and white stripes and a darker rim.
// Folded, its cloth hangs close to the top of the pole.
function drawBeachUmbrella(colors, poleX, groundY, height, halfWidth, isOpen) {
  const topY = groundY - height;
  ctx.fillStyle = colors.beachUmbrellaPole;
  ctx.fillRect(poleX, topY, FINE_PIXEL, height);

  if (!isOpen) {
    const foldedLength = toFinePixel(height * 0.45);
    ctx.fillStyle = colors.beachUmbrella;
    ctx.fillRect(poleX - FINE_PIXEL, topY + FINE_PIXEL, 3 * FINE_PIXEL, foldedLength);
    ctx.fillStyle = colors.beachUmbrellaRim;
    ctx.fillRect(poleX - FINE_PIXEL, topY + FINE_PIXEL + toFinePixel(foldedLength / 2), 3 * FINE_PIXEL, FINE_PIXEL);
    return;
  }

  // The dome: each row is wider than the one above it. The stripes are 3 fine pixels wide.
  const domeHeight = toFinePixel(height * 0.18);
  for (let dy = 0; dy < domeHeight; dy += FINE_PIXEL) {
    const share = 1 - dy / domeHeight;
    const rowHalfWidth = toFinePixel(halfWidth * Math.sqrt(1 - share * share * 0.85));
    for (let dx = -rowHalfWidth; dx < rowHalfWidth; dx += FINE_PIXEL) {
      ctx.fillStyle = colors.beachUmbrella;
      if (Math.floor(dx / (3 * FINE_PIXEL)) % 2 === 0) {
        ctx.fillStyle = colors.beachUmbrellaLight;
      }
      ctx.fillRect(poleX + dx, topY + dy, FINE_PIXEL, FINE_PIXEL);
    }
  }
  ctx.fillStyle = colors.beachUmbrellaRim;
  ctx.fillRect(poleX - halfWidth, topY + domeHeight, 2 * halfWidth, FINE_PIXEL);
}

// A coconut on the sand, with a soft shadow under it. x and y are its top left corner.
function makeSandCoconutModel(name, picture, x, y) {
  const width = picture[0].length * FINE_PIXEL;
  const height = picture.length * FINE_PIXEL;
  const box = { left: x - 1, top: y - 1, width: width + 2, height: height + 2 };
  const drawCoconut = (colors) => {
    // The shadow falls to the right, away from the sun on the left.
    ctx.fillStyle = colors.sandDot;
    ctx.fillRect(x + 1, y + height - 1, width, 1.5);
    drawColorPicture(picture, getCoconutPalette(colors), x, y, FINE_PIXEL);
  };
  return makeModel(name, box, drawNothing, "front", drawCoconut);
}

// The fronds at the top of the trunk, and the coconuts. size makes a smaller crown (see BIG_PALM).
// Each frond sways at its own moment, so the crown moves like a real one in the wind. windStrength
// is 1 in calm or light wind, and more in a strong wind, so the fronds flap wider.
// The small palm is young, so it has no coconuts.
function drawPalmCrown(colors, time, topX, topY, size, windStrength) {
  PALM_FRONDS.forEach((frond, frondIndex) => {
    const sway = Math.sin(time * 1.5 + frondIndex * 0.8) * windStrength;
    const sizedFrond = { ...frond, length: frond.length * size, droop: frond.droop * size };
    drawFrond(sizedFrond, frondIndex, topX, topY, sway * size, colors);
  });

  if (size === 1) {
    const palette = getCoconutPalette(colors);
    COCONUTS_ON_TREE.forEach((coconut) => {
      const x = toFinePixel(topX + coconut.dx);
      const y = toFinePixel(topY + coconut.dy);
      drawColorPicture(COCONUT_ON_TREE, palette, x, y, FINE_PIXEL);
    });
  }
}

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
    // It ends where the island's tree tops end, so it does not cover the far shore in the join after summer.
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
function makeIslandModel() {
  const box = { left: ISLAND_LEFT, top: HORIZON_Y - 14, width: ISLAND_RIGHT - ISLAND_LEFT, height: 18 };
  return makeModel("island", box, drawIsland, "far");
}

// The lighthouse with its keeper's cottage and its dock. The lamp, the light and the cottage window
// move or glow, so they are drawn in every frame.
function makeLighthouseModel() {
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
  drawColorPicture(KEEPER_COTTAGE, { y: WINDOW_LIGHT_COLOR }, KEEPER_COTTAGE_X, KEEPER_COTTAGE_Y, FINE_PIXEL);
  ctx.globalAlpha = 1;
}

// A small wooden dock from the lighthouse rock out to the left, where the sailboat moors (see boat.js).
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

// The palm. It sways, so it is drawn in every frame. The box takes in the trunk and the crown. The
// longest frond is 46 steps long (see PALM_FRONDS), so the box reaches 48 steps to each side of the top
// of the trunk, with room for its leaflets.
// palm is like BIG_PALM. The bay uses it too (see bay.js), so its colors need the palm colors.
export function makePalmModel(name, palm) {
  const topX = palm.baseX + palm.trunkBend;
  const topY = palm.baseY - palm.trunkHeight;
  const crownReach = Math.ceil(48 * palm.size);
  const top = topY - Math.ceil(29 * palm.size);
  const box = { left: topX - crownReach, top, width: 2 * crownReach, height: palm.baseY - top };
  const drawPalm = (colors, time) => drawPalmTree(colors, time, palm, name);
  return makeModel(name, box, drawNothing, "front", drawPalm);
}

// Marks a model to show only on a beach with these trees (see beachTrees).
function onlyWithBeachTrees(kind, model) {
  model.fitsPlace = () => hasBeachTrees(kind);
  return model;
}

// The parts of the summer scene, in the order they are drawn (see models.js). The trees on the beach
// follow the place (see beachTrees): only the ones of the shown place are drawn.
export const SUMMER_MODELS = [
  makeIslandModel(),
  makeLighthouseModel(),
  onlyWithBeachTrees("palms", makePalmModel("palm", BIG_PALM)),
  onlyWithBeachTrees("palms", makePalmModel("small palm", SMALL_PALM)),
  // At the foot of the big palm, where they fell.
  onlyWithBeachTrees("palms", makeSandCoconutModel("coconut", COCONUT_ON_SAND, 17, 167)),
  onlyWithBeachTrees("palms", makeSandCoconutModel("cracked coconut", CRACKED_COCONUT, 26.5, 169)),
  // Where the palms stand in a warm place. A seeded random plans their leaves.
  onlyWithBeachTrees("leafyTrees", makeStrokeTreeModel("leafy tree", 30, 172, 79, (colors) => colors.leafyTree)),
  onlyWithBeachTrees("leafyTrees", makeStrokeTreeModel("small leafy tree", 8, 174, 45, (colors) => colors.leafyTree)),
  // The stone pine of a coast with a hot, dry summer, like Istanbul: a flat crown high on a bare trunk.
  onlyWithBeachTrees("stonePines", makeStrokeTreeModel("stone pine", 34, 172, 79, (colors) => colors.stonePineNeedles, null, UMBRELLA_CROWN)),
  // The birch of a cold place. Its white trunk shows against the sand.
  onlyWithBeachTrees("birch", makeStrokeTreeModel("birch", 58, 172, 70, (colors) => colors.birchLeaves)),
  makeBeachTowelModel(),
];

// The lighthouse lamp flashes for a moment every few seconds, as its light turns around.
function drawLighthouseLamp(colors, time) {
  ctx.fillStyle = colors.lighthouseShade;
  if (time % 4 < 0.8) {
    ctx.fillStyle = LIGHTHOUSE_LAMP_COLOR;
  }
  ctx.fillRect(LIGHTHOUSE.x, LIGHTHOUSE.baseY - LIGHTHOUSE.height - 2.5, 2, 1.5);
}

export function drawSummer(colors, time, sky) {
  drawSea(colors, time, sky);
  // The island does not move, so it is drawn once and copied after that.
  const islandColors = {
    island: colors.island,
    islandFar: colors.islandFar,
    islandSand: colors.islandSand,
    islandReflection: colors.islandReflection,
    rock: colors.rock,
    rockShade: colors.rockShade,
    lighthouse: colors.lighthouse,
    lighthouseShade: colors.lighthouseShade,
    lighthouseTop: colors.lighthouseTop,
    dock: colors.dock,
    dockShade: colors.dockShade,
    // For a far part from another season (see getSeasonColorsLike in season.js).
    skyTint: colors.skyTint,
    skyTintAmount: colors.skyTintAmount,
    nightShare: colors.nightShare,
    isStrongWind: colors.isStrongWind,
  };
  // The cache is named after the season, so the edit mode can draw it again (see edit.js).
  drawCached("summer", islandColors, () => drawModels(SUMMER_MODELS, islandColors, "far"));
  drawModelsEachFrame(SUMMER_MODELS, colors, time, sky, "far");
  drawBoatOnPiece(worldOffsetX, time, sky);
  drawGulls(time, sky);
  drawShore(colors, time);
  drawSandDots(colors);
  // The boardwalk does not move, so it is drawn once and copied after that.
  const pathColors = { walkPath: colors.walkPath, walkPathEdge: colors.walkPathEdge, walkPathMark: colors.walkPathMark };
  drawCached("summer-path", pathColors, () => drawWalkPath(pathColors, true));
  // The cloud shadows lie on the ground, so the trees and houses in front cover them.
  drawCloudShadows(sky, time, WIDTH);
  // starBrightness is 0 by day and 1 at night. The trees in front cover some of the fireflies.
  drawFireflies(time, sky.colors.starBrightness, SUMMER_FIREFLY_COUNT);
  // The leafy trees and the birch stand still in a calm wind, so they are drawn once and copied after that.
  drawCached("summer-trees", colors, () => drawModels(SUMMER_MODELS, colors, "front"));
  drawModelsEachFrame(SUMMER_MODELS, colors, time, sky, "front");
  drawPickedModel(SUMMER_MODELS, colors, time, sky);
}
