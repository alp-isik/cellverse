// The far fields: rows of fields from the horizon down, with hedges and their trees between the rows,
// a gravel road and straw bales on the near field, and farms along the hedges (how a farm looks at the
// place is in places/farms.js). The scenes with no water, or a river, show them (see water.js),
// and the joins carry them on from one scene to the next.

import {
  FINE_PIXEL,
  HORIZON_Y,
  SHORE_Y,
  WORLD_HEIGHT,
  ctx,
  toFinePixel,
  worldOffsetX,
} from "./canvas.js";
import { mixColors } from "./colors.js";
import { pseudoRandom } from "./math.js";
import { drawCircle } from "./shapes.js";
import { getStepsPerMeter, metersToSteps } from "./sizes.js";
import { drawBush } from "./trees.js";
import { drawFarmBuildings, getFarmSizeName, getFarmWidth } from "../places/farms.js";

// The gravel road in the fields (see drawRoad). A season can give the road its own color, and a
// season with snow puts snow on the farm roofs with farmRoofSnow (see places/farms.js).
export const ROAD_COLORS = {
  farRoad: "#c4b08a",
};

// The fields follow the scale of sizes.js. The ground at SHORE_Y is about NEAR_GROUND_METERS
// away, and a thing twice as far away stands half as far below the horizon. So the ground from y 111
// down to the shore is only about 150 m deep: one big field. Further away, the rows of fields get
// thinner and thinner toward the horizon.
const NEAR_GROUND_METERS = 60;
// A hedge between two rows of fields every this many meters away from us, and the width of a field.
const FIELD_DEPTH_METERS = 150;
const FIELD_WIDTH_METERS = 200;
// The trees in the hedges are about this tall, and one stands about every this many meters.
const HEDGE_TREE_METERS = 7;
const HEDGE_TREE_SPACING_METERS = 40;
// The haze grows with the distance: full at HAZE_METERS, where the far rows are mixed this much.
const FIELD_HAZE = 0.5;
const HAZE_METERS = 2500;

function getGroundYAt(meters) {
  return HORIZON_Y + ((SHORE_Y - HORIZON_Y) * NEAR_GROUND_METERS) / meters;
}

function getMetersAt(groundY) {
  return ((SHORE_Y - HORIZON_Y) * NEAR_GROUND_METERS) / (groundY - HORIZON_Y);
}

// The rows of fields, far first: { topY, bottomY } on the fine grid. The hedges stand at the tops.
// Rows that would be thinner than a fine pixel melt into the haze line at the horizon. The nearest row
// goes on down to the bottom edge, and the clip ends it.
function makeFieldRows() {
  const tops = [];
  for (let row = 1; ; row++) {
    const topY = toFinePixel(getGroundYAt(NEAR_GROUND_METERS + row * FIELD_DEPTH_METERS));
    if (topY <= HORIZON_Y + FINE_PIXEL || tops.includes(topY)) {
      break;
    }
    tops.unshift(topY);
  }
  tops.unshift(HORIZON_Y);
  return tops.map((topY, i) => {
    let bottomY = WORLD_HEIGHT;
    if (i + 1 < tops.length) {
      bottomY = tops[i + 1];
    }
    return { topY, bottomY };
  });
}

const FIELD_ROWS = makeFieldRows();
// The number of rows of fields, the haze line at the horizon included.
export const FIELD_ROW_COUNT = FIELD_ROWS.length;

// The fields from the horizon down to getBottomY(x), from fromX to toX: rows of fields in the
// colors of the season (colors.farFields), and hedges between them (colors.hedge) with trees in them,
// lit from the left (colors.hedgeLight). The nearest row is one big field with furrows
// (colors.farFieldStripes). Where water lies between the fields and the ground in front
// (getGroundTopY), a slim dark bank edges the fields. The fields stand on the world x, so they go on
// across a join without a break. A scene without field colors draws none.
export function drawFarFields(colors, fromX, toX, getBottomY, getGroundTopY) {
  if (colors.farFields === undefined) {
    return;
  }
  const nearRowNumber = FIELD_ROWS.length - 1;
  const fieldsClip = makeFieldsClip(fromX, toX, getBottomY);
  ctx.save();
  ctx.clip(fieldsClip);
  FIELD_ROWS.forEach((row, rowNumber) => {
    if (rowNumber === nearRowNumber) {
      drawNearField(colors, row, fromX, toX);
    } else {
      drawFieldRow(colors, rowNumber, row, fromX, toX);
    }
  });
  ctx.restore();
  // Each row's hedge and farms, far to near, so the trees of a nearer hedge stand in front of the
  // farms behind them. The farms stand up out of the fields, so they are drawn outside the clip: a near
  // barn can reach above the horizon.
  FIELD_ROWS.forEach((row, rowNumber) => {
    const farms = getFarms(rowNumber, fromX, toX, getBottomY);
    ctx.save();
    ctx.clip(fieldsClip);
    drawHedge(colors, rowNumber, row.topY, fromX, toX, farms);
    if (rowNumber === nearRowNumber) {
      drawRoad(colors, row.topY, fromX, toX);
      drawStrawBales(colors, fromX, toX);
    }
    ctx.restore();
    drawFarms(colors, rowNumber, farms);
  });
  // The bank comes last, over the hedges, the road and the bales. A farm stands above its hedge, so it
  // never reaches down to the bank.
  drawBank(colors.hedge, fromX, toX, getBottomY, getGroundTopY);
}

// The bank at the foot of the fields, where water lies in front of them.
function drawBank(bankColor, fromX, toX, getBottomY, getGroundTopY) {
  ctx.fillStyle = bankColor;
  for (let x = toFinePixel(fromX); x < toX; x += FINE_PIXEL) {
    const bottomY = getBottomY(x);
    if (bottomY > HORIZON_Y + 1 && getGroundTopY(x) - bottomY > 1) {
      ctx.fillRect(x, bottomY - FINE_PIXEL, FINE_PIXEL, FINE_PIXEL);
    }
  }
}

// The shape of the fields, from the horizon down to getBottomY, to clip the drawing to. It is made
// once and used for each row. It is one box for each fine column: a slanted line would cut fine pixels
// in half, and those get a mixed color that is not the same in every run.
function makeFieldsClip(fromX, toX, getBottomY) {
  const path = new Path2D();
  for (let x = fromX; x < toX; x += FINE_PIXEL) {
    path.rect(x, HORIZON_Y, FINE_PIXEL, getBottomY(x) - HORIZON_Y);
  }
  return path;
}

// How much a row at topY is mixed toward the haze at the horizon.
function getHaze(topY) {
  if (topY <= HORIZON_Y) {
    return FIELD_HAZE;
  }
  return FIELD_HAZE * Math.min(1, getMetersAt(topY) / HAZE_METERS);
}

// Which field of a row stands at a world x. A slow wave makes the fields of a row a bit wider or
// narrower, so they do not look like a grid.
function getFieldAt(rowNumber, fieldWidth, worldX) {
  const wave = 0.25 * Math.sin(worldX * 0.04 + rowNumber * 1.7);
  return Math.floor((worldX + rowNumber * 37) / fieldWidth + wave);
}

// One row of far fields. Each field is one run of fine columns with the same field. The haze line at
// the horizon has no fields of its own size, so it uses the size of the row below it.
function drawFieldRow(colors, rowNumber, row, fromX, toX) {
  const fieldWidth = Math.max(4, FIELD_WIDTH_METERS * getStepsPerMeter(row.bottomY));
  const haze = getHaze(row.topY);
  const startX = toFinePixel(fromX) - FINE_PIXEL;
  let runStartX = startX;
  let runField = getFieldAt(rowNumber, fieldWidth, runStartX + worldOffsetX);
  for (let x = startX + FINE_PIXEL; x <= toX + FINE_PIXEL; x += FINE_PIXEL) {
    const field = getFieldAt(rowNumber, fieldWidth, x + worldOffsetX);
    if (field !== runField || x > toX) {
      drawField(colors, rowNumber, runField, runStartX, x, row, haze);
      runStartX = x;
      runField = field;
    }
  }
}

// One far field: its color, and a hedge along its left edge when the row is deep enough to show it.
// Far rows are too thin for furrows.
function drawField(colors, rowNumber, field, fromX, toX, row, haze) {
  const look = Math.floor(pseudoRandom(field, 66 + rowNumber) * colors.farFields.length);
  ctx.fillStyle = mixColors(colors.farFields[look], colors.farFieldHaze, haze);
  ctx.fillRect(fromX, row.topY, toX - fromX, row.bottomY - row.topY);
  if (row.bottomY - row.topY >= 1.5 && pseudoRandom(field, 80 + rowNumber) < 0.7) {
    ctx.fillStyle = mixColors(colors.hedge, colors.farFieldHaze, haze);
    ctx.fillRect(fromX, row.topY, FINE_PIXEL, row.bottomY - row.topY);
  }
}

// How far apart the furrows of the near field are, in meters.
const FURROW_METERS = 12;

// The near field: one big field in the first look of the season (colors.farFields[0]), with furrows
// across it that get closer together further away.
function drawNearField(colors, row, fromX, toX) {
  ctx.fillStyle = colors.farFields[0];
  ctx.fillRect(fromX, row.topY, toX - fromX, row.bottomY - row.topY);
  ctx.fillStyle = colors.farFieldStripes[0];
  const farMeters = getMetersAt(row.topY);
  for (let meters = NEAR_GROUND_METERS; meters < farMeters; meters += FURROW_METERS) {
    ctx.fillRect(fromX, toFinePixel(getGroundYAt(meters)), toX - fromX, FINE_PIXEL);
  }
}

// The hedge on the far edge of a row: a slim dark line, with round trees in it now and then, as big as
// the scale makes them at that distance (see sizes.js), but none in a farm. The first row is the haze
// line at the horizon.
function drawHedge(colors, rowNumber, topY, fromX, toX, farms) {
  if (rowNumber === 0) {
    return;
  }
  const haze = getHaze(topY);
  const hedgeColors = [
    colors.hedge,
    mixColors(colors.hedge, colors.hedgeLight, 0.5),
    colors.hedgeLight,
  ];
  const bushColors = hedgeColors.map((color) => mixColors(color, colors.farFieldHaze, haze));
  ctx.fillStyle = bushColors[0];
  ctx.fillRect(fromX, topY, toX - fromX, FINE_PIXEL);

  const trees = getHedgeTrees(rowNumber, fromX, toX, farms);
  trees.xs.forEach((x) => drawBush(x, topY + FINE_PIXEL, trees.radius, bushColors));
}

// The trees in the hedge of a row, from fromX to toX: { radius, xs }, the x of the middle of each.
// A row too far away to show a tree has none. No tree stands in one of the farms (see getFarms): a
// farm drawn over the foot of a tree looks like it stands on the tree.
export function getHedgeTrees(rowNumber, fromX, toX, farms) {
  const topY = FIELD_ROWS[rowNumber].topY;
  const treeHeight = metersToSteps(HEDGE_TREE_METERS, topY);
  if (rowNumber === 0 || treeHeight < 1.5) {
    return { radius: 0, xs: [] };
  }
  // The chance of a tree at each grid step, so that one stands about every HEDGE_TREE_SPACING_METERS.
  const treeChance = 1 / (HEDGE_TREE_SPACING_METERS * getStepsPerMeter(topY));
  const radius = treeHeight / 2;
  const xs = [];
  for (let x = Math.floor(fromX - radius); x < toX + radius; x += 1) {
    const isInFarm = farms.some(
      (farm) => x + radius > farm.treeX - farm.treeRadius && x - radius < farm.rightX,
    );
    if (pseudoRandom(x + worldOffsetX, 90 + rowNumber) < treeChance && !isInFarm) {
      xs.push(x);
    }
  }
  return { radius, xs };
}

// The gravel road along the far edge of the near field, just in front of the hedge. It is about 5 m
// wide, but seen so flat from here that it is a slim line.
const ROAD_METERS = 5;

function drawRoad(colors, hedgeY, fromX, toX) {
  const farMeters = getMetersAt(hedgeY + FINE_PIXEL);
  const nearY = toFinePixel(getGroundYAt(farMeters - ROAD_METERS));
  ctx.fillStyle = colors.farRoad;
  ctx.fillRect(fromX, hedgeY + FINE_PIXEL, toX - fromX, Math.max(FINE_PIXEL, nearY - hedgeY));
}

// A farm stands about every FARM_SPACING_METERS along a hedge, with a yard tree of about
// FARM_TREE_METERS beside it on the left. How the farm looks at the place is in places/farms.js.
const FARM_SPACING_METERS = 350;
const FARM_TREE_METERS = 9;

// The farms along the hedge of a row (see getFarms), each with its yard tree.
function drawFarms(colors, rowNumber, farms) {
  const hedgeY = FIELD_ROWS[rowNumber].topY;
  const groundY = hedgeY + FINE_PIXEL;
  const haze = getHaze(hedgeY);
  const hedgeColors = [
    colors.hedge,
    mixColors(colors.hedge, colors.hedgeLight, 0.5),
    colors.hedgeLight,
  ];
  const treeColors = hedgeColors.map((color) => mixColors(color, colors.farFieldHaze, haze));
  farms.forEach((farm) => {
    if (farm.treeRadius >= 1) {
      drawBush(farm.treeX, groundY, farm.treeRadius, treeColors);
    }
    drawFarmBuildings(colors, haze, farm.worldX, farm.leftX, groundY, farm.sizeName);
  });
}

// The farms along the hedge of a row, from fromX to toX: { leftX, rightX, worldX, sizeName, treeX,
// treeRadius } for each. leftX and rightX are the ends of the buildings, treeX the middle of the yard
// tree, which stands beside the house, so the house does not cut it in half. They stand on the world x, so they stay in place across a join. A farm stands only where its
// hedge is on land: in a join, the water edge (getBottomY) can come up above the hedge.
export function getFarms(rowNumber, fromX, toX, getBottomY) {
  const hedgeY = FIELD_ROWS[rowNumber].topY;
  const stepsPerMeter = getStepsPerMeter(hedgeY);
  const sizeName = getFarmSizeName(stepsPerMeter);
  if (rowNumber === 0 || sizeName === null) {
    return [];
  }
  const farmChance = 1 / (FARM_SPACING_METERS * stepsPerMeter);
  const farmWidth = getFarmWidth(sizeName);
  const groundY = hedgeY + FINE_PIXEL;
  const treeRadius = toFinePixel((FARM_TREE_METERS / 2) * stepsPerMeter);
  const farms = [];
  for (let x = Math.floor(fromX - farmWidth); x < toX + farmWidth; x += 1) {
    const worldX = x + worldOffsetX;
    if (pseudoRandom(worldX, 110 + rowNumber) >= farmChance) {
      continue;
    }
    if (getBottomY(x) < groundY + 1 || getBottomY(x + farmWidth) < groundY + 1) {
      continue;
    }
    farms.push({
      leftX: x,
      rightX: x + farmWidth,
      worldX,
      sizeName,
      treeX: x - treeRadius,
      treeRadius,
    });
  }
  return farms;
}

// Round straw bales lie on the near field after the harvest, in summer and autumn: the seasons whose
// colors have strawBale (shade, middle and light). A bale is about 1.5 m across. They lie in a few
// rows across the field, about one every BALE_SPACING_METERS in a row.
const BALE_METERS = 1.5;
const BALE_SPACING_METERS = 25;
const BALE_ROW_METERS = [80, 95, 115, 140, 170];

function drawStrawBales(colors, fromX, toX) {
  if (colors.strawBale === undefined) {
    return;
  }
  const [shade, middle, light] = colors.strawBale;
  BALE_ROW_METERS.forEach((meters, baleRow) => {
    const groundY = toFinePixel(getGroundYAt(meters));
    const stepsPerMeter = getStepsPerMeter(groundY);
    const radius = Math.max(FINE_PIXEL, toFinePixel((BALE_METERS / 2) * stepsPerMeter));
    const baleChance = 1 / (BALE_SPACING_METERS * stepsPerMeter);
    for (let x = Math.floor(fromX - radius); x < toX + radius; x += 1) {
      if (pseudoRandom(x + worldOffsetX, 120 + baleRow) >= baleChance) {
        continue;
      }
      // The bale in shade, the lit part moved up and left, and a light spot where the sun hits it.
      ctx.fillStyle = shade;
      drawCircle(x, groundY - radius, radius);
      ctx.fillStyle = middle;
      drawCircle(x - FINE_PIXEL, groundY - radius - FINE_PIXEL, radius - FINE_PIXEL);
      ctx.fillStyle = light;
      ctx.fillRect(
        x - toFinePixel(radius / 2),
        groundY - toFinePixel(radius * 1.5),
        FINE_PIXEL,
        FINE_PIXEL,
      );
    }
  });
}

// The color of the far fields at the horizon, in the haze: the far forest stands on it where there is
// no shore (see getFarShoreColor in water.js).
export function getHazyFieldColor(colors) {
  return mixColors(colors.farFields[1], colors.farFieldHaze, FIELD_HAZE);
}
