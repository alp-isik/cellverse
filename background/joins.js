// The strips between two seasons ("joins"). The camera passes one when it moves from a season to the next.
// A join is made by itself from the two seasons around it: each season's mountains, water and ground
// go on into the strip from its own side, and the two fade into each other across it.
// A few trees stand in it: the left season's trees on the left, the right season's on the right,
// and both mixed in the middle.

// How wide a join is, in grid steps: half a screen.
const JOIN_WIDTH = 160;

// Each side of a join is drawn here first, so it can fade out before the two sides are put together.
const joinLeftLayer = makeLayer();
const joinRightLayer = makeLayer();

// Where the trees in a join stand, in grid steps from the join's left edge.
const JOIN_TREE_SPOTS = [
  { x: 20, baseY: 178, height: 46 },
  { x: 58, baseY: 184, height: 58 },
  { x: 98, baseY: 176, height: 42 },
  { x: 138, baseY: 182, height: 54 },
];

// Stroke trees are planned once, because their leaf strokes are random. The key is the spot and the season.
const joinTrees = new Map();

// Returns the season of the tree at a spot. Near the left edge it is the left season,
// near the right edge the right season. In the middle, pseudoRandom picks one, more often the
// season whose side the spot is closer to.
function getJoinTreeSeason(spot, leftSeason, rightSeason) {
  const share = spot.x / JOIN_WIDTH;
  if (share < 0.3) {
    return leftSeason;
  }
  if (share > 0.7) {
    return rightSeason;
  }
  if (pseudoRandom(spot.x, SEASON_ORDER.indexOf(leftSeason)) < share) {
    return rightSeason;
  }
  return leftSeason;
}

function getJoinStrokeTree(spot, season) {
  const key = spot.x + "-" + season;
  if (!joinTrees.has(key)) {
    joinTrees.set(key, makeStrokeTree(spot.x, spot.baseY, spot.height));
  }
  return joinTrees.get(key);
}

// One tree of a season at a spot: an autumn birch, a snowy pine or a cherry tree in bloom.
// Summer has no trees here, only beach grass by a rock.
function drawJoinTree(spot, season, colors, joinName, time) {
  if (season === "autumn") {
    const leafNames = ["orangeLeaves", "yellowLeaves", "redLeaves"];
    const leafName = leafNames[Math.floor(pseudoRandom(spot.x, 41) * leafNames.length)];
    drawStrokeTree(getJoinStrokeTree(spot, season), {
      trunkLight: colors.trunkLight,
      trunk: colors.trunk,
      trunkShade: colors.trunkShade,
      bark: colors.bark,
      leaves: colors[leafName],
    });
  } else if (season === "spring") {
    drawStrokeTree(getJoinStrokeTree(spot, season), {
      trunkLight: colors.trunkLight,
      trunk: colors.trunk,
      trunkShade: colors.trunkShade,
      bark: colors.bark,
      leaves: colors.blossomTree,
    });
  } else if (season === "winter") {
    const pine = { x: spot.x, baseY: spot.baseY, height: spot.height };
    drawSwayingPine(joinName + "-pine-" + spot.x, pine, {
      leaves: colors.pine,
      leavesLight: colors.pineLight,
      leavesDark: colors.pineDark,
      trunk: colors.trunk,
      snow: colors.pineSnow,
      snowShade: colors.snowShadow,
    }, time);
  } else {
    const groundY = Math.min(spot.baseY, HEIGHT - 2);
    ctx.fillStyle = colors.rockShade;
    drawCircle(spot.x + 4, groundY - 2, 3);
    ctx.fillStyle = colors.rock;
    drawCircle(spot.x + 3, groundY - 3, 2);
    drawGrassTuft(spot.x - 2, groundY, 12, [colors.palmLeafShade, colors.palmLeaf, colors.palmLeafLight]);
  }
}

// Makes a side of the join fade across it. fromOpacity is how solid it is at the left edge,
// toOpacity at the right edge. The fade is slow at both edges, so they match the seasons next to them.
function fadeJoinSide(layer, fromOpacity, toOpacity) {
  const fade = layer.ctx.createLinearGradient(0, 0, JOIN_WIDTH, 0);
  for (let step = 0; step <= 8; step++) {
    const share = step / 8;
    const opacity = fromOpacity + (toOpacity - fromOpacity) * easeInOut(share);
    fade.addColorStop(share, `rgba(0, 0, 0, ${opacity})`);
  }
  // "destination-in" keeps the drawing only as solid as the gradient.
  layer.ctx.globalCompositeOperation = "destination-in";
  layer.ctx.fillStyle = fade;
  layer.ctx.fillRect(-SCENE_MARGIN, 0, WIDTH + 2 * SCENE_MARGIN, HEIGHT);
  layer.ctx.globalCompositeOperation = "source-over";
}

// Draws one side of a join on its layer: the season's base, from baseFromX in the season's own x,
// moved by shiftX so it lands on the join. A base that does not move is drawn once and cached.
function drawJoinSide(layer, cacheName, season, colors, time, worldX, baseFromX, shiftX) {
  const drawSide = () => {
    worldOffsetX = worldX;
    ctx.save();
    ctx.translate(shiftX, 0);
    SCENES[season].drawBase(colors, time, baseFromX, baseFromX + JOIN_WIDTH);
    ctx.restore();
    worldOffsetX = 0;
  };
  drawOnLayer(layer, () => {
    if (SCENES[season].isBaseMoving) {
      drawSide();
    } else {
      drawCached(cacheName, colors, drawSide);
    }
  });
}

// Draws the join between two seasons on the current canvas, with its left edge at x = 0.
// leftWorldX and rightWorldX are where the two seasons stand in the world, for their mountains.
function drawJoin(leftSeason, rightSeason, leftColors, rightColors, time, leftWorldX, rightWorldX) {
  const joinName = leftSeason + "-" + rightSeason;
  // The left season goes on past its right edge, so its x runs from WIDTH to WIDTH + JOIN_WIDTH here.
  drawJoinSide(joinLeftLayer, joinName + "-left", leftSeason, leftColors, time, leftWorldX, WIDTH, -WIDTH);
  // The right season goes on before its left edge, so its x runs from -JOIN_WIDTH to 0 here.
  drawJoinSide(joinRightLayer, joinName + "-right", rightSeason, rightColors, time, rightWorldX, -JOIN_WIDTH, JOIN_WIDTH);

  // "lighter" adds the two faded sides together, so in the middle each one shows by half.
  // Where only one side has something, like mountains, it fades out with its side.
  fadeJoinSide(joinLeftLayer, 1, 0);
  fadeJoinSide(joinRightLayer, 0, 1);
  drawLayerAt(joinLeftLayer, 0);
  ctx.globalCompositeOperation = "lighter";
  drawLayerAt(joinRightLayer, 0);
  ctx.globalCompositeOperation = "source-over";

  JOIN_TREE_SPOTS.forEach((spot) => {
    const season = getJoinTreeSeason(spot, leftSeason, rightSeason);
    let treeColors = leftColors;
    if (season === rightSeason) {
      treeColors = rightColors;
    }
    drawJoinTree(spot, season, treeColors, joinName, time);
  });
}
