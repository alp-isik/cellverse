// Pine trees: the simple pines, and the marker-style pines that sway in the wind.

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

// The space between two tiers of pine branches, in grid steps. It is a bit more than the needles
// hang down, so the top of each tier shows, with its snow.
const PINE_TIER_SPACING = 3;

// Pine trees in the marker style of the inspiration: a trunk with tiers of drooping branches
// with short needle strokes. pine is { x, baseY, height }.
// colors needs trunk, leavesDark, leaves and leavesLight. colors.snow and colors.snowShade are
// optional: they put lumps of snow on the branches.

function getPineTrunkHeight(pine) {
  return Math.max(3, Math.floor(pine.height / 7));
}

function getPineMaxBranchLength(pine) {
  return pine.height * 0.44;
}

// Plans the tiers of a pine, from the lowest to the highest. Each tier has its height, its branch
// length, and the area it fills, so it can be cached on its own small canvas.
function getPineTiers(pine) {
  const crownBottomY = pine.baseY - getPineTrunkHeight(pine);
  const crownHeight = crownBottomY - (pine.baseY - pine.height);
  const tiers = [];
  for (let y = crownBottomY; y > pine.baseY - pine.height + 1; y -= PINE_TIER_SPACING) {
    const index = tiers.length;
    const heightShare = (crownBottomY - y) / crownHeight;
    // The tiers come in groups of 3: short, middle, long. The long ones stick out,
    // so the outline is a stack of layers, not a smooth cone.
    const layerShare = 0.7 + 0.15 * (index % 3);
    // pseudoRandom makes each tier a bit longer or shorter, so the outline looks hand-painted.
    const randomShare = 0.9 + pseudoRandom(pine.x, y) * 0.2;
    const branchLength = (getPineMaxBranchLength(pine) * (1 - heightShare) + 2) * layerShare * randomShare;
    // Room for the needles at the tips, the snow on top and the droop below.
    const area = {
      x: toFinePixel(pine.x - branchLength - 3),
      y: toFinePixel(y - 3),
      width: Math.ceil(branchLength * 2 + 6),
      height: Math.ceil(branchLength * 0.5 + 9),
    };
    tiers.push({ index, y, heightShare, branchLength, area });
  }
  return tiers;
}

// The trunk, and a dark core behind the branches, so no sky shows through the middle of the tree.
function drawPineTrunk(pine, colors) {
  const trunkHeight = getPineTrunkHeight(pine);
  const crownBottomY = pine.baseY - trunkHeight;
  const crownHeight = pine.height - trunkHeight;
  const coreHalfWidth = getPineMaxBranchLength(pine) * 0.5;

  ctx.fillStyle = colors.trunk;
  ctx.fillRect(toFinePixel(pine.x - 1.5), crownBottomY - 2, 3, trunkHeight + 2);

  ctx.fillStyle = colors.leavesDark;
  for (let row = 0; row < crownHeight; row += FINE_PIXEL) {
    const halfWidth = toFinePixel(coreHalfWidth * (row / crownHeight));
    ctx.fillRect(pine.x - halfWidth, pine.baseY - pine.height + row, halfWidth * 2 + FINE_PIXEL, FINE_PIXEL);
  }
}

// One tier: a branch to each side, short branches toward the viewer, and snow on top.
function drawPineTier(pine, tier, colors) {
  drawPineBranch(pine.x, tier.y, -1, tier.branchLength, colors);
  drawPineBranch(pine.x, tier.y, 1, tier.branchLength, colors);
  drawPineFrontBranches(pine.x, tier.y, tier.branchLength, colors);
  // The snow goes last, so the front branches of this tier do not cover it.
  if (colors.snow) {
    drawBranchSnow(pine.x, tier.y, -1, tier.branchLength, colors);
    drawBranchSnow(pine.x, tier.y, 1, tier.branchLength, colors);
  }
}

// How far the branch tips of a tier move down in the wind, in grid steps. Less than 0 moves them up.
// A gust moves across the scene from left to right, so the trees on the left move a moment earlier,
// and the whole tree bends together. Higher tiers are lighter, so they move a bit more.
function getPineTierBend(pine, tier, time) {
  const gustTime = time - pine.x * 0.02;
  const sway = Math.sin(gustTime * 0.8);
  // Two slow waves at different speeds never line up the same way twice,
  // so the gusts get stronger and weaker in a way that feels random.
  const gust = 0.5 + 0.3 * Math.sin(gustTime * 0.31) + 0.2 * Math.sin(gustTime * 0.83 + 1.3);
  // Each tier also flutters a little, at its own speed and its own moment.
  const flutterSpeed = 1.5 + pseudoRandom(pine.x, tier.index) * 1.5;
  const flutter = 0.3 * Math.sin(time * flutterSpeed + pseudoRandom(tier.index, pine.x) * 6.3);
  return (sway * gust + flutter) * (0.6 + 0.6 * tier.heightShare);
}

// How far the branch moves down at x, in grid steps. Near the trunk it stays still, and the
// further out, the more it moves, the way the palm leaves bend. It rounds to the nearest
// fine pixel, so the branch stays sharp.
function getBranchBendOffset(pine, tier, bend, x) {
  const share = Math.min(1, Math.abs(x - pine.x) / tier.branchLength);
  return Math.round(bend * share * share * PIXELS_PER_STEP) / PIXELS_PER_STEP;
}

// Copies a cached tier so its branches bend. The tier is copied in column strips, and each strip
// moves down by the bend at its distance from the trunk. Columns next to each other that move
// by the same amount are copied together, so a tier needs only a few copies.
function drawBendingTier(tierCanvas, pine, tier, bend) {
  const area = tier.area;
  const areaRight = area.x + area.width;
  let stripStartX = area.x;
  while (stripStartX < areaRight) {
    const stripOffset = getBranchBendOffset(pine, tier, bend, stripStartX);
    let stripEndX = stripStartX + FINE_PIXEL;
    while (stripEndX < areaRight && getBranchBendOffset(pine, tier, bend, stripEndX) === stripOffset) {
      stripEndX += FINE_PIXEL;
    }
    const stripWidth = stripEndX - stripStartX;
    ctx.drawImage(
      tierCanvas,
      (stripStartX - area.x) * PIXELS_PER_STEP, 0, stripWidth * PIXELS_PER_STEP, area.height * PIXELS_PER_STEP,
      stripStartX, area.y + stripOffset, stripWidth, area.height
    );
    stripStartX = stripEndX;
  }
}

// Draws a pine whose branches move in the wind. The trunk and each tier are drawn once on their
// own hidden canvas. In every frame they are only copied, with the branches of each tier bent.
// The lowest tier is drawn first, so the higher branches hang over the lower ones.
// name must be different for each pine.
function drawSwayingPine(name, pine, colors, time) {
  const maxBranchLength = getPineMaxBranchLength(pine);
  const trunkArea = {
    x: toFinePixel(pine.x - maxBranchLength * 0.5 - 1),
    y: toFinePixel(pine.baseY - pine.height - 1),
    width: Math.ceil(maxBranchLength + 2),
    height: Math.ceil(pine.height + 2),
  };
  const trunkCanvas = getCachedCanvas(name + "-trunk", colors, () => drawPineTrunk(pine, colors), trunkArea);
  ctx.drawImage(trunkCanvas, trunkArea.x, trunkArea.y, trunkArea.width, trunkArea.height);

  getPineTiers(pine).forEach((tier) => {
    const drawTier = () => drawPineTier(pine, tier, colors);
    const tierCanvas = getCachedCanvas(name + "-tier-" + tier.index, colors, drawTier, tier.area);
    drawBendingTier(tierCanvas, pine, tier, getPineTierBend(pine, tier, time));
  });
}

// The length of one snow lump along a branch, in grid steps.
const SNOW_LUMP_LENGTH = 2.5;

// Returns the y of a pine branch at a distance from the trunk. The branch droops toward its tip.
function getPineBranchY(trunkY, distance, length) {
  const share = distance / length;
  return toFinePixel(trunkY + distance * 0.25 + share * share * length * 0.25);
}

// One pine branch: it goes out from the trunk and droops toward the tip,
// with needle strokes hanging from it. direction is -1 for left and 1 for right.
function drawPineBranch(trunkX, trunkY, direction, length, colors) {
  for (let distance = 0; distance <= length; distance += FINE_PIXEL) {
    const share = distance / length;
    const x = toFinePixel(trunkX + direction * distance);
    // Needles get longer toward the outer end, so each tier ends in a soft fringe.
    drawNeedleBunch(x, getPineBranchY(trunkY, distance, length), direction, 1.75 + 2.5 * share, colors);
  }
}

// Snow lies in lumps on a branch, not along all of it. A lump is highest in its middle,
// and it has a blue shadow under it. The lumps stay off the thin outer tips, so the white snow
// sits against the dark tree and the outline of the tree stays dark against the snow field.
function drawBranchSnow(trunkX, trunkY, direction, length, colors) {
  for (let distance = length * 0.15; distance <= length * 0.75; distance += FINE_PIXEL) {
    const lump = Math.floor(distance / SNOW_LUMP_LENGTH);
    // pseudoRandom picks the same lumps in every frame.
    if (pseudoRandom(lump, trunkY + direction) < 0.3) {
      continue;
    }
    const placeInLump = distance / SNOW_LUMP_LENGTH - lump;
    const lumpHeight = toFinePixel(1 + 1.5 * Math.sin(Math.PI * placeInLump));
    const x = toFinePixel(trunkX + direction * distance);
    const y = getPineBranchY(trunkY, distance, length);
    ctx.fillStyle = colors.snow;
    ctx.fillRect(x, y - lumpHeight, FINE_PIXEL, lumpHeight);
    ctx.fillStyle = colors.snowShade;
    ctx.fillRect(x, y, FINE_PIXEL, FINE_PIXEL);
  }
}

// Short branches in the middle of a tier that point toward the viewer. They hang over the trunk
// and the tier below, so the tree looks round instead of flat. sideLength is the tier's branch length.
function drawPineFrontBranches(trunkX, trunkY, sideLength, colors) {
  const frontLength = sideLength * 0.35;
  for (let spread = -1; spread <= 1; spread += 0.5) {
    for (let distance = 0; distance <= frontLength; distance += FINE_PIXEL) {
      const share = distance / frontLength;
      const x = toFinePixel(trunkX + spread * distance * 1.2);
      const y = toFinePixel(trunkY + distance * 0.6);
      drawNeedleBunch(x, y, Math.sign(spread), 1.5 + share, colors);
    }
  }
}

// A bunch of needles at one point of a branch: dark at the tips and green near the branch, so each
// tier has a shaded underside. Some get a light stroke on top. The light comes from the top left,
// so needles on the left (direction -1) are lighter and needles on the right (direction 1) darker.
function drawNeedleBunch(x, y, direction, length, colors) {
  let greenShare = 0.6;
  let lightShare = 0.35;
  if (direction < 0) {
    greenShare = 0.8;
    lightShare = 0.7;
  } else if (direction > 0) {
    greenShare = 0.35;
    lightShare = 0.08;
  }

  ctx.fillStyle = colors.leavesDark;
  drawNeedle(x, y, direction, length, 1);
  ctx.fillStyle = colors.leaves;
  drawNeedle(x, y, direction, length * greenShare, FINE_PIXEL);
  // pseudoRandom picks the same needles for a light stroke in every frame.
  if (pseudoRandom(x, y) < lightShare) {
    ctx.fillStyle = colors.leavesLight;
    drawNeedle(x, y, direction, length * 0.35, FINE_PIXEL);
  }
}

// A needle stroke from a point on a branch: down and a little outward.
// length and width are in grid steps.
function drawNeedle(x, y, direction, length, width) {
  for (let step = 0; step < length; step += FINE_PIXEL) {
    ctx.fillRect(toFinePixel(x + direction * step * 0.4), y + step, width, FINE_PIXEL);
  }
}
