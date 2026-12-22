// The painted land of a view at its places: the far strips, the water, the near ground, and what stands on it. It puts
// their numbers into 2 pictures: the far land (behind the water) and the near one (a field, see field.js).

import { LAYER, LIGHT, getLayer, getNumber } from "./numbers.js";
import { makeStrip, makeThing } from "./pieces.js";
import { makeGroundShadows } from "./shadows.js";
import { makeWater } from "./water.js";
import { mirrorColumn } from "../life/water-life.js";

const FRONT_FOOT = 999;
// From this much ice on, boats lie still and nothing mirrors.
export const FROZEN = 0.75;

// True inside a closed line of [x, y] places: a ray to the right crosses it an odd number of times.
function isInsideOutline(outline, x, y) {
  let isInside = false;
  outline.forEach(([ax, ay], i) => {
    const [bx, by] = outline.at(i - 1);
    if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) {
      isInside = !isInside;
    }
  });
  return isInside;
}

// Lets the page draw a frame between 2 parts of a long job.
function rest() {
  return new Promise((resolve) => setTimeout(resolve));
}

// layers: the number of the layer of each painted group.
export async function makeLand(view, pieces, layers, grid) {
  const { unit, getIndex } = grid;
  const layerOf = (piece) => layers[pieces[piece].group];

  const mountains = makeWideStrip(view.mountains, "mountains", 0);
  await rest();
  const shore = makeWideStrip(view.shore, "trees", 1);
  await rest();
  const ground = makeWideStrip(view.ground, "ground", 2);
  const shadows = makeGroundShadows(ground, unit);
  await rest();
  const water = makeWater(pieces[view.water.piece], view.water.top, view.water.bottom, unit);
  const [jetty, boat] = splitBoat(view.jetty, view.boat);
  const things = (await makeAllPlaced(view.things, false)).sort((a, b) => a.foot - b.foot);
  const frontPlants = await makeAllPlaced(view.frontPlants, true);
  const farLand = new Uint16Array(grid.stride * view.water.top * unit);

  // A painting that runs over the whole width. bareRows: the trodden rows of the ground, where snow comes late.
  function makeWideStrip({ piece, foot, leaves, bareRows = [0, 0] }, kind, distance) {
    const isBare = (row) => row >= bareRows[0] && row < bareRows[1];
    const strip = makeStrip(
      pieces[piece],
      { layers: { main: layerOf(piece), leaves: layers[leaves] }, distance, kind, isBare },
      unit,
    );
    return Object.assign(strip, { top: foot * unit - strip.height });
  }

  async function makeAllPlaced(places, isPlant) {
    const made = [];
    for (const place of places) {
      await rest();
      made.push(makePlaced(place, isPlant));
    }
    return made;
  }

  function makePlaced({ piece, winter, x, foot, light, isLow, hasPerches }, isPlant) {
    const summer = pieces[piece];
    const thing = makeThing(
      {
        name: piece,
        x,
        foot,
        layer: layerOf(piece),
        summer,
        winter: pieces[winter],
        winterLayer: winter && layerOf(winter),
        distance: isPlant ? 4 : 3,
        isPlant,
        isLow,
        lights: light === undefined ? [] : getPanes(summer, light),
      },
      unit,
    );
    const perches = hasPerches ? getPerches(pieces[winter] ?? summer, x, foot) : null;
    return Object.assign(thing, { isLow, perches });
  }

  // The glass of a lamp: only its light pixels, not the bars between them.
  function getPanes(piece, light) {
    const panes = [];
    piece.colors.forEach((color, i) => {
      if (color > 0 && piece.palette[color - 1][0] > 170) {
        panes.push({ x: i % piece.width, y: Math.floor(i / piece.width), light });
      }
    });
    return panes;
  }

  // Where small birds can sit in a tree: on the highest twig of some columns.
  function getPerches({ width, height, colors }, x, foot) {
    const perches = [];
    for (let column = Math.floor(width * 0.08); column < width * 0.92; column += 5 * unit) {
      let line = 0;
      while (line < height && colors[line * width + column] === 0) {
        line++;
      }
      if (line < height * 0.6) {
        perches.push({ x: x + column / unit, y: foot + (line - height) / unit });
      }
    }
    return perches;
  }

  // The jetty and the boat beside it are one painting. The boat rocks by itself, so it becomes a thing of its own. Its rope
  // follows it, so the painted one goes.
  function splitBoat(place, { outline, painted }) {
    const piece = pieces[place.piece];
    const isRope = (x, y) =>
      x >= painted.x &&
      x < painted.x + painted.width &&
      y >= painted.y &&
      y < painted.y + painted.height;
    const getPart = (_, i) => {
      const x = ((i % piece.width) + 0.5) / unit;
      const y = (Math.floor(i / piece.width) + 0.5) / unit;
      if (isInsideOutline(outline, x, y)) {
        return "boat";
      }
      return isRope(x, y) ? "rope" : "jetty";
    };
    const parts = Array.from(piece.colors, getPart);
    const pick = (wanted) => ({
      ...piece,
      colors: piece.colors.map((color, i) => (parts[i] === wanted ? color : 0)),
    });
    const make = (summer, lights) =>
      makeThing(
        {
          name: place.piece,
          x: place.x,
          foot: place.foot,
          layer: layerOf(place.piece),
          summer,
          lights,
        },
        unit,
      );
    return [make(pick("jetty"), getGlass(place.lantern)), make(pick("boat"), [])];
  }

  function getGlass({ x, y, width, height }) {
    const glass = [];
    for (let line = y * unit; line < (y + height) * unit; line++) {
      for (let column = x * unit; column < (x + width) * unit; column++) {
        glass.push({ x: column, y: line, light: LIGHT.lantern });
      }
    }
    return glass;
  }

  // Puts the land in the dress of a season, one part after the other: the caller takes a rest between them, so no
  // frame waits for all of them.
  function* dress(season) {
    const parts = [mountains, shore, ground, water, jetty, boat, ...things, ...frontPlants];
    for (const part of parts) {
      part.dress(season);
      if (part === shore) {
        lightWindows();
      }
      yield;
    }
  }

  function lightWindows() {
    for (const { x, y, width, height } of view.windows) {
      for (let line = y * unit; line < (y + height) * unit; line++) {
        const start = line * shore.width + x * unit + shore.spare;
        shore.numbers.fill(getNumber(LAYER.lights, LIGHT.window), start, start + width * unit);
      }
    }
  }

  // One row of a strip, moved by a shift, with what lies past the edges.
  function copyRow(target, start, numbers, strip, row, shift, depth) {
    const from = Math.max(-grid.margin, -strip.spare + shift);
    const to = Math.min(grid.width + grid.margin, strip.width - strip.spare + shift);
    const read = row * strip.width + strip.spare - shift;
    for (let x = from; x < to; x++) {
      const number = numbers[read + x];
      if (number === 0) {
        continue;
      }
      target[start + x] = number;
      if (depth) {
        depth[start + x] = view.ground.edge;
      }
    }
  }

  // The far land for the shifts of the camera (see depth.js).
  function getFarLand(shifts) {
    farLand.fill(0);
    for (const [strip, shift] of [
      [mountains, shifts.mountains],
      [shore, shifts.farShore],
    ]) {
      for (let row = 0; row < strip.height; row++) {
        copyRow(farLand, getIndex(0, strip.top + row), strip.numbers, strip, row, shift);
      }
    }
    return farLand;
  }

  function placeThing(field, thing, shift, foot) {
    const { numbers, width, height, left, top } = thing;
    for (let y = Math.max(0, -top); y < height && top + y < grid.height; y++) {
      const out = getIndex(left + shift, top + y);
      const fromX = Math.max(0, -grid.margin - left - shift);
      const toX = Math.min(width, grid.width + grid.margin - left - shift);
      for (let x = fromX; x < toX; x++) {
        const number = numbers[y * width + x];
        if (number === 0) {
          continue;
        }
        field.still[out + x] = number;
        field.depth[out + x] = foot;
      }
    }
  }

  // Everything near that does not move, in one field.
  function placeNearLand(field, shifts, season) {
    field.still.fill(0);
    field.depth.fill(0);
    field.still.fill(
      getNumber(LAYER.water, 0),
      getIndex(-grid.margin, view.water.top * unit),
      getIndex(-grid.margin, view.water.bottom * unit),
    );
    placeThing(field, jetty, shifts.getRow(jetty.foot), jetty.foot);
    if (season.ice < FROZEN) {
      mirrorJetty(field, shifts.getRow(jetty.foot));
    }
    for (let row = 0; row < ground.height && ground.top + row < grid.height; row++) {
      const y = ground.top + row;
      const shift = shifts.getRow(y / unit);
      copyRow(field.still, getIndex(0, y), shadows.shown, ground, row, shift, field.depth);
    }
    for (const thing of things) {
      placeThing(field, thing, shifts.getRow(thing.foot), thing.foot);
    }
    for (const plant of frontPlants) {
      placeThing(field, plant, shifts.front, FRONT_FOOT);
    }
    field.renew();
  }

  // The jetty stands still, so its mirror is part of the still land.
  function mirrorJetty(field, shift) {
    const stillField = {
      read: (x, y) => field.still[getIndex(x, y)],
      isWater: (x, y) => getLayer(field.still[getIndex(x, y)]) >= LAYER.water,
      put: (x, y, number) => (field.still[getIndex(x, y)] = number),
    };
    for (let column = 0; column < jetty.width; column++) {
      let line = jetty.height - 1;
      while (line >= 0 && !jetty.isSolid(column, line)) {
        line--;
      }
      // The lantern hangs in the air, high over the water.
      if (line > jetty.height / 2) {
        const x = jetty.left + column + shift;
        mirrorColumn(stillField, x, jetty.top + line, 14 * unit, layers.jetty, 0);
      }
    }
  }

  function updateShadows(light) {
    shadows.update(
      light,
      things.filter(({ isLow }) => !isLow),
    );
  }

  return {
    water,
    boat,
    perched: things.find(({ perches }) => perches),
    dress,
    getFarLand,
    placeNearLand,
    updateShadows,
    isShaded: shadows.isShaded,
  };
}
