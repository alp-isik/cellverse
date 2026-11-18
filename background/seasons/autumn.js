// Autumn: the view from a hill over a lake, with colorful trees and falling leaves.

// Daytime colors. At other times of day, the sky tint mixes into them.
const AUTUMN_COLORS = {
  farMountain: "#9fb0dc",
  farMountainSnow: "#e8ecf4",
  mountain: "#7189c8",
  lake: ["#5f8fc4", "#4f7fb6", "#4472a8"],
  lakeShine: "#8fb5dd",
  hill: ["#ebb03e", "#dc962f", "#c87e28"],
  grassTuft: ["#9a5a1e", "#e3a536", "#f6d474"],
  fallenLeaves: ["#d9822b", "#c4422b", "#e8b33a"],
  // Birch trunks: white bark with a grey shade and black marks.
  trunkLight: "#ffffff",
  trunk: "#e8e4dc",
  trunkShade: "#9a948c",
  bark: "#2e2a28",
  // 4 shades for each leaf color, from dark to light.
  orangeLeaves: ["#7a3a12", "#c4581c", "#ec8a2e", "#f8c27a"],
  redLeaves: ["#5e1a14", "#9e2f22", "#cf4a2f", "#ee8a5e"],
  yellowLeaves: ["#6e5212", "#b88a1e", "#e3b83a", "#f6e08a"],
  bench: "#5a3a26",
};

const LAKE_BOTTOM_Y = 128;

// leafColors names the leaf colors in AUTUMN_COLORS.
const AUTUMN_TREES = [
  { tree: makeStrokeTree(20, 182, 92), leafColors: "orangeLeaves" },
  { tree: makeStrokeTree(62, 168, 56), leafColors: "yellowLeaves" },
  { tree: makeStrokeTree(262, 170, 60), leafColors: "redLeaves" },
  { tree: makeStrokeTree(300, 182, 96), leafColors: "orangeLeaves" },
];

const lakeShines = makeRandomPoints(20, HORIZON_Y + 6, LAKE_BOTTOM_Y - 4);
const fallenLeaves = makeRandomPoints(70, LAKE_BOTTOM_Y + 8, HEIGHT);
const hillBlades = makeRandomPoints(325 * PIXELS_PER_STEP, LAKE_BOTTOM_Y + 6, HEIGHT);
const fallingLeaves = makeRandomPoints(30, 0, HEIGHT);

function drawLake(colors, time, sky) {
  drawBands(colors.lake, HORIZON_Y, LAKE_BOTTOM_Y + 6);

  ctx.fillStyle = colors.lakeShine;
  lakeShines.forEach((shine, i) => {
    const drift = Math.round(Math.sin(time * 0.6 + i) * 2);
    ctx.fillRect(shine.x + drift, shine.y, shine.length, 1);
  });

  drawReflection(sky, HORIZON_Y + 2, LAKE_BOTTOM_Y + 6, time);
}

// The forest on the far side of the lake: round tree tops in orange, red and yellow.
// Far trees look paler, so they use the lighter 3 of the 4 leaf shades.
// A strip of shore under them fills the gaps between the tops.
function drawFarTreeline(colors) {
  const farColors = [colors.orangeLeaves, colors.redLeaves, colors.yellowLeaves].map((leaves) => leaves.slice(1));
  drawTreeline(() => HORIZON_Y + 3, 2, 4, farColors);
  ctx.fillStyle = colors.redLeaves[1];
  ctx.fillRect(0, HORIZON_Y + 1, WIDTH, 2);
}

// The hill we look out from. Its top edge goes gently up and down.
function drawAutumnHill(colors) {
  for (let x = 0; x < WIDTH; x += FINE_PIXEL) {
    const topY = LAKE_BOTTOM_Y + toFinePixel(Math.sin(x * 0.02) * 5);
    ctx.fillStyle = colors.hill[0];
    ctx.fillRect(x, topY, FINE_PIXEL, HEIGHT - topY);
    ctx.fillStyle = colors.hill[1];
    ctx.fillRect(x, topY + 8, FINE_PIXEL, HEIGHT);
    ctx.fillStyle = colors.hill[2];
    ctx.fillRect(x, topY + 24, FINE_PIXEL, HEIGHT);
  }

  drawGrassBlades(hillBlades, colors.grassTuft);
  fallenLeaves.forEach((leaf, i) => {
    ctx.fillStyle = colors.fallenLeaves[i % colors.fallenLeaves.length];
    ctx.fillRect(leaf.x, leaf.y, 2, 1);
  });
}

// A bench seen from behind, facing the lake.
function drawBench(colors) {
  ctx.fillStyle = colors.bench;
  ctx.fillRect(148, 148, 28, 2);
  ctx.fillRect(148, 152, 28, 2);
  ctx.fillRect(150, 148, 2, 14);
  ctx.fillRect(172, 148, 2, 14);
}

function drawAutumn(colors, time, sky) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, colors.farMountainSnow);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, null);
  drawLake(colors, time, sky);
  drawFarTreeline(colors);
  drawAutumnHill(colors);
  drawBench(colors);

  AUTUMN_TREES.forEach((autumnTree) => {
    const tree = autumnTree.tree;
    drawStrokeTree(tree, {
      trunkLight: colors.trunkLight,
      trunk: colors.trunk,
      trunkShade: colors.trunkShade,
      bark: colors.bark,
      leaves: colors[autumnTree.leafColors],
    });
    // Some trees stand below the bottom edge, so keep the grass on screen.
    drawGrassTuft(tree.x, Math.min(tree.baseY, HEIGHT - 1), 16, colors.grassTuft);
  });
  drawGrassTuft(150, 162, 8, colors.grassTuft);
  drawGrassTuft(173, 162, 8, colors.grassTuft);

  drawFallingThings(fallingLeaves, time, {
    colors: [colors.orangeLeaves[2], colors.redLeaves[2], colors.yellowLeaves[2]],
    size: 3 * FINE_PIXEL,
    fallSpeed: 10,
    windSpeed: 6,
    swayWidth: 4,
  });
}
