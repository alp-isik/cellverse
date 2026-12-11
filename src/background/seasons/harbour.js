// The harbour: a summer scene for a place with summer all year, after the beach and the bay (see
// getPlaceSceneRing in season.js). We stand on a stone quay. Two boats are moored at its edge and bob on
// the water, tied to iron bollards. Across the harbour stand the hills, the far forest and the skyline.
// Crates, a coil of rope and a harbour lamp stand on the quay.

import {
  FINE_PIXEL,
  HEIGHT,
  HORIZON_Y,
  SHORE_Y,
  WIDTH,
  ctx,
  drawCached,
  toFinePixel,
  worldOffsetX,
} from "../drawing/canvas.js";
import { makeRandomPoints, wrap } from "../drawing/math.js";
import {
  drawModels,
  drawModelsEachFrame,
  drawNothing,
  drawPickedModel,
  makeModel,
} from "../drawing/models.js";
import { drawCloudShadows } from "../weather/cloud-shadows.js";
import {
  FAR_MOUNTAINS,
  MOUNTAIN_HELPER_COLORS,
  NEAR_MOUNTAINS,
  drawMountains,
} from "../drawing/mountains.js";
import { drawLake, drawWaterDownToBottom } from "../drawing/water.js";
import { drawShoreForest, drawShoreLine, makeShoreForestModels } from "../drawing/trees.js";
import { drawCircle } from "../drawing/shapes.js";
import { metersToSteps } from "../drawing/sizes.js";
import { drawSkyline } from "../places/skyline.js";
import { drawWalkPath } from "../drawing/walk-path.js";
import { drawGulls } from "../life/birds.js";
import { WINDOW_LIGHT_COLOR } from "./winter/cabin.js";
import { SUMMER_FIELD_COLORS } from "./summer-lake.js";

// Daytime colors. At other times of day, the sky tint mixes into them.
export const HARBOUR_COLORS = {
  ...MOUNTAIN_HELPER_COLORS,
  // The fields for a join next to a scene with fields (see water.js).
  ...SUMMER_FIELD_COLORS,
  // The hills across the harbour, a bit hazy over the city.
  farMountain: "#9db3ae",
  mountain: "#6c8f7e",
  // Harbour water is deeper and darker than the bay.
  lake: ["#3a7fb0", "#2f6e9e", "#265d8a"],
  lakeShine: "#9cc8e8",
  farBush: ["#28583a", "#3f7a46", "#6a9a58"],
  // The quay: the coping stones along the edge, and the paving, lighter far away.
  coping: "#ddd6c8",
  copingShade: "#8a8476",
  paving: ["#bcb3a4", "#aea596", "#a0978a"],
  pavingJoint: "#958d80",
  // The path where the people walk (see walk-path.js): smoother stones along the quay.
  walkPath: "#a39c90",
  walkPathEdge: "#7c766c",
  walkPathMark: "#bdb7ab",
  puddle: "#7f8c98",
  puddleShine: "#c8d4e0",
  pathLightPost: "#3a3e44",
  bollard: "#2e3238",
  bollardLight: "#5c626c",
  rope: "#c8a870",
  ropeShade: "#8a6e44",
  // The boats: a blue fishing boat and a red motor boat, with white cabins.
  boatBlue: "#2f6fb4",
  boatRed: "#c8423a",
  boatWhite: "#f2efe8",
  boatWhiteShade: "#c4c0b6",
  boatStripe: "#f2c23a",
  boatBottom: "#1e2a36",
  boatWindow: "#3a4a5a",
  boatRoof: "#2a3a5a",
  mast: "#5a4a3a",
  flag: "#e8423a",
  crate: "#a87a4a",
  crateLight: "#c8996a",
  crateDark: "#6a4a2a",
  lampPost: "#2e3238",
  lampGlass: "#c8d0d4",
};

// The quay's edge is at SHORE_Y, straight, like a real quay. The coping stones along the edge, in grid
// steps.
const COPING_HEIGHT = 1.5;
// A paving stone is about this wide, in meters (see sizes.js). Seen from above, its depth looks much
// shorter than its width, so a row of stones is this share of a stone's width.
const PAVING_STONE_METERS = 0.8;
const PAVING_ROW_SHARE = 0.4;

// The moored boats, right at the quay's edge. x is the stern (left end), waterY the waterline, both in
// grid steps. length is in grid steps: about 9 m and 7 m (4.3 steps per meter there, see sizes.js).
// The heights are in meters. Each one bobs on its own beat (phase).
// A rope runs from each end of the boat to a bollard on the quay.
const BOATS = [
  {
    name: "fishing boat",
    x: 52,
    waterY: 138.5,
    length: 38,
    hullColorName: "boatBlue",
    cabinFrom: 0.18,
    cabinWidth: 0.34,
    cabinMeters: 1.8,
    mastMeters: 4,
    hasLitWindows: true,
    phase: 0,
  },
  {
    name: "motor boat",
    x: 192,
    waterY: 138.5,
    length: 30,
    hullColorName: "boatRed",
    cabinFrom: 0.42,
    cabinWidth: 0.3,
    cabinMeters: 1.1,
    mastMeters: 0,
    hasLitWindows: false,
    phase: 1.7,
  },
];
// How tall a hull stands over the water, in meters.
const HULL_METERS = 1.1;
// How far a bollard stands past each end of its boat, in grid steps.
const BOLLARD_GAP = 5;

// The harbour lamp on the quay: where it stands and how tall it is.
const HARBOUR_LAMP = { x: 150, groundY: 148, meters: 4 };
// The lamp glows, so the night does not make it darker. That is why it is not in HARBOUR_COLORS.
const LAMP_LIGHT_COLOR = "#ffe6a0";

// The parts of the harbour, in the order they are drawn (see models.js). The boats move, so they are
// drawn in every frame, over the quay's edge, so their ropes reach the bollards.
export const HARBOUR_MODELS = [
  ...makeShoreForestModels(getHarbourForestColors, 4),
  ...BOATS.map((boat) => makeBoatModel(boat)),
  makeModel("crates", { left: 18, top: 146, width: 22, height: 20 }, (colors) =>
    drawCrateStack(colors, 20, 165),
  ),
  makeModel("rope coil", { left: 262, top: 154, width: 16, height: 8 }, (colors) =>
    drawRopeCoil(colors, 270, 158),
  ),
  makeHarbourLampModel(),
];

const harbourShines = makeRandomPoints(20, HORIZON_Y + 6, SHORE_Y - 4, 401);

// The quay's edge is straight.
export function getQuayTopY() {
  return SHORE_Y;
}

function getHarbourForestColors(colors) {
  return [colors.farBush, colors.farBush, colors.farBush, colors.farBush];
}

// The far forest for a join. The scene itself draws it as models.
function drawHarbourForest(colors, fromX, toX) {
  drawShoreForest(getHarbourForestColors(colors), colors.farBush[0], fromX, toX);
}

// The y of each line between 2 rows of paving stones, from the quay's edge down. Each row is one stone
// deep, so the rows get taller toward us.
function getPavingRowLines() {
  const lines = [];
  let y = SHORE_Y + COPING_HEIGHT + FINE_PIXEL;
  while (y < HEIGHT) {
    lines.push(y);
    y += Math.max(
      FINE_PIXEL * 2,
      toFinePixel(metersToSteps(PAVING_STONE_METERS, y) * PAVING_ROW_SHARE),
    );
  }
  return lines;
}
const PAVING_ROW_LINES = getPavingRowLines();

// The quay: the coping stones at the edge, then the paving with the lines between the stones.
// getTopY gives the edge at x. A join passes its own, so the edges of two scenes meet.
// The stones line up with the world x (worldOffsetX), so they go on into a join.
function drawQuay(colors, fromX = 0, toX = WIDTH, getTopY = getQuayTopY) {
  for (let x = fromX; x < toX; x += FINE_PIXEL) {
    const topY = getTopY(x);
    const pavingTopY = topY + COPING_HEIGHT + FINE_PIXEL;
    ctx.fillStyle = colors.coping;
    ctx.fillRect(x, topY, FINE_PIXEL, COPING_HEIGHT);
    ctx.fillStyle = colors.copingShade;
    ctx.fillRect(x, topY + COPING_HEIGHT, FINE_PIXEL, FINE_PIXEL);
    ctx.fillStyle = colors.paving[0];
    ctx.fillRect(x, pavingTopY, FINE_PIXEL, HEIGHT - pavingTopY);
    ctx.fillStyle = colors.paving[1];
    ctx.fillRect(x, topY + 14, FINE_PIXEL, HEIGHT);
    ctx.fillStyle = colors.paving[2];
    ctx.fillRect(x, topY + 30, FINE_PIXEL, HEIGHT);

    // The lines between the stones: one along each row, and one at the end of each stone. The stones
    // of every second row are moved by half a stone, like a real paving.
    ctx.fillStyle = colors.pavingJoint;
    const worldX = x + worldOffsetX;
    for (let row = 0; row < PAVING_ROW_LINES.length; row++) {
      const rowTopY = PAVING_ROW_LINES[row];
      if (rowTopY <= pavingTopY) {
        continue;
      }
      ctx.fillRect(x, rowTopY, FINE_PIXEL, FINE_PIXEL);
      const rowBottomY = PAVING_ROW_LINES[row + 1] ?? HEIGHT;
      const stoneLength = metersToSteps(PAVING_STONE_METERS, rowTopY);
      const shift = ((row % 2) * stoneLength) / 2;
      if (wrap(worldX + shift, stoneLength) < FINE_PIXEL) {
        ctx.fillRect(x, rowTopY, FINE_PIXEL, rowBottomY - rowTopY);
      }
    }
  }
}

// The x of the bollards of a boat: one past its stern and one past its bow.
function getBollardXs(boat) {
  return [boat.x - BOLLARD_GAP, boat.x + boat.length + BOLLARD_GAP];
}

// A short iron bollard on the coping, with a wider cap. The light comes from the left.
function drawBollard(colors, x) {
  const height = metersToSteps(0.6, SHORE_Y);
  const topY = SHORE_Y - height + FINE_PIXEL;
  ctx.fillStyle = colors.bollard;
  ctx.fillRect(x, topY, 3 * FINE_PIXEL, height);
  ctx.fillRect(x - FINE_PIXEL, topY, 5 * FINE_PIXEL, FINE_PIXEL);
  ctx.fillStyle = colors.bollardLight;
  ctx.fillRect(x, topY + FINE_PIXEL, FINE_PIXEL, height - FINE_PIXEL);
}

// Where a rope ends on a bollard: just under its cap.
function getRopeEndOnBollard(bollardX) {
  const height = metersToSteps(0.6, SHORE_Y);
  return { x: bollardX + FINE_PIXEL, y: SHORE_Y - height + 2 * FINE_PIXEL };
}

// A rope from one point to another, sagging a bit in the middle.
function drawRope(colors, from, to) {
  const steps = Math.max(1, Math.ceil(Math.abs(to.x - from.x) / FINE_PIXEL));
  ctx.fillStyle = colors.rope;
  for (let step = 0; step <= steps; step++) {
    const share = step / steps;
    const sag = Math.sin(share * Math.PI) * 1.5;
    const x = toFinePixel(from.x + (to.x - from.x) * share);
    const y = toFinePixel(from.y + (to.y - from.y) * share + sag);
    ctx.fillRect(x, y, FINE_PIXEL, FINE_PIXEL);
  }
}

// A moored boat, seen from the side, and its 2 ropes to the quay. It bobs half a fine pixel up and
// down. The stern (left) is upright, the bow (right) slopes. The cabin's windows glow at night.
function drawBoat(colors, boat, time, sky) {
  const bob = Math.sin(time * 1.2 + boat.phase) > 0 ? 0 : FINE_PIXEL;
  const waterY = boat.waterY + bob;
  const hullHeight = metersToSteps(HULL_METERS, boat.waterY);
  const deckY = waterY - hullHeight;

  for (let y = deckY; y < waterY; y += FINE_PIXEL) {
    const depth = (y - deckY) / hullHeight;
    const left = boat.x + toFinePixel(depth * 1);
    const right = boat.x + boat.length - toFinePixel(depth * 4);
    ctx.fillStyle = colors[boat.hullColorName];
    if (y === deckY) {
      ctx.fillStyle = colors.boatWhite;
    } else if (y === deckY + 2 * FINE_PIXEL) {
      ctx.fillStyle = colors.boatStripe;
    } else if (y + FINE_PIXEL >= waterY) {
      ctx.fillStyle = colors.boatBottom;
    }
    ctx.fillRect(left, y, right - left, FINE_PIXEL);
  }

  // The cabin, with its roof and its shaded right side.
  const cabinHeight = metersToSteps(boat.cabinMeters, boat.waterY);
  const cabinLeft = boat.x + toFinePixel(boat.length * boat.cabinFrom);
  const cabinWidth = toFinePixel(boat.length * boat.cabinWidth);
  const cabinTop = deckY - cabinHeight;
  ctx.fillStyle = colors.boatWhite;
  ctx.fillRect(cabinLeft, cabinTop, cabinWidth, cabinHeight);
  ctx.fillStyle = colors.boatWhiteShade;
  ctx.fillRect(cabinLeft + cabinWidth - FINE_PIXEL, cabinTop, FINE_PIXEL, cabinHeight);
  ctx.fillStyle = colors.boatRoof;
  ctx.fillRect(cabinLeft - FINE_PIXEL, cabinTop, cabinWidth + 2 * FINE_PIXEL, FINE_PIXEL);
  // The windows: 2 fine pixels wide, with a fine pixel of wall between them.
  ctx.fillStyle = colors.boatWindow;
  if (boat.hasLitWindows && sky.colors.starBrightness > 0.5) {
    ctx.fillStyle = WINDOW_LIGHT_COLOR;
  }
  const windowY = cabinTop + 2 * FINE_PIXEL;
  const windowHeight = Math.min(2 * FINE_PIXEL, cabinHeight - 3 * FINE_PIXEL);
  for (
    let x = cabinLeft + FINE_PIXEL;
    x + 2 * FINE_PIXEL < cabinLeft + cabinWidth - FINE_PIXEL;
    x += 3 * FINE_PIXEL
  ) {
    ctx.fillRect(x, windowY, 2 * FINE_PIXEL, windowHeight);
  }

  // The mast, with a small flag at the top.
  if (boat.mastMeters > 0) {
    const mastHeight = metersToSteps(boat.mastMeters, boat.waterY);
    const mastX = cabinLeft + toFinePixel(cabinWidth / 2);
    const mastTop = cabinTop - mastHeight;
    ctx.fillStyle = colors.mast;
    ctx.fillRect(mastX, mastTop, FINE_PIXEL, mastHeight);
    ctx.fillStyle = colors.flag;
    ctx.fillRect(mastX + FINE_PIXEL, mastTop, 3 * FINE_PIXEL, FINE_PIXEL);
    ctx.fillRect(mastX + FINE_PIXEL, mastTop + FINE_PIXEL, 2 * FINE_PIXEL, FINE_PIXEL);
  }

  // The ropes from the stern and the bow to the bollards.
  const [sternBollardX, bowBollardX] = getBollardXs(boat);
  drawRope(colors, { x: boat.x, y: deckY }, getRopeEndOnBollard(sternBollardX));
  drawRope(
    colors,
    { x: boat.x + boat.length - FINE_PIXEL, y: deckY },
    getRopeEndOnBollard(bowBollardX),
  );
}

// A boat moves, so it is drawn in every frame. The box takes in the mast and the ropes.
function makeBoatModel(boat) {
  const mastSteps = metersToSteps(boat.mastMeters + boat.cabinMeters + HULL_METERS, boat.waterY);
  const box = {
    left: boat.x - BOLLARD_GAP,
    top: boat.waterY - mastSteps - 1,
    width: boat.length + 2 * BOLLARD_GAP,
    height: SHORE_Y - boat.waterY + mastSteps + 1,
  };
  return makeModel(boat.name, box, drawNothing, "front", (colors, time, sky) =>
    drawBoat(colors, boat, time, sky),
  );
}

// A wooden crate, size steps on each side, with a light top, a dark side and boards across.
function drawCrate(colors, x, groundY, size) {
  const top = groundY - size;
  ctx.fillStyle = colors.crate;
  ctx.fillRect(x, top, size, size);
  ctx.fillStyle = colors.crateLight;
  ctx.fillRect(x, top, size, FINE_PIXEL);
  ctx.fillRect(x, top, FINE_PIXEL, size);
  ctx.fillStyle = colors.crateDark;
  ctx.fillRect(x + size - FINE_PIXEL, top, FINE_PIXEL, size);
  ctx.fillRect(x, groundY - FINE_PIXEL, size, FINE_PIXEL);
  ctx.fillRect(x + FINE_PIXEL, top + toFinePixel(size / 2), size - 2 * FINE_PIXEL, FINE_PIXEL);
}

// 3 crates of 1 m: 2 at the bottom and one on top. The joins use it too (see join-trees.js).
export function drawCrateStack(colors, x, groundY) {
  const size = metersToSteps(1, groundY);
  drawCrate(colors, x, groundY, size);
  drawCrate(colors, x + size, groundY, size);
  drawCrate(colors, x + toFinePixel(size / 2), groundY - size, size);
}

// A coil of rope lying on the quay: 3 flat rings, the outer one in shade at the front.
function drawRopeCoil(colors, centerX, centerY) {
  for (let ring = 3; ring >= 1; ring--) {
    const radiusX = ring * 2;
    const radiusY = ring;
    for (let angle = 0; angle < 2 * Math.PI; angle += 0.15) {
      const x = toFinePixel(centerX + Math.cos(angle) * radiusX);
      const y = toFinePixel(centerY + Math.sin(angle) * radiusY);
      ctx.fillStyle = colors.rope;
      if (ring === 3 && Math.sin(angle) > 0) {
        ctx.fillStyle = colors.ropeShade;
      }
      ctx.fillRect(x, y, FINE_PIXEL, FINE_PIXEL);
    }
  }
}

// The harbour lamp: a dark post with a lantern on top. The lantern glows at night, with a soft light
// around it, so it is drawn in every frame.
function getHarbourLampTop() {
  return HARBOUR_LAMP.groundY - metersToSteps(HARBOUR_LAMP.meters, HARBOUR_LAMP.groundY);
}

function drawHarbourLampPost(colors) {
  const topY = getHarbourLampTop();
  ctx.fillStyle = colors.lampPost;
  ctx.fillRect(HARBOUR_LAMP.x, topY, FINE_PIXEL * 2, HARBOUR_LAMP.groundY - topY);
  ctx.fillRect(
    HARBOUR_LAMP.x - FINE_PIXEL,
    HARBOUR_LAMP.groundY - FINE_PIXEL * 2,
    FINE_PIXEL * 4,
    FINE_PIXEL * 2,
  );
  // The lantern's frame: a roof and a base around the glass.
  ctx.fillRect(HARBOUR_LAMP.x - FINE_PIXEL * 2, topY - FINE_PIXEL * 6, FINE_PIXEL * 6, FINE_PIXEL);
  ctx.fillRect(HARBOUR_LAMP.x - FINE_PIXEL, topY - FINE_PIXEL * 7, FINE_PIXEL * 4, FINE_PIXEL);
  ctx.fillRect(HARBOUR_LAMP.x - FINE_PIXEL * 2, topY - FINE_PIXEL, FINE_PIXEL * 6, FINE_PIXEL);
}

function drawHarbourLampGlass(colors, time, sky) {
  const topY = getHarbourLampTop();
  const darkness = sky.colors.starBrightness;
  ctx.fillStyle = colors.lampGlass;
  if (darkness > 0.5) {
    ctx.fillStyle = LAMP_LIGHT_COLOR;
  }
  ctx.fillRect(HARBOUR_LAMP.x - FINE_PIXEL, topY - FINE_PIXEL * 5, FINE_PIXEL * 4, FINE_PIXEL * 4);
  if (darkness > 0.5) {
    ctx.globalAlpha = 0.18 * darkness;
    ctx.fillStyle = LAMP_LIGHT_COLOR;
    drawCircle(HARBOUR_LAMP.x + FINE_PIXEL, topY - FINE_PIXEL * 3, 6);
    ctx.globalAlpha = 1;
  }
}

function makeHarbourLampModel() {
  const topY = getHarbourLampTop() - FINE_PIXEL * 7;
  const box = {
    left: HARBOUR_LAMP.x - 2,
    top: topY,
    width: 5,
    height: HARBOUR_LAMP.groundY - topY,
  };
  return makeModel("harbour lamp", box, drawHarbourLampPost, "front", drawHarbourLampGlass);
}

// The water and the quay, without the details, for the strip between two scenes (see joins.js).
// getGroundTopY gives the quay's edge.
export function drawHarbourBase(colors, time, fromX, toX, getGroundTopY) {
  drawWaterDownToBottom(colors.lake, SHORE_Y + 6, fromX, toX);
  drawQuay(colors, fromX, toX, getGroundTopY);
  drawWalkPath(colors, false, fromX, toX);
}

// The hills, the far forest and the skyline, for the strip between two scenes (see joins.js).
// getHeightShare makes the hills sink into the sea, in the join next to the beach.
export function drawHarbourFarLand(colors, fromX, toX, getHeightShare) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, null, colors, fromX, toX, getHeightShare);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, null, colors, fromX, toX, getHeightShare);
  drawHarbourForest(colors, fromX, toX);
  drawSkyline(colors, fromX, toX, getHeightShare);
}

// Everything in the harbour that does not move.
function drawHarbourLand(colors) {
  drawMountains(FAR_MOUNTAINS, colors.farMountain, null, colors);
  drawMountains(NEAR_MOUNTAINS, colors.mountain, null, colors);
  drawModels(HARBOUR_MODELS, colors, "far");
  // A big city has buildings in front of its far forest (see skyline.js).
  drawSkyline(colors);
  drawShoreLine(colors.farBush[0]);
  drawQuay(colors);
  BOATS.forEach((boat) => getBollardXs(boat).forEach((x) => drawBollard(colors, x)));
  drawWalkPath(colors, false);
}

export function drawHarbour(colors, time, sky) {
  // The water moves, so it is drawn in every frame. The land covers its top and bottom edges.
  drawLake(colors.lake, colors.lakeShine, harbourShines, time, sky, SHORE_Y + 6);
  drawCached("harbour", colors, (dayColors) => drawHarbourLand(dayColors));
  // The cloud shadows lie on the ground, so the trees and houses in front cover them.
  drawCloudShadows(sky, time, WIDTH);
  drawCached("harbour-trees", colors, (dayColors) =>
    drawModels(HARBOUR_MODELS, dayColors, "front"),
  );
  // The boats bob and the lamp glows, so they are drawn in every frame.
  drawModelsEachFrame(HARBOUR_MODELS, colors, time, sky, "front");
  drawGulls(time, sky);
  drawPickedModel(HARBOUR_MODELS, colors, time, sky);
}
