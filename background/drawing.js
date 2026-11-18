// Shared drawing tools for the animated background.
// The canvas is small. CSS scales it up, so each canvas pixel becomes a big, sharp block.

// The scene is planned on a 320 x 180 grid, and all positions in the code use this grid.
// The canvas has twice as many pixels each way, so 1 grid step is 2 canvas pixels.
// Big shapes use whole steps. Fine details, like leaves and grass, use FINE_PIXEL:
// half a step, which is 1 canvas pixel.
const WIDTH = 320;
const HEIGHT = 180;
const HORIZON_Y = 100;
const PIXELS_PER_STEP = 2;
const FINE_PIXEL = 1 / PIXELS_PER_STEP;

const canvas = document.getElementById("background");
canvas.width = WIDTH * PIXELS_PER_STEP;
canvas.height = HEIGHT * PIXELS_PER_STEP;
const screenCtx = canvas.getContext("2d");
// From here on, every drawing call uses grid steps. The canvas turns them into canvas pixels.
screenCtx.scale(PIXELS_PER_STEP, PIXELS_PER_STEP);

// The context that all drawing functions draw on. It is the screen,
// except while drawCached draws on one of its hidden canvases.
let ctx = screenCtx;

// The parts of a scene that do not move (mountains, forests, fields, trees) take long to draw.
// drawCached draws them once on a hidden canvas, and after that it only copies the picture.
// It draws them again when their colors change, for example when the evening tint gets stronger.
const drawingCache = new Map();

// name: a name for this part of the scene, different for each part.
// colors: all the colors the part uses. A change in them makes the cache draw the part again.
// drawPart: a function that draws the part.
function drawCached(name, colors, drawPart) {
  const colorsKey = JSON.stringify(colors);
  let cached = drawingCache.get(name);
  if (cached === undefined) {
    const hiddenCanvas = document.createElement("canvas");
    hiddenCanvas.width = canvas.width;
    hiddenCanvas.height = canvas.height;
    const hiddenCtx = hiddenCanvas.getContext("2d");
    hiddenCtx.scale(PIXELS_PER_STEP, PIXELS_PER_STEP);
    cached = { canvas: hiddenCanvas, ctx: hiddenCtx, colorsKey: null };
    drawingCache.set(name, cached);
  }

  if (cached.colorsKey !== colorsKey) {
    cached.ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx = cached.ctx;
    drawPart();
    ctx = screenCtx;
    cached.colorsKey = colorsKey;
  }
  ctx.drawImage(cached.canvas, 0, 0, WIDTH, HEIGHT);
}

// Rounds a value down to a whole fine pixel, so shapes stay sharp and never blur.
function toFinePixel(value) {
  return Math.floor(value * PIXELS_PER_STEP) / PIXELS_PER_STEP;
}

function makeRandomPoints(count, minY, maxY) {
  const points = [];
  for (let i = 0; i < count; i++) {
    points.push({
      x: Math.floor(Math.random() * WIDTH),
      y: Math.floor(minY + Math.random() * (maxY - minY)),
      length: 3 + Math.floor(Math.random() * 6),
    });
  }
  return points;
}

// Mixes two "#rrggbb" colors. amount 0 gives the first color, 1 gives the second.
function mixColors(color, otherColor, amount) {
  let mixed = "#";
  // Red, green and blue take 2 characters each, at positions 1, 3 and 5.
  for (let start = 1; start < 7; start += 2) {
    const value = parseInt(color.slice(start, start + 2), 16);
    const otherValue = parseInt(otherColor.slice(start, start + 2), 16);
    const mixedValue = Math.round(value + (otherValue - value) * amount);
    mixed += mixedValue.toString(16).padStart(2, "0");
  }
  return mixed;
}

// Returns a copy of a color set, with every color mixed toward the tint color.
// This makes the ground dark at night and warm at dusk.
function tintColors(colors, tintColor, amount) {
  const tinted = {};
  for (const name of Object.keys(colors)) {
    const value = colors[name];
    if (Array.isArray(value)) {
      tinted[name] = value.map((color) => mixColors(color, tintColor, amount));
    } else {
      tinted[name] = mixColors(value, tintColor, amount);
    }
  }
  return tinted;
}

// Mixes two color sets that have the same names. Numbers in the sets mix too.
// amount 0 gives the first set, 1 gives the second.
function mixColorSets(colors, otherColors, amount) {
  const mixed = {};
  for (const name of Object.keys(colors)) {
    const value = colors[name];
    const otherValue = otherColors[name];
    if (Array.isArray(value)) {
      mixed[name] = value.map((color, i) => mixColors(color, otherValue[i], amount));
    } else if (typeof value === "number") {
      mixed[name] = value + (otherValue - value) * amount;
    } else {
      mixed[name] = mixColors(value, otherValue, amount);
    }
  }
  return mixed;
}

// Returns a number from 0 to 1 that looks random, but is always the same for the same x and y.
// Use it for patterns that must not change between frames.
function pseudoRandom(x, y) {
  const value = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

// Draws a circle one fine row at a time, so the edges stay sharp.
// The extra 0.25 stops a lone pixel from poking out at the top, bottom and sides.
function drawCircle(centerX, centerY, radius) {
  const roundedRadius = radius + 0.25;
  for (let dy = -radius; dy <= radius; dy += FINE_PIXEL) {
    const halfWidth = toFinePixel(Math.sqrt(roundedRadius * roundedRadius - dy * dy));
    ctx.fillRect(centerX - halfWidth, centerY + dy, halfWidth * 2 + FINE_PIXEL, FINE_PIXEL);
  }
}

// Turns a picture made of "#" and "." rows into a list of [column, row] cells, one for each "#".
function pictureToCells(rows) {
  const cells = [];
  rows.forEach((row, rowIndex) => {
    for (let column = 0; column < row.length; column++) {
      if (row[column] === "#") {
        cells.push([column, rowIndex]);
      }
    }
  });
  return cells;
}

// Draws a picture made of "#" and "." rows, one grid step for each "#".
function drawPixelPicture(rows, x, y) {
  pictureToCells(rows).forEach(([column, row]) => {
    ctx.fillRect(x + column, y + row, 1, 1);
  });
}

// Draws color bands from top to bottom, with a fine checkered row between two bands.
function drawBands(bandColors, topY, bottomY) {
  const bandHeight = (bottomY - topY) / bandColors.length;

  for (let i = 0; i < bandColors.length; i++) {
    ctx.fillStyle = bandColors[i];
    ctx.fillRect(0, Math.floor(topY + i * bandHeight), WIDTH, Math.ceil(bandHeight));
  }

  for (let i = 1; i < bandColors.length; i++) {
    const y = Math.floor(topY + i * bandHeight) - 1;
    ctx.fillStyle = bandColors[i];
    for (let fineRow = 0; fineRow < PIXELS_PER_STEP; fineRow++) {
      const rowY = y + fineRow * FINE_PIXEL;
      for (let x = fineRow * FINE_PIXEL; x < WIDTH; x += 2 * FINE_PIXEL) {
        ctx.fillRect(x, rowY, FINE_PIXEL, FINE_PIXEL);
      }
    }
  }
}

// Two rows of mountains. The far row is taller and sits behind the near row.
// height is the middle height in grid steps. The two waves make the peaks. offset moves the peaks sideways.
// snowLine: mountain parts higher than this get snow.
const FAR_MOUNTAINS = { height: 20, bigWave: 8, smallWave: 3, offset: 2, snowLine: 25 };
const NEAR_MOUNTAINS = { height: 14, bigWave: 8, smallWave: 4, offset: 0, snowLine: 16 };

// Returns the exact height, not rounded, so the slope check below stays correct on gentle slopes.
function getMountainHeight(range, x) {
  const bigWave = Math.sin(x * 0.03 + range.offset) * range.bigWave;
  const smallWave = Math.sin(x * 0.11 + range.offset) * range.smallWave;
  return range.height + bigWave + smallWave;
}

// How wide one gully is, in grid steps.
const GULLY_WIDTH = 3;

// Returns how high the snow starts, in grid steps above the horizon.
// In some gullies the snow reaches further down in a V shape: wide at the top, pointed at the bottom,
// like snow in the gullies of a real mountain.
function getSnowLineHeight(range, x) {
  const gully = Math.floor(x / GULLY_WIDTH);
  const placeInGully = x / GULLY_WIDTH - gully;
  const distanceFromMiddle = Math.abs(placeInGully - 0.5) * 2;
  const streak = Math.pow(pseudoRandom(gully, range.offset), 3) * 9 * (1 - distanceFromMiddle);
  const wave = Math.sin(x * 0.5 + range.offset) * 1.5;
  return range.snowLine - streak + wave;
}

// Draws a row of mountains along the horizon. Draw the far row first, in a paler color,
// because far things look paler. snowColor paints snow on the high parts. Pass null for no snow.
// The light comes from the top left, so where the mountain goes up to the right, that side
// faces the light and gets a lighter color. Where it goes down, it is in shade.
function drawMountains(range, color, snowColor) {
  const lightColor = mixColors(color, "#ffffff", 0.2);
  const shadeColor = mixColors(color, "#1a1a40", 0.18);
  let snowShadeColor = null;
  if (snowColor !== null) {
    snowShadeColor = mixColors(snowColor, "#7d8fc0", 0.35);
  }

  for (let x = 0; x < WIDTH; x += FINE_PIXEL) {
    const exactHeight = getMountainHeight(range, x);
    const isFacingLight = getMountainHeight(range, x + FINE_PIXEL) > exactHeight;
    const height = toFinePixel(exactHeight);
    const topY = HORIZON_Y - height;

    if (isFacingLight) {
      ctx.fillStyle = lightColor;
    } else {
      ctx.fillStyle = shadeColor;
    }
    ctx.fillRect(x, topY, FINE_PIXEL, height);

    const snowDepth = toFinePixel(height - getSnowLineHeight(range, x));
    if (snowColor !== null && snowDepth > 0) {
      if (isFacingLight) {
        ctx.fillStyle = snowColor;
      } else {
        ctx.fillStyle = snowShadeColor;
      }
      ctx.fillRect(x, topY, FINE_PIXEL, snowDepth);
    }
  }

  drawMountainStrokes(range, color, snowShadeColor);
}

// Short strokes along the slopes, like marker strokes: lighter on the sunny side, darker in the shade.
// In the snow they are blue-grey, like rock showing through. snowStrokeColor is null for no snow.
function drawMountainStrokes(range, color, snowStrokeColor) {
  const lightStrokeColor = mixColors(color, "#ffffff", 0.4);
  const shadeStrokeColor = mixColors(color, "#1a1a40", 0.35);

  for (let x = 0; x < WIDTH; x += 1) {
    const exactHeight = getMountainHeight(range, x);
    const isFacingLight = getMountainHeight(range, x + FINE_PIXEL) > exactHeight;
    const topY = HORIZON_Y - exactHeight;
    const snowBottomY = HORIZON_Y - getSnowLineHeight(range, x);

    // Start 2 steps below the top, so no stroke pokes out over the edge.
    for (let y = Math.ceil(topY) + 2; y < HORIZON_Y; y += 1) {
      // pseudoRandom keeps the strokes in the same places in every frame.
      if (pseudoRandom(x + range.offset * 50, y) < 0.82) {
        continue;
      }

      // On the sunny side the slope goes up to the right, so the stroke does too.
      let stepY = FINE_PIXEL;
      ctx.fillStyle = shadeStrokeColor;
      if (isFacingLight) {
        stepY = -FINE_PIXEL;
        ctx.fillStyle = lightStrokeColor;
      }
      if (snowStrokeColor !== null && y < snowBottomY) {
        ctx.fillStyle = snowStrokeColor;
      }
      for (let k = 0; k < 3; k++) {
        ctx.fillRect(x + k * FINE_PIXEL, y + k * stepY, FINE_PIXEL, FINE_PIXEL);
      }
    }
  }
}

// A lake between the far shore and the ground in front. Short light lines drift on the water,
// and the sun or moon shines on it. shines come from makeRandomPoints. bottomY is in grid steps.
function drawLake(waterColors, shineColor, shines, time, sky, bottomY) {
  drawBands(waterColors, HORIZON_Y, bottomY);

  ctx.fillStyle = shineColor;
  shines.forEach((shine, i) => {
    const drift = Math.round(Math.sin(time * 0.6 + i) * 2);
    ctx.fillRect(shine.x + drift, shine.y, shine.length, 1);
  });

  drawReflection(sky, HORIZON_Y + 2, bottomY, time);
}

// A forest on the far shore of a lake, along the horizon. Far trees are small.
// A strip of shore under them fills the gaps between the round tops.
function drawShoreForest(colorSets, shoreColor) {
  drawTreeline(() => HORIZON_Y + 3, 2, 4, colorSets);
  ctx.fillStyle = shoreColor;
  ctx.fillRect(0, HORIZON_Y + 1, WIDTH, 2);
}

// A small round bush, like the trees but simpler: a dark ball, a lighter ball moved to the
// top left, and light dabs on top. bushColors are 3 shades, dark first.
// The dabs use pseudoRandom, so they stay in place between frames.
function drawBush(centerX, groundY, radius, bushColors) {
  const centerY = groundY - radius;
  const shift = toFinePixel(radius * 0.3);

  ctx.fillStyle = bushColors[0];
  drawCircle(centerX, centerY, radius);
  ctx.fillStyle = bushColors[1];
  drawCircle(centerX - shift, centerY - shift, Math.max(1, Math.round(radius * 0.65)));

  ctx.fillStyle = bushColors[2];
  const dabCount = radius * 2 * PIXELS_PER_STEP;
  for (let i = 0; i < dabCount; i++) {
    const dx = (pseudoRandom(centerX + i, centerY) - 0.75) * radius;
    const dy = (pseudoRandom(centerX, centerY + i) - 0.75) * radius;
    ctx.fillRect(toFinePixel(centerX + dx), toFinePixel(centerY + dy), 2 * FINE_PIXEL, FINE_PIXEL);
  }
}

// A row of round tree tops that touch each other, like a forest seen from far away.
// getGroundY(x) gives the ground line under the trees. The tops are minRadius to maxRadius big.
// colorSets is a list of bush colors (3 shades each, dark first). Each top picks one at random.
// The bottoms of the tops leave gaps, so draw the ground over them after this.
function drawTreeline(getGroundY, minRadius, maxRadius, colorSets) {
  let x = -maxRadius;
  let index = 0;
  while (x < WIDTH + maxRadius) {
    // pseudoRandom keeps the size and color of each top the same in every frame.
    const radius = Math.round(minRadius + pseudoRandom(index, 7) * (maxRadius - minRadius));
    const bushColors = colorSets[Math.floor(pseudoRandom(index, 3) * colorSets.length)];
    drawBush(x, getGroundY(x), radius, bushColors);
    x += Math.round(radius * 1.2);
    index++;
  }
}

// Thin grass blades scattered over the ground, in 3 shades.
// Blades lower on the screen are taller, because they are closer.
function drawGrassBlades(blades, bladeColors) {
  blades.forEach((blade, i) => {
    let height = 2;
    if (blade.y > 155) {
      height = 3;
    }
    // Every other blade moves half a step, so the blades do not line up.
    const x = blade.x + (i % 2) * FINE_PIXEL;
    // The tip leans left, right or not at all.
    const lean = ((i % 3) - 1) * FINE_PIXEL;
    ctx.fillStyle = bladeColors[i % bladeColors.length];
    ctx.fillRect(x, blade.y - height + FINE_PIXEL, FINE_PIXEL, height - FINE_PIXEL);
    ctx.fillRect(x + lean, blade.y - height, FINE_PIXEL, FINE_PIXEL);
  });
}

// A pine tree made of 3 layers of branches. colors needs leaves and trunk.
// colors.leavesLight and colors.leavesDark are optional. They add needle strokes.
// colors.snow is optional. It puts snow on the top of each layer.
function drawPineTree(centerX, baseY, height, colors) {
  const trunkHeight = Math.max(2, Math.floor(height / 6));
  const foliageHeight = height - trunkHeight;
  const layerCount = 3;
  const layerHeight = Math.max(1, Math.floor(foliageHeight / layerCount));
  const maxHalfWidth = Math.floor(height / 3);
  const snowRows = Math.ceil(layerHeight / 6);
  const topY = baseY - height;

  ctx.fillStyle = colors.trunk;
  ctx.fillRect(centerX - 1, baseY - trunkHeight, 2, trunkHeight);

  for (let row = 0; row < foliageHeight; row += FINE_PIXEL) {
    const layer = Math.min(layerCount - 1, Math.floor(row / layerHeight));
    const rowInLayer = row - layer * layerHeight;
    // Each layer starts narrow and gets wider. Lower layers are wider.
    const layerHalfWidth = (maxHalfWidth * (layer + 1)) / layerCount;
    const halfWidth = toFinePixel(layerHalfWidth * (0.35 + (0.65 * rowInLayer) / layerHeight));
    const left = centerX - halfWidth;
    const rowWidth = halfWidth * 2 + FINE_PIXEL;
    const y = topY + row;

    ctx.fillStyle = colors.leaves;
    ctx.fillRect(left, y, rowWidth, FINE_PIXEL);

    if (colors.leavesLight) {
      // Needle strokes hang down and out from the middle of the tree. Light ones on the left,
      // where the light comes from, and dark ones on the right. At the edge they stick out,
      // so the outline looks ragged.
      for (let x = left; x <= centerX + halfWidth; x += FINE_PIXEL * 2) {
        if (pseudoRandom(x, y) < 0.3) {
          let side = 1;
          ctx.fillStyle = colors.leavesDark;
          if (x < centerX) {
            side = -1;
            ctx.fillStyle = colors.leavesLight;
          }
          for (let k = 0; k < 4; k++) {
            ctx.fillRect(x + side * k * FINE_PIXEL, y + k * FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
          }
        }
      }
    }

    if (colors.snow) {
      ctx.fillStyle = colors.snow;
      if (rowInLayer < snowRows) {
        ctx.fillRect(left, y, rowWidth, FINE_PIXEL);
      } else if (rowInLayer < layerHeight / 2) {
        ctx.fillRect(left, y, FINE_PIXEL, FINE_PIXEL);
        ctx.fillRect(centerX + halfWidth, y, FINE_PIXEL, FINE_PIXEL);
      }
    }
  }
}

// A pine tree in the marker style of the inspiration: tiers of drooping branches with short
// needle strokes. The lowest tier is drawn first, so the higher branches hang over the lower ones.
// colors needs trunk, leavesDark, leaves and leavesLight. colors.snow and colors.snowShade are
// optional: they put lumps of snow on the outer ends of the branches.
function drawStrokePine(centerX, baseY, height, colors) {
  const trunkHeight = Math.max(3, Math.floor(height / 7));
  const crownBottomY = baseY - trunkHeight;
  const crownHeight = height - trunkHeight;
  const maxBranchLength = height * 0.34;

  ctx.fillStyle = colors.trunk;
  ctx.fillRect(toFinePixel(centerX - 1.5), crownBottomY - 2, 3, trunkHeight + 2);

  // A dark core behind the branches, so no sky shows through the middle of the tree.
  ctx.fillStyle = colors.leavesDark;
  for (let row = 0; row < crownHeight; row += FINE_PIXEL) {
    const halfWidth = toFinePixel(maxBranchLength * 0.35 * (row / crownHeight));
    ctx.fillRect(centerX - halfWidth, baseY - height + row, halfWidth * 2 + FINE_PIXEL, FINE_PIXEL);
  }

  let tier = 0;
  for (let y = crownBottomY; y > baseY - height + 1; y -= 2.5) {
    const heightShare = (crownBottomY - y) / crownHeight;
    // The tiers come in groups of 3: short, middle, long. The long ones stick out,
    // so the outline is a stack of layers, not a smooth cone.
    const layerShare = 0.7 + 0.15 * (tier % 3);
    // pseudoRandom makes each tier a bit longer or shorter, so the outline looks hand-painted.
    const randomShare = 0.9 + pseudoRandom(centerX, y) * 0.2;
    const branchLength = (maxBranchLength * (1 - heightShare) + 2) * layerShare * randomShare;
    drawPineBranch(centerX, y, -1, branchLength, colors);
    drawPineBranch(centerX, y, 1, branchLength, colors);
    tier++;
  }
}

// One pine branch: it goes out from the trunk and droops toward the tip,
// with needle strokes hanging from it. direction is -1 for left and 1 for right.
// The light comes from the top left, so the left branches get more light needle strokes.
function drawPineBranch(trunkX, trunkY, direction, length, colors) {
  let lightShare = 0.25;
  if (direction < 0) {
    lightShare = 0.55;
  }

  for (let distance = 0; distance <= length; distance += FINE_PIXEL) {
    const share = distance / length;
    const x = toFinePixel(trunkX + direction * distance);
    const y = toFinePixel(trunkY + distance * 0.25 + share * share * length * 0.25);
    // Needles get longer toward the outer end, so each tier ends in a soft fringe.
    const needleLength = 2 + 2.5 * share;

    ctx.fillStyle = colors.leaves;
    drawNeedle(x, y, direction, needleLength);
    if (pseudoRandom(x, y) < lightShare) {
      ctx.fillStyle = colors.leavesLight;
      drawNeedle(x, y, direction, needleLength * 0.6);
    }

    // Snow lies in lumps on the outer part of the branch, with a blue shadow under each lump.
    const lump = Math.floor(distance / 2);
    if (colors.snow && share > 0.15 && share < 0.9 && pseudoRandom(lump, trunkY) > 0.45) {
      ctx.fillStyle = colors.snow;
      ctx.fillRect(x, y - 1.5, FINE_PIXEL, 1.5);
      ctx.fillStyle = colors.snowShade;
      ctx.fillRect(x, y, FINE_PIXEL, FINE_PIXEL);
    }
  }
}

// A needle stroke from a point on a branch: down and a little outward. length is in grid steps.
function drawNeedle(x, y, direction, length) {
  for (let step = 0; step < length; step += FINE_PIXEL) {
    ctx.fillRect(toFinePixel(x + direction * step * 0.4), y + step, FINE_PIXEL, FINE_PIXEL);
  }
}

// A tuft of grass: a flat dark patch on the ground, with thin blades that lean left or right.
// grassColors are 3 shades, dark first.
function drawGrassTuft(centerX, groundY, width, grassColors) {
  const left = centerX - Math.floor(width / 2);
  ctx.fillStyle = grassColors[0];
  ctx.fillRect(left - 3, groundY - 1, width + 6, 3 * FINE_PIXEL);

  const bladeCount = width * PIXELS_PER_STEP;
  for (let i = 0; i < bladeCount; i++) {
    // These patterns look random but stay the same every frame.
    const bladeHeight = 2 + ((i * 7) % 4);
    const lean = ((i % 3) - 1) * FINE_PIXEL;
    const x = left + i * FINE_PIXEL;
    ctx.fillStyle = grassColors[i % grassColors.length];
    // The bottom half stands straight. The top half leans over.
    ctx.fillRect(x, groundY - bladeHeight / 2, FINE_PIXEL, bladeHeight / 2);
    ctx.fillRect(x + lean, groundY - bladeHeight, FINE_PIXEL, bladeHeight / 2);
  }
}

// A straight line, for branches. thickness is in grid steps.
function drawLine(fromX, fromY, toX, toY, thickness) {
  const steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY)) * PIXELS_PER_STEP;
  for (let i = 0; i <= steps; i++) {
    const x = fromX + ((toX - fromX) * i) / steps;
    const y = fromY + ((toY - fromY) * i) / steps;
    ctx.fillRect(toFinePixel(x), toFinePixel(y), thickness, thickness);
  }
}

// Stroke trees, in the style of Chụt Chít Art (@chutchitart).
// The crown is a few clumps of leaves. Each clump is shaded like a ball: a dark rim at the
// bottom right, lighter layers toward the top left, and light leaf dabs on top.

// The shapes of a leaf dab, in fine pixels. "#" is a pixel, "." is empty.
const LEAF_DABS = [
  [".##", "###", ".#."],
  ["##.", "###", ".##"],
  [".#", "##", "#."],
  ["###", "##."],
  ["##", "##"],
].map(pictureToCells);

// Where the leaf clumps sit in the crown. dx, dy and size are parts of the crown radius.
// Front clumps are drawn after the trunk and limbs, so they cover them.
// The limbs grow up into the other clumps and show in front of them, as in the inspiration.
const CROWN_CLUMPS = [
  { dx: 0, dy: -0.75, size: 0.55, isFront: false },
  { dx: -0.55, dy: -0.25, size: 0.55, isFront: false },
  { dx: 0.55, dy: -0.3, size: 0.52, isFront: false },
  { dx: -0.75, dy: 0.3, size: 0.46, isFront: true },
  { dx: 0.72, dy: 0.32, size: 0.46, isFront: true },
  { dx: 0.05, dy: 0.2, size: 0.4, isFront: false },
];

// The first 3 shades of a clump. Each layer is smaller and moved further to the top left
// than the one before. shift and size are parts of the clump radius.
const CLUMP_LAYERS = [
  { shift: 0, size: 1 },
  { shift: 0.15, size: 0.8 },
  { shift: 0.3, size: 0.55 },
];

// Picks a random point within distance of a center, on a whole fine pixel.
function getRandomPointNear(centerX, centerY, distance) {
  const angle = Math.random() * 2 * Math.PI;
  return {
    x: toFinePixel(centerX + Math.cos(angle) * distance),
    y: toFinePixel(centerY + Math.sin(angle) * distance),
  };
}

function getRandomLeafDab() {
  return LEAF_DABS[Math.floor(Math.random() * LEAF_DABS.length)];
}

// Leaf dabs around the edge of a circle, so the edge looks ragged, like single strokes.
function makeEdgeDabs(centerX, centerY, radius) {
  const dabs = [];
  const dabCount = radius * 3 * PIXELS_PER_STEP;
  for (let i = 0; i < dabCount; i++) {
    const distance = radius * (0.75 + Math.random() * 0.4);
    const point = getRandomPointNear(centerX, centerY, distance);
    dabs.push({ x: point.x, y: point.y, cells: getRandomLeafDab() });
  }
  return dabs;
}

// The lightest leaf dabs, spread over the top left of a clump.
function makeLightDabs(clump) {
  const dabs = [];
  const centerX = clump.x - clump.radius * 0.3;
  const centerY = clump.y - clump.radius * 0.35;
  const dabCount = Math.round(clump.radius * 1.75 * PIXELS_PER_STEP);
  for (let i = 0; i < dabCount; i++) {
    const distance = Math.sqrt(Math.random()) * clump.radius * 0.55;
    const point = getRandomPointNear(centerX, centerY, distance);
    dabs.push({ x: point.x, y: point.y, cells: getRandomLeafDab() });
  }
  return dabs;
}

// Plans a stroke tree: where its fork, leaf clumps and leaf dabs go.
// The dabs are random, so call this once at the start and not every frame.
function makeStrokeTree(x, baseY, height) {
  const forkY = baseY - Math.round(height * 0.35);
  const crownRadius = height * 0.33;
  const crownY = baseY - height * 0.66;

  const clumps = CROWN_CLUMPS.map((clump) => {
    return {
      x: Math.round(x + clump.dx * crownRadius),
      y: Math.round(crownY + clump.dy * crownRadius),
      radius: Math.round(clump.size * crownRadius),
      isFront: clump.isFront,
    };
  });

  // Top clumps go first, so the lower clumps are drawn in front of them.
  clumps.sort((a, b) => a.y - b.y);

  clumps.forEach((clump) => {
    clump.layers = CLUMP_LAYERS.map((layer, shade) => {
      const layerX = Math.round(clump.x - layer.shift * clump.radius);
      const layerY = Math.round(clump.y - layer.shift * clump.radius * 1.2);
      const radius = Math.max(1, Math.round(layer.size * clump.radius));
      return {
        shade: shade,
        x: layerX,
        y: layerY,
        radius: radius,
        edgeDabs: makeEdgeDabs(layerX, layerY, radius),
      };
    });
    clump.lightDabs = makeLightDabs(clump);
  });

  // The trunk is wide at the bottom and thinner at the fork. A limb grows from the fork
  // part of the way to each back clump. The clump's light dabs hide its end.
  const trunkWidth = Math.max(3.5, toFinePixel(height * 0.09));
  const forkWidth = toFinePixel(trunkWidth * 0.6);
  const limbs = clumps
    .filter((clump) => !clump.isFront)
    .map((clump) => {
      return {
        toX: x + (clump.x - x) * 0.6,
        toY: forkY + (clump.y - forkY) * 0.6,
      };
    });

  return { x, baseY, forkY, trunkWidth, forkWidth, clumps, limbs };
}

function drawLeafDabs(dabs) {
  dabs.forEach((dab) => {
    dab.cells.forEach(([column, row]) => {
      ctx.fillRect(dab.x + column * FINE_PIXEL, dab.y + row * FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
    });
  });
}

// A trunk or limb that gets thinner toward its end. Like the marker trunks in the inspiration,
// it has a light left edge, a middle color, a dark right side and short bark marks.
// colors needs trunkLight, trunk, trunkShade and bark.
function drawLimb(fromX, fromY, toX, toY, startWidth, endWidth, colors) {
  const length = Math.hypot(toX - fromX, toY - fromY);
  for (let distance = 0; distance <= length; distance += FINE_PIXEL) {
    const share = distance / length;
    const width = Math.max(FINE_PIXEL, toFinePixel(startWidth + (endWidth - startWidth) * share));
    const leftX = toFinePixel(fromX + (toX - fromX) * share - width / 2);
    const y = toFinePixel(fromY + (toY - fromY) * share);

    ctx.fillStyle = colors.trunkShade;
    ctx.fillRect(leftX, y, width, FINE_PIXEL);
    ctx.fillStyle = colors.trunk;
    ctx.fillRect(leftX, y, toFinePixel(width * 0.6), FINE_PIXEL);
    ctx.fillStyle = colors.trunkLight;
    ctx.fillRect(leftX, y, FINE_PIXEL, FINE_PIXEL);

    // pseudoRandom keeps the bark marks in the same places in every frame.
    if (width > 1 && pseudoRandom(leftX, y) > 0.85) {
      ctx.fillStyle = colors.bark;
      ctx.fillRect(leftX + FINE_PIXEL, y, toFinePixel(width * 0.45), FINE_PIXEL);
    }
  }
}

// Draws a clump of leaves, dark to light. The circles are a little smaller than the layer,
// so the edge dabs make the outline.
function drawClumpLayers(clump, leafColors) {
  clump.layers.forEach((layer) => {
    ctx.fillStyle = leafColors[layer.shade];
    drawCircle(layer.x, layer.y, Math.round(layer.radius * 0.8));
    drawLeafDabs(layer.edgeDabs);
  });
}

// Draws a tree from makeStrokeTree.
// colors needs trunkLight, trunk, trunkShade, bark and leaves (4 shades, dark first).
function drawStrokeTree(tree, colors) {
  const backClumps = tree.clumps.filter((clump) => !clump.isFront);
  const frontClumps = tree.clumps.filter((clump) => clump.isFront);

  // The back clumps first, then the trunk and limbs in front of them.
  backClumps.forEach((clump) => drawClumpLayers(clump, colors.leaves));
  drawLimb(tree.x, tree.baseY, tree.x, tree.forkY, tree.trunkWidth, tree.forkWidth, colors);
  tree.limbs.forEach((limb) => {
    drawLimb(tree.x, tree.forkY, limb.toX, limb.toY, tree.forkWidth * 0.7, 1, colors);
  });

  // The light dabs of the back clumps cover the ends of the limbs.
  ctx.fillStyle = colors.leaves[3];
  backClumps.forEach((clump) => drawLeafDabs(clump.lightDabs));

  frontClumps.forEach((clump) => {
    drawClumpLayers(clump, colors.leaves);
    ctx.fillStyle = colors.leaves[3];
    drawLeafDabs(clump.lightDabs);
  });
}

// Snow, leaves or petals that fall down and come back at the top.
// settings: colors, size (in grid steps), fallSpeed, windSpeed (sideways), swayWidth (side to side).
function drawFallingThings(things, time, settings) {
  things.forEach((thing, i) => {
    // Some fall a little faster than others.
    const fallSpeed = settings.fallSpeed * (1 + (i % 3) * 0.3);
    const y = (thing.y + time * fallSpeed) % HEIGHT;
    const sway = Math.sin(time * 1.5 + i) * settings.swayWidth;
    const x = (((thing.x + time * settings.windSpeed + sway) % WIDTH) + WIDTH) % WIDTH;
    // Every fourth one is a little bigger.
    let size = settings.size;
    if (i % 4 === 0) {
      size += FINE_PIXEL;
    }

    ctx.fillStyle = settings.colors[i % settings.colors.length];
    ctx.fillRect(toFinePixel(x), toFinePixel(y), size, size);
  });
}
