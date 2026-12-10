// The pictures of the skyline buildings: one letter per fine pixel (half a grid step), like the
// landmarks (see skyline.js). Each kind of building has a function that makes its picture from
// the options of its style (see building-styles.js). The light comes from the left, so the left edge of
// a wall is lit and the right edge is in the shade.
// The letters are roles, not colors. Each building gets its own colors for them (getBuildingPalette in
// skyline.js):
//   W wall, L lit wall (left edge), S wall in the shade (right edge), V a wooden board line
//   T trim: white frames, ledges, corner boards, balcony slabs
//   R roof, Q lit roof (left side), K dark roof (the ridge, the right side)
//   w window, l window that glows at night, D dark: doors, shadows, foundations
//   B balcony rail, G shutter, C chimney pot, M metal: antennas, cables, water tanks
//   N a light that glows at night: a neon sign or a red light on top of a mast
//   . empty
// random(seed) gives a number from 0 to 1 that is the same for this building in every frame. Each
// call in this file uses its own seed (from 120 up). isLit(x, y) tells if the window at x, y glows at
// night.

// Makes an empty picture: rows of "." cells.
function makeGrid(width, height) {
  const grid = [];
  for (let y = 0; y < height; y++) {
    grid.push(new Array(width).fill("."));
  }
  return grid;
}

// Fills a box of cells with one letter. The part outside the picture is left out.
function fillCells(grid, x, y, width, height, letter) {
  for (let row = y; row < y + height; row++) {
    if (row < 0 || row >= grid.length) {
      continue;
    }
    for (let column = x; column < x + width; column++) {
      if (column >= 0 && column < grid[row].length) {
        grid[row][column] = letter;
      }
    }
  }
}

// A whole number from min to max, both included.
function pickWhole(min, max, chance) {
  return min + Math.floor(chance * (max - min + 1));
}

// An even number from min to max, so a building has a middle between 2 cells.
function pickEven(min, max, chance) {
  return 2 * pickWhole(Math.ceil(min / 2), Math.floor(max / 2), chance);
}

// A window cell: "l" if it glows at night, else "w".
function getWindowLetter(isLit, x, y) {
  if (isLit(x, y)) {
    return "l";
  }
  return "w";
}

// The x of each window in a row: count windows, stepSize apart, in the middle of the cells from
// fromX to toX. windowWidth is the width of one window.
function getWindowColumns(fromX, toX, stepSize, windowWidth) {
  const space = toX - fromX + 1;
  if (space < windowWidth) {
    return [];
  }
  const count = Math.floor((space - windowWidth) / stepSize) + 1;
  const usedSpace = (count - 1) * stepSize + windowWidth;
  const firstX = fromX + Math.floor((space - usedSpace) / 2);
  const columns = [];
  for (let i = 0; i < count; i++) {
    columns.push(firstX + i * stepSize);
  }
  return columns;
}

// A wall from fromX to toX, from y down height rows: lit on the left, in the shade on the right.
function drawWall(grid, fromX, toX, y, height) {
  fillCells(grid, fromX, y, toX - fromX + 1, height, "W");
  fillCells(grid, fromX, y, 1, height, "L");
  fillCells(grid, toX, y, 1, height, "S");
}

// A roof in rows that get wider to the bottom, like a hip roof seen from the side. insets holds how
// far each row stays in from the sides, top row first.
function drawSteppedRoof(grid, width, y, insets) {
  insets.forEach((inset, row) => {
    fillCells(grid, inset, y + row, width - 2 * inset, 1, "R");
    fillCells(grid, inset, y + row, 1, 1, "Q");
    fillCells(grid, width - 1 - inset, y + row, 1, 1, "K");
  });
}

// A chimney with 2 pots on top, 3 cells wide, at x. Its top is at y.
function drawChimney(grid, x, y) {
  fillCells(grid, x, y, 1, 1, "C");
  fillCells(grid, x + 2, y, 1, 1, "C");
  fillCells(grid, x, y + 1, 3, 1, "D");
}

// A shop floor: a ledge on top, then wide shop windows that glow at night, over a dark row.
function drawShopFloor(grid, fromX, toX, y) {
  fillCells(grid, fromX, y, toX - fromX + 1, 1, "T");
  for (const x of getWindowColumns(fromX + 1, toX - 1, 4, 2)) {
    fillCells(grid, x, y + 1, 2, 2, "l");
    fillCells(grid, x, y + 3, 2, 1, "D");
  }
}

// A wooden house, like in Norway and on Bryggen in Bergen: wooden boards, white corner boards and
// white window frames. The gable faces the water (a pointed top), or the roof shows its long side.
// options: widths and floors as [min, max], frontGableShare (how many houses show their gable) and
// boards (true for board lines).
function makeWoodenHouse(random, isLit, options) {
  const width = pickEven(options.widths[0], options.widths[1], random(120));
  const floors = pickWhole(options.floors[0], options.floors[1], random(121));
  const hasFrontGable = random(122) < options.frontGableShare;
  const floorHeight = 5;
  let roofHeight = 5;
  if (hasFrontGable) {
    roofHeight = width / 2;
  }
  const bodyTop = roofHeight;
  const bodyHeight = floors * floorHeight + 1;
  const grid = makeGrid(width, roofHeight + bodyHeight);

  // The walls, from x 1 to width - 2, so the roof stands out 1 cell on each side.
  drawWall(grid, 1, width - 2, bodyTop, bodyHeight);
  if (options.boards) {
    for (let x = 3; x < width - 3; x += 2) {
      fillCells(grid, x, bodyTop, 1, bodyHeight, "V");
    }
  }
  fillCells(grid, 1, bodyTop, 1, bodyHeight, "T");
  fillCells(grid, width - 2, bodyTop, 1, bodyHeight, "T");
  fillCells(grid, 2, bodyTop + bodyHeight - 1, width - 4, 1, "D");

  if (hasFrontGable) {
    // The gable: a triangle of wall with the roof edges around it, and a small window at the top.
    for (let row = 0; row < roofHeight; row++) {
      const left = roofHeight - 1 - row;
      const right = width - 1 - left;
      fillCells(grid, left, row, right - left + 1, 1, "W");
      if (options.boards && row > 1) {
        for (let x = 3; x < right; x += 2) {
          if (x > left) {
            fillCells(grid, x, row, 1, 1, "V");
          }
        }
      }
      fillCells(grid, left, row, 1, 1, "Q");
      fillCells(grid, right, row, 1, 1, "K");
    }
    if (roofHeight >= 6) {
      const middleX = width / 2 - 1;
      fillCells(grid, middleX, roofHeight - 4, 2, 1, "T");
      fillCells(grid, middleX, roofHeight - 3, 1, 2, getWindowLetter(isLit, middleX, 0));
      fillCells(grid, middleX + 1, roofHeight - 3, 1, 2, getWindowLetter(isLit, middleX + 1, 0));
    }
  } else {
    // The long side of the roof, with a chimney.
    drawSteppedRoof(grid, width, 2, [2, 1, 0]);
    fillCells(grid, 2, 2, width - 4, 1, "K");
    const chimneyX = Math.floor(width * 0.65);
    fillCells(grid, chimneyX, 0, 2, 2, "D");
  }

  // The windows: glass 1 cell wide and 2 high, in a white frame, one row of them on each floor.
  for (let floor = 0; floor < floors; floor++) {
    const frameY = bodyTop + floor * floorHeight + 1;
    for (const x of getWindowColumns(2, width - 3, 4, 3)) {
      fillCells(grid, x, frameY, 3, 4, "T");
      fillCells(grid, x + 1, frameY + 1, 1, 2, getWindowLetter(isLit, x, frameY));
    }
  }
  return grid;
}

// A stone block of flats, like in Paris, Rome or Oslo: rows of tall windows, a ledge on top (a
// cornice), and a roof. options: widths and floors as [min, max], roof ("mansard": the steep grey Paris
// roof with small windows in it, "hip": a roof that slopes on all sides, "flat"), balconies (iron
// balconies on the 2nd and the top floor), shutters, shops (a shop floor at the bottom) and chimneys.
function makeStoneBlock(random, isLit, options) {
  const width = pickEven(options.widths[0], options.widths[1], random(130));
  const floors = pickWhole(options.floors[0], options.floors[1], random(131));
  const floorHeight = 3;
  let roofHeight = 0;
  if (options.roof === "mansard") {
    roofHeight = 6;
  } else if (options.roof === "hip") {
    roofHeight = 5;
  } else if (random(132) < 0.4) {
    // A flat roof, with a small room for the stairs on top.
    roofHeight = 2;
  }
  const corniceY = roofHeight;
  const bodyTop = corniceY + 1;
  let shopHeight = 0;
  if (options.shops) {
    shopHeight = 4;
  }
  const bodyHeight = floors * floorHeight + shopHeight;
  const grid = makeGrid(width, bodyTop + bodyHeight);

  drawWall(grid, 1, width - 2, bodyTop, bodyHeight);
  fillCells(grid, 0, corniceY, width, 1, "T");

  // The windows. With shutters, each window needs room for a shutter on each side.
  let windowStep = 3;
  let windowFromX = 2;
  if (options.shutters) {
    windowStep = 4;
    windowFromX = 3;
  }
  const windowColumns = getWindowColumns(windowFromX, width - 1 - windowFromX, windowStep, 1);
  for (let floor = 0; floor < floors; floor++) {
    const glassY = bodyTop + floor * floorHeight + 1;
    for (const x of windowColumns) {
      fillCells(grid, x, glassY, 1, 2, getWindowLetter(isLit, x, glassY));
      if (options.shutters) {
        fillCells(grid, x - 1, glassY, 1, 2, "G");
        fillCells(grid, x + 1, glassY, 1, 2, "G");
      }
    }
    // A balcony rail across the lower half of the windows, on the 2nd floor from the bottom of the
    // flats and on the top floor.
    const isBalconyFloor = floor === 0 || floor === floors - 2;
    if (options.balconies && isBalconyFloor && floors >= 3) {
      fillCells(grid, 2, glassY + 1, width - 4, 1, "B");
    }
  }
  if (options.shops) {
    drawShopFloor(grid, 1, width - 2, bodyTop + floors * floorHeight);
  }

  if (options.roof === "mansard") {
    // A steep roof with a flat top, small windows (dormers) and chimneys on top.
    fillCells(grid, 2, 2, width - 4, 1, "K");
    drawSteppedRoof(grid, width, 3, [1, 1, 1]);
    for (const x of windowColumns.filter((x, i) => i % 2 === 0)) {
      fillCells(grid, x - 1, 2, 3, 3, "T");
      fillCells(grid, x, 3, 1, 2, getWindowLetter(isLit, x, 3));
    }
    drawChimney(grid, 2 + Math.floor(random(133) * 3), 0);
    drawChimney(grid, width - 6 + Math.floor(random(134) * 2), 0);
  } else if (options.roof === "hip") {
    drawSteppedRoof(grid, width, 2, [4, 2, 0]);
    if (options.chimneys) {
      fillCells(grid, 3 + Math.floor(random(135) * (width - 8)), 0, 2, 2, "D");
    }
  } else if (roofHeight > 0) {
    const roomX = 2 + Math.floor(random(136) * (width - 7));
    drawWall(grid, roomX, roomX + 3, 0, 2);
  }
  return grid;
}

// A block of flats with balconies, like in Turkey, Japan or Eastern Europe: wide windows, and stacks of
// balconies with a slab and a rail. options: widths and floors as [min, max], roof ("hip", "flat" or
// "mixed": hip for hipRoofShare of the blocks), hipRoofShare, balconyShare (how many window columns
// have balconies) and shops.
function makeApartmentBlock(random, isLit, options) {
  const width = pickEven(options.widths[0], options.widths[1], random(140));
  const floors = pickWhole(options.floors[0], options.floors[1], random(141));
  let hasHipRoof = options.roof === "hip";
  if (options.roof === "mixed") {
    hasHipRoof = random(142) < options.hipRoofShare;
  }
  const floorHeight = 3;
  // A hip roof, or a flat roof with water tanks on top.
  const roofHeight = 3;
  const bodyTop = roofHeight;
  let shopHeight = 0;
  if (options.shops) {
    shopHeight = 4;
  }
  const bodyHeight = floors * floorHeight + 1 + shopHeight;
  const grid = makeGrid(width, bodyTop + bodyHeight);

  drawWall(grid, 1, width - 2, bodyTop, bodyHeight);
  const windowColumns = getWindowColumns(3, width - 4, 4, 2);
  // Each window column has balconies on every floor, or none, like a real block.
  const hasBalcony = windowColumns.map((x) => random(143 + x) < options.balconyShare);
  for (let floor = 0; floor < floors; floor++) {
    const glassY = bodyTop + floor * floorHeight + 1;
    windowColumns.forEach((x, i) => {
      fillCells(grid, x, glassY, 1, 2, getWindowLetter(isLit, x, glassY));
      fillCells(grid, x + 1, glassY, 1, 2, getWindowLetter(isLit, x + 1, glassY));
      if (hasBalcony[i]) {
        fillCells(grid, x - 1, glassY + 1, 4, 1, "B");
        fillCells(grid, x - 1, glassY + 2, 4, 1, "T");
      }
    });
  }
  if (options.shops) {
    drawShopFloor(grid, 1, width - 2, bodyTop + floors * floorHeight + 1);
  }

  if (hasHipRoof) {
    drawSteppedRoof(grid, width, 0, [4, 2, 0]);
  } else {
    fillCells(grid, 1, bodyTop, width - 2, 1, "T");
    const tankX = 2 + Math.floor(random(170) * (width - 6));
    fillCells(grid, tankX, 1, 3, 2, "M");
    fillCells(grid, width - 4, 0, 1, 3, "M");
  }
  return grid;
}

// A tower of glass: rows of windows, one floor in 2 rows, with dark lines between the floors. Offices
// glow at night in groups. options: widths and heights as [min, max], and neon (true for a lit sign on
// the side, like in Tokyo).
function makeGlassTower(random, isLit, options) {
  const width = pickEven(options.widths[0], options.widths[1], random(200));
  const height = pickEven(options.heights[0], options.heights[1], random(201));
  const grid = makeGrid(width, height);
  const crownChance = random(202);
  let topY = 0;
  if (crownChance < 0.3) {
    // A mast on top, with a red light on its tip.
    topY = 6;
    fillCells(grid, width / 2 - 1, 1, 1, 5, "M");
    fillCells(grid, width / 2 - 1, 0, 1, 1, "N");
  }

  // The tower, in parts: with a setback, the top part is narrower.
  let setbackY = topY;
  if (crownChance >= 0.3 && crownChance < 0.65) {
    setbackY = topY + Math.round(height * 0.3);
    setbackY -= setbackY % 2;
    drawGlassFloors(grid, 2, width - 3, topY, setbackY, isLit);
  }
  drawGlassFloors(grid, 0, width - 1, setbackY, height, isLit);
  if (crownChance >= 0.65) {
    // A top that slopes down to the right.
    for (let row = 0; row < width / 2; row++) {
      fillCells(grid, width / 2 + row, row, width / 2 - row, 1, ".");
    }
  }

  if (options.neon && random(203) < 0.6) {
    const signY = Math.round(height * 0.5);
    fillCells(grid, 1, signY, 2, 10, "N");
    fillCells(grid, 1, signY + 3, 2, 1, "D");
    fillCells(grid, 1, signY + 7, 2, 1, "D");
  }
  return grid;
}

// The floors of a glass tower from fromX to toX, from fromY down to toY: a row of glass and a row of
// frame for each floor, a pillar every 4 cells.
function drawGlassFloors(grid, fromX, toX, fromY, toY, isLit) {
  for (let y = fromY; y < toY; y += 2) {
    fillCells(grid, fromX, y, toX - fromX + 1, 1, "W");
    for (let x = fromX + 1; x < toX; x++) {
      // A group of 3 windows glows together, like one lit office.
      const officeX = x - ((x - fromX) % 3);
      let letter = getWindowLetter(isLit, officeX, y);
      if ((x - fromX) % 4 === 0) {
        letter = "W";
      }
      fillCells(grid, x, y + 1, 1, 1, letter);
    }
    fillCells(grid, fromX, y + 1, 1, 1, "L");
    fillCells(grid, toX, y + 1, 1, 1, "S");
  }
  fillCells(grid, fromX, fromY, toX - fromX + 1, 1, "T");
}

// A stone tower, like the old towers of New York: tall piers with columns of windows between them,
// and setbacks that make it narrower to the top. options: widths and heights as [min, max].
function makeStoneTower(random, isLit, options) {
  const width = pickEven(options.widths[0], options.widths[1], random(210));
  const height = pickEven(options.heights[0], options.heights[1], random(211));
  const grid = makeGrid(width, height);
  const hasSpire = random(212) < 0.4;
  let topY = 0;
  if (hasSpire) {
    topY = 6;
    fillCells(grid, width / 2 - 1, 0, 2, 6, "M");
    fillCells(grid, width / 2 - 1, 0, 1, 6, "T");
  }
  // 3 tiers, each one 2 cells in on each side from the one under it.
  const tierTops = [
    topY,
    topY + Math.round((height - topY) * 0.2),
    topY + Math.round((height - topY) * 0.45),
  ];
  tierTops.forEach((tierTop, tier) => {
    const inset = (2 - tier) * 2;
    let tierBottom = height;
    if (tier < 2) {
      tierBottom = tierTops[tier + 1];
    }
    const fromX = inset;
    const toX = width - 1 - inset;
    drawWall(grid, fromX, toX, tierTop, tierBottom - tierTop);
    fillCells(grid, fromX, tierTop, toX - fromX + 1, 1, "T");
    for (let x = fromX + 2; x < toX - 1; x += 2) {
      for (let y = tierTop + 2; y < tierBottom - 1; y += 2) {
        fillCells(grid, x, y, 1, 1, getWindowLetter(isLit, x, y));
        fillCells(grid, x, y + 1, 1, 1, "V");
      }
    }
  });
  return grid;
}

// A low Japanese house: dark tiled roofs with eaves that turn up at the ends, a roof between the 2
// floors, and windows with a white frame in the middle. options: widths and floors as [min, max].
function makeJapaneseHouse(random, isLit, options) {
  const width = pickEven(options.widths[0], options.widths[1], random(220));
  const floors = pickWhole(options.floors[0], options.floors[1], random(221));
  const floorHeight = 4;
  const roofHeight = 2;
  const bodyHeight = floors * floorHeight;
  const grid = makeGrid(width, roofHeight + bodyHeight);
  drawWall(grid, 1, width - 2, roofHeight, bodyHeight);
  for (let floor = 0; floor < floors; floor++) {
    const floorY = roofHeight + floor * floorHeight;
    for (const x of getWindowColumns(3, width - 4, 5, 3)) {
      fillCells(grid, x, floorY + 1, 3, 2, getWindowLetter(isLit, x, floorY));
      fillCells(grid, x + 1, floorY + 1, 1, 2, "T");
    }
    if (floor > 0) {
      // A small roof between the floors.
      fillCells(grid, 0, floorY, width, 1, "R");
      fillCells(grid, 0, floorY, 1, 1, "Q");
    }
  }
  fillCells(grid, 2, roofHeight + bodyHeight - 1, width - 4, 1, "D");
  // The top roof: a ridge, and the eaves under it with the tips turned up.
  fillCells(grid, 2, 0, width - 4, 1, "K");
  fillCells(grid, 0, 0, 1, 1, "Q");
  fillCells(grid, width - 1, 0, 1, 1, "R");
  fillCells(grid, 0, 1, width, 1, "R");
  fillCells(grid, 0, 1, 2, 1, "Q");
  return grid;
}

// A tower crane: a mast of lattice, a long arm with a cable and a hook, and a weight at the back.
// It stands above the other buildings, so a city looks like it grows.
function makeCrane(random) {
  const height = pickWhole(40, 46, random(230));
  const width = 22;
  const grid = makeGrid(width, height);
  const mastX = 7;
  // The mast: a solid line and a line with gaps, like a lattice.
  for (let y = 4; y < height; y++) {
    fillCells(grid, mastX, y, 1, 1, "W");
    if (y % 2 === 0) {
      fillCells(grid, mastX + 1, y, 1, 1, "W");
    }
  }
  // The top of the mast, with a red light.
  fillCells(grid, mastX, 0, 2, 4, "W");
  fillCells(grid, mastX, 0, 1, 1, "N");
  // The arm and the arm at the back.
  fillCells(grid, 0, 4, width, 1, "W");
  for (let x = 0; x < width; x += 2) {
    fillCells(grid, x, 5, 1, 1, "W");
  }
  fillCells(grid, 1, 5, 3, 2, "D");
  // The cab of the driver, the cable and the hook.
  fillCells(grid, mastX + 1, 5, 2, 2, "T");
  const cableX = 14 + Math.floor(random(231) * 6);
  const hookY = 10 + Math.floor(random(232) * 10);
  fillCells(grid, cableX, 6, 1, hookY - 6, "M");
  fillCells(grid, cableX - 1, hookY, 3, 1, "M");
  return grid;
}

// The function that makes each kind of building, by the kind's name in the style table.
export const BUILDING_KINDS = {
  "wooden-house": makeWoodenHouse,
  "stone-block": makeStoneBlock,
  "apartment-block": makeApartmentBlock,
  "glass-tower": makeGlassTower,
  "stone-tower": makeStoneTower,
  "japanese-house": makeJapaneseHouse,
  crane: makeCrane,
};
