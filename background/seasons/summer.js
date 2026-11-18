// Summer: a beach with a palm tree.

// Daytime colors. At other times of day, the sky tint mixes into them.
const SUMMER_COLORS = {
  sea: ["#3f8fd0", "#2f7cc0", "#2569ad", "#1d5898"],
  wave: "#7cc0ec",
  foam: "#ffffff",
  wetSand: "#c9a27a",
  sand: "#f2d39b",
  sandDot: "#d9b680",
  palmTrunkLight: "#c49a64",
  palmTrunk: "#a0784a",
  palmRing: "#6b4f31",
  palmLeafHighlight: "#d6ec7a",
  palmLeafLight: "#a6d84a",
  palmLeaf: "#5fae3a",
  palmLeafShade: "#2e7a2e",
  palmLeafBack: "#245e2a",
  coconut: "#5a3a22",
};

const SHORE_Y = 140;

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

const waveDashes = makeRandomPoints(30, HORIZON_Y + 4, SHORE_Y - 4);
const sandDots = makeRandomPoints(50, SHORE_Y + 10, HEIGHT);

function drawSea(colors, time, sky) {
  drawBands(colors.sea, HORIZON_Y, HEIGHT);

  ctx.fillStyle = colors.wave;
  waveDashes.forEach((dash, i) => {
    const drift = Math.round(Math.sin(time * 0.8 + i) * 3);
    ctx.fillRect(dash.x + drift, dash.y, dash.length, 1);
  });

  drawReflection(sky, HORIZON_Y, SHORE_Y, time);
}

// The water line moves in and out like the tide, with small ripples along it.
function getWaterLineY(x, time) {
  const ripple = Math.sin(x * 0.06 + time) * 2;
  const tide = Math.sin(time * 0.6) * 4;
  return toFinePixel(SHORE_Y + ripple + tide);
}

function drawShore(colors, time) {
  for (let x = 0; x < WIDTH; x += FINE_PIXEL) {
    const waterLineY = getWaterLineY(x, time);
    const drySandY = SHORE_Y + 7 + Math.round(Math.sin(x * 0.1));

    ctx.fillStyle = colors.wetSand;
    ctx.fillRect(x, waterLineY, FINE_PIXEL, HEIGHT - waterLineY);
    ctx.fillStyle = colors.sand;
    ctx.fillRect(x, drySandY, FINE_PIXEL, HEIGHT - drySandY);
    ctx.fillStyle = colors.foam;
    ctx.fillRect(x, waterLineY - 1, FINE_PIXEL, 3 * FINE_PIXEL);
  }

  ctx.fillStyle = colors.sandDot;
  sandDots.forEach((dot) => {
    ctx.fillRect(dot.x, dot.y, 1, 1);
  });
}

// The trunk bends to the right as it goes up. It is wide at the bottom and thin at the top.
// It has a light left edge and a shaded right side, with short bark lines across it.
// Returns the middle of the trunk top, where the fronds start.
function drawPalmTrunk(colors, baseX, baseY, trunkHeight, trunkBend) {
  let topX = baseX;
  for (let i = 0; i < trunkHeight; i += FINE_PIXEL) {
    const share = i / trunkHeight;
    const middleX = baseX + Math.sin(share * (Math.PI / 2)) * trunkBend;
    const width = 6 + toFinePixel(4 * Math.pow(1 - share, 2));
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

function drawPalmTree(colors, time) {
  const baseX = 32;
  const baseY = 178;
  const trunkHeight = 85;
  const topY = baseY - trunkHeight;
  const topX = drawPalmTrunk(colors, baseX, baseY, trunkHeight, 16);

  ctx.fillStyle = colors.coconut;
  drawCircle(topX - 2, topY + 3, 2);
  drawCircle(topX + 2, topY + 4, 2);

  // Each frond sways at its own moment, so the crown moves like a real one in the wind.
  PALM_FRONDS.forEach((frond, frondIndex) => {
    const sway = Math.sin(time * 1.5 + frondIndex * 0.8);
    drawFrond(frond, frondIndex, topX, topY, sway, colors);
  });
}

function drawSummer(colors, time, sky) {
  drawSea(colors, time, sky);
  drawShore(colors, time);
  drawPalmTree(colors, time);
}
