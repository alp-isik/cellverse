// Palms: a bent trunk with bark lines, a crown of fronds painted in marker strokes that sways in the
// wind, and coconuts on the tree and on the sand. The summer beach and the bay use them. The date palm
// of the desert has a straight trunk with the stubs of old fronds, a round crown of stiff fronds, and
// bunches of dates under it.

import { FINE_PIXEL, ctx, getCachedCanvas, toFinePixel } from "../drawing/canvas.js";
import { pseudoRandom, toRadians } from "../../core/math.js";
import { drawColorPicture, drawLine } from "../drawing/shapes.js";
import { drawNothing, makeModel } from "../drawing/models.js";
import { getWindStrength } from "../weather/wind.js";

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

// The fronds of a date palm: stiffer and shorter, so the crown is round. The upper ones stand up, and
// the old lower ones hang down around the trunk.
const DATE_PALM_FRONDS = [
  { angle: -150, length: 30, droop: 14, isBack: true },
  { angle: -30, length: 30, droop: 14, isBack: true },
  { angle: -100, length: 26, droop: 5, isBack: true },
  { angle: 150, length: 26, droop: 16, isBack: true },
  { angle: 30, length: 26, droop: 16, isBack: true },
  { angle: -170, length: 34, droop: 18, isBack: false },
  { angle: -10, length: 34, droop: 18, isBack: false },
  { angle: -125, length: 32, droop: 10, isBack: false },
  { angle: -55, length: 32, droop: 10, isBack: false },
  { angle: -85, length: 28, droop: 4, isBack: false },
  { angle: 165, length: 26, droop: 20, isBack: false },
  { angle: 15, length: 26, droop: 20, isBack: false },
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

// The trunk of a date palm: straight and about as wide at the top as at the foot, with the stubs of old
// fronds in rows that slant up to the left and the right, so it looks woven. The light comes from the
// left. Returns the middle of the trunk top, where the fronds start.
function drawDatePalmTrunk(colors, baseX, baseY, trunkHeight, trunkBend, size) {
  let topX = baseX;
  const width = toFinePixel(5 * size + 1.5);
  const shadeWidth = toFinePixel(width * 0.35);
  for (let i = 0; i < trunkHeight; i += FINE_PIXEL) {
    const share = i / trunkHeight;
    const middleX = baseX + share * trunkBend;
    const leftX = toFinePixel(middleX - width / 2);
    const y = baseY - i;
    ctx.fillStyle = colors.palmTrunk;
    ctx.fillRect(leftX, y, width, FINE_PIXEL);
    ctx.fillStyle = colors.palmTrunkLight;
    ctx.fillRect(leftX, y, FINE_PIXEL, FINE_PIXEL);
    ctx.fillStyle = colors.palmRing;
    ctx.fillRect(leftX + width - shadeWidth, y, shadeWidth, FINE_PIXEL);
    // The frond stubs: a dark mark that moves across the trunk and back, every 2 steps up.
    const row = Math.floor(i / 2);
    const across = ((i % 2) / 2) * width;
    const markX = row % 2 === 0 ? leftX + across : leftX + width - FINE_PIXEL - across;
    ctx.fillRect(toFinePixel(markX), y, FINE_PIXEL, FINE_PIXEL);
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
      // pseudoRandom picks the same leaflets in every frame. The numbers give each frond and layer
      // its own pick.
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

// name keeps the cached crowns of each palm apart.
function drawPalmTree(colors, time, palm, name) {
  const topY = palm.baseY - palm.trunkHeight;
  let drawTrunk = drawPalmTrunk;
  if (palm.isDatePalm === true) {
    drawTrunk = drawDatePalmTrunk;
  }
  const topX = drawTrunk(
    colors,
    palm.baseX,
    palm.baseY,
    palm.trunkHeight,
    palm.trunkBend,
    palm.size,
  );

  // The crown sways in a loop. It takes long to draw, so each of PALM_CROWN_MOMENTS moments in the
  // loop is drawn once and cached, and a frame only copies the picture of the moment closest to now.
  const moment = Math.floor(
    ((time % PALM_SWAY_LOOP_SECONDS) / PALM_SWAY_LOOP_SECONDS) * PALM_CROWN_MOMENTS,
  );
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
  const drawCrown = (crownColors) =>
    drawPalmCrown(crownColors, momentTime, topX, topY, palm, windStrength);
  const cacheName = name + "-crown-" + moment + "-wind-" + windStrength;
  const crownCanvas = getCachedCanvas(cacheName, colors, drawCrown, area);
  ctx.drawImage(crownCanvas, area.x, area.y, area.width, area.height);
}

// A bunch of dates, one character per fine pixel: s is the stalk, d a date, l the light side of a date.
// prettier-ignore
const DATE_BUNCH = [
  ".ss.",
  "sdls",
  "dldd",
  "lddd",
  "dld.",
  ".d..",
];

// Where the bunches of dates hang, from the top of the trunk at size 1, under the fronds.
const DATE_BUNCHES = [
  { dx: -5, dy: 1.5 },
  { dx: 2.5, dy: 2 },
  { dx: -1.5, dy: 3 },
];

// The bunches of dates under the crown of a date palm. They ripen orange and brown in late summer.
function drawDates(colors, topX, topY, size) {
  const palette = { s: colors.palmTrunkLight, d: colors.dates, l: colors.datesLight };
  DATE_BUNCHES.forEach((bunch) => {
    const x = toFinePixel(topX + bunch.dx * size);
    const y = toFinePixel(topY + bunch.dy * size);
    drawColorPicture(DATE_BUNCH, palette, x, y, FINE_PIXEL);
  });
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

export const COCONUT_ON_SAND = [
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

export const CRACKED_COCONUT = [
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

// A coconut on the sand, with a soft shadow under it. x and y are its top left corner.
export function makeSandCoconutModel(name, picture, x, y) {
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

// The fronds at the top of the trunk, and the coconuts or the dates. palm.size makes a smaller crown
// (see BIG_PALM in summer.js). Each frond sways at its own moment, so the crown moves like a real one in
// the wind. windStrength is 1 in calm or light wind, and more in a strong wind, so the fronds flap
// wider. The small palm is young, so it has no coconuts. A date palm is stiffer, so it sways less.
function drawPalmCrown(colors, time, topX, topY, palm, windStrength) {
  const size = palm.size;
  let fronds = PALM_FRONDS;
  let swayShare = 1;
  if (palm.isDatePalm === true) {
    fronds = DATE_PALM_FRONDS;
    swayShare = 0.5;
  }
  fronds.forEach((frond, frondIndex) => {
    const sway = Math.sin(time * 1.5 + frondIndex * 0.8) * windStrength * swayShare;
    const sizedFrond = { ...frond, length: frond.length * size, droop: frond.droop * size };
    drawFrond(sizedFrond, frondIndex, topX, topY, sway * size, colors);
  });

  if (palm.isDatePalm === true) {
    drawDates(colors, topX, topY, size);
    return;
  }
  if (size === 1) {
    const palette = getCoconutPalette(colors);
    COCONUTS_ON_TREE.forEach((coconut) => {
      const x = toFinePixel(topX + coconut.dx);
      const y = toFinePixel(topY + coconut.dy);
      drawColorPicture(COCONUT_ON_TREE, palette, x, y, FINE_PIXEL);
    });
  }
}

// The palm. It sways, so it is drawn in every frame. The box takes in the trunk and the crown. The
// longest frond is 46 steps long (see PALM_FRONDS), so the box reaches 48 steps to each side of the top
// of the trunk, with room for its leaflets.
// palm is like BIG_PALM in summer.js. The bay uses it too (see bay.js), so its colors need the palm colors.
// A date palm has isDatePalm: true, and its colors need dates and datesLight too (see desert.js).
export function makePalmModel(name, palm) {
  const topX = palm.baseX + palm.trunkBend;
  const topY = palm.baseY - palm.trunkHeight;
  const crownReach = Math.ceil(48 * palm.size);
  const top = topY - Math.ceil(29 * palm.size);
  const box = { left: topX - crownReach, top, width: 2 * crownReach, height: palm.baseY - top };
  const drawPalm = (colors, time) => drawPalmTree(colors, time, palm, name);
  return makeModel(name, box, drawNothing, "front", drawPalm);
}
