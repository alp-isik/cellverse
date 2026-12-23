// The parts of a landscape as numbers: strips from edge to edge, and things that stand somewhere. dress(season) puts
// the numbers of a part together again; in between it only gets copied.

import { FAMILY, LAYER, getNumber } from "./numbers.js";
import { getLightness, getRandom } from "../engine/math.js";
import {
  getFallTimes,
  getGroundSnowTimes,
  getLightTable,
  getMountainSnowTimes,
  getSnowTimes,
  getTwigSnowTimes,
} from "../engine/season.js";

// The number of a snow pixel: 8 tones for each distance (see colors.js).
function getSnowNumber(distance, tone, family = 0) {
  return getNumber(LAYER.snow, distance * 8 + tone, family);
}

function getSnowTones(piece) {
  return getLightTable(piece).map((light) => Math.min(7, Math.floor(1.2 + light * 6.6)));
}

export function isLeafColor([r, g, b]) {
  return g > r && g >= b;
}

// A painting that runs over the whole width. layers: { main, leaves }: the leafy parts of a far shore have their own.
export function makeStrip(piece, { layers, distance, kind, isBare }, unit) {
  const numbers = new Uint16Array(piece.colors.length);
  const times = {
    ground: () => getGroundSnowTimes(piece, isBare, unit),
    mountains: () => getMountainSnowTimes(piece, unit),
    trees: () => getSnowTimes(piece, 1.25, unit),
  }[kind]();
  const tones = getSnowTones(piece);
  // The edges that a low sun behind the trees lights up.
  const edges = kind === "trees" ? getEdges(piece, isFarHill) : null;
  const leaves = kind === "trees" ? findLeaves(piece, unit) : null;

  function dress(season) {
    piece.colors.forEach((color, i) => {
      if (color === 0) {
        return;
      }
      const family = edges === null ? 0 : edges[i];
      const layer = leaves?.[i] ? layers.leaves : layers.main;
      numbers[i] =
        times[i] < season.snow
          ? getSnowNumber(distance, tones[color], family)
          : getNumber(layer, color, family);
    });
  }

  return { numbers, dress, width: piece.width, height: piece.height, spare: piece.spare };
}

// Where many light greens lie together, a leafy tree or a meadow is painted. A spruce has only a few.
function findLeaves({ width, height, colors, palette }, unit) {
  const isLight = palette.map(
    (color) => isLeafColor(color) && getLightness(color) > 0.44 && color[1] - color[2] > 50,
  );
  // The sum of all light pixels above and to the left, so the count in a box takes 4 reads.
  const row = width + 1;
  const sums = new Int32Array(row * (height + 1));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const here = isLight[colors[y * width + x] - 1] ? 1 : 0;
      sums[(y + 1) * row + x + 1] =
        here + sums[y * row + x + 1] + sums[(y + 1) * row + x] - sums[y * row + x];
    }
  }
  return Uint8Array.from(colors, (_, i) => {
    const x = i % width;
    const y = Math.floor(i / width);
    const [left, right] = [Math.max(0, x - 5 * unit), Math.min(width, x + 6 * unit)];
    const [top, bottom] = [Math.max(0, y - 4 * unit), Math.min(height, y + 5 * unit)];
    const count =
      sums[bottom * row + right] -
      sums[top * row + right] -
      sums[bottom * row + left] +
      sums[top * row + left];
    return count > (right - left) * (bottom - top) * 0.36 ? 1 : 0;
  });
}

// The blue hills behind the forest have no leaves that catch the light.
function isFarHill(color) {
  return color[2] > color[1] * 0.8 && getLightness(color) > 0.3;
}

// The family of each pixel on the outline: the ones with nothing next to them on the left or on the right.
function getEdges({ width, height, colors, palette }, isDull = () => false) {
  const isSolid = (x, y) =>
    x >= 0 && x < width && y >= 0 && y < height && colors[y * width + x] > 0;
  return Uint8Array.from(colors, (color, i) => {
    if (color === 0 || isDull(palette[color - 1])) {
      return FAMILY.plain;
    }
    const x = i % width;
    const y = Math.floor(i / width);
    const isRight = !isSolid(x + 1, y) || !isSolid(x + 1, y - 1);
    const isLeft = !isSolid(x - 1, y) || !isSolid(x - 1, y - 1);
    if (isRight && isLeft) {
      return getRandom(x, y) < 0.5 ? FAMILY.rimLeft : FAMILY.rimRight;
    }
    if (isRight) {
      return FAMILY.rimRight;
    }
    return isLeft ? FAMILY.rimLeft : FAMILY.plain;
  });
}

// A thing that stands on the ground, its left edge at x and its foot on a row (both in units). summer is its piece with
// leaves. winter, when it has one, is the same tree bare, or the same plants withered: it lies under the leaves, and
// shows where they are gone. lights: pixels that shine by themselves, { x, y, light }. isLow: a tuft in the lawn.
export function makeThing(
  {
    name,
    x,
    foot,
    layer,
    summer,
    winter,
    winterLayer,
    distance = 3,
    isPlant = false,
    isLow = false,
    lights = [],
  },
  unit,
) {
  const { width, height } = summer;
  const leaves = makePart(summer, layer, false);
  const bare = winter ? makePart(winter, winterLayer, !isPlant) : null;
  const fallTimes = winter ? getFallTimes(summer, unit) : null;
  const numbers = new Uint16Array(width * height);

  function makePart(piece, partLayer, isBareTree) {
    return {
      piece,
      layer: partLayer,
      isBareTree,
      snowTimes: isBareTree ? getTwigSnowTimes(piece, unit) : getSnowTimes(piece, 1, unit),
      tones: getSnowTones(piece),
      edges: getEdges(piece),
    };
  }

  function getPartNumber(part, i, season) {
    const color = part.piece.colors[i];
    const isWhite = part.snowTimes[i] < season.snow;
    if (part.isBareTree && isWhite) {
      return getSnowNumber(distance, 7);
    }
    if (color === 0) {
      return 0;
    }
    if (isWhite) {
      return getSnowNumber(distance, part.tones[color], part.edges[i]);
    }
    return getNumber(part.layer, color, part.edges[i]);
  }

  // The foot of a low plant is hidden by the grass around it, each blade at another height, or it would end in a straight line.
  const isInGrass = (i) => {
    const down = height - 1 - Math.floor(i / width);
    return isLow && down < unit * 3.4 * getRandom(Math.floor((i % width) / unit), 7);
  };

  function dress(season) {
    const lost = bare === null ? 0 : isPlant ? season.withered : season.fallen;
    for (let i = 0; i < numbers.length; i++) {
      const color = summer.colors[i];
      // Once leaves are gone, the wood comes from the bare tree.
      const isThere =
        color > 0 &&
        (lost === 0 ||
          (fallTimes[i] > lost && (isPlant || isLeafColor(summer.palette[color - 1]))));
      if (isInGrass(i)) {
        numbers[i] = 0;
      } else if (isThere) {
        numbers[i] = getPartNumber(leaves, i, season);
      } else {
        numbers[i] = bare !== null && lost > 0 ? getPartNumber(bare, i, season) : 0;
      }
    }
    for (const { x: column, y, light } of lights) {
      numbers[y * width + column] = getNumber(LAYER.lights, light);
    }
  }

  const left = x * unit;
  const bottom = foot * unit;
  const isSolid = (column, line) =>
    column >= 0 &&
    column < width &&
    line >= 0 &&
    line < height &&
    numbers[line * width + column] > 0;
  return {
    name,
    numbers,
    width,
    height,
    left,
    top: bottom - height,
    foot,
    isPlant,
    isSolid,
    dress,
  };
}
