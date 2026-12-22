// What a season does, as a few numbers, and at which moment each pixel takes part in it. Nothing fades: a pixel has a
// leaf or not, is white or not, is ice or not. So one painting goes from summer to deep winter.

import { clamp, getLightness, getNoise, getRandom, step } from "./math.js";

// stage: where a view is in its year:
// - at: 0 is spring, 1 summer, 2 autumn, 3 the first snow, 4 deep winter, and everything between them.
// - isMild: a winter with bare trees, but no snow and no ice.
// - snowfall: how much of a fresh snowfall lies on the ground, from 0 to 1, in any season.
// - canFreeze: false for water that stays open, like the sea.
// - snow, frost: how much snow lies and how much of the water is ice, from 0 to 1, when a view knows it better than the
//   season does.
// - waking: how far the plants are after the winter: at 0 all is bare, at 0.5 the grass is green, and at 1 all leaves are out.
// - dry, isDrying: for a warm place with a wet and a dry season (see getDryness in season-stage.js).
export function getSeason({
  at,
  isMild = false,
  snowfall = 0,
  canFreeze = true,
  dry = 0,
  isDrying = false,
  snow = isMild ? 0 : clamp((at - 2.55) / 1.3),
  frost,
  waking = 1,
}) {
  const ice = isMild || !canFreeze ? 0 : (frost ?? clamp((at - 2.95) / 0.95));
  return {
    at,
    // The leaves: fresh in spring, then green, then yellow, then they fall.
    fresh: 1 - step(at, 0, 0.8),
    turned: step(at, 1.15, 2),
    fallen: isMild ? 1 : Math.max(clamp((at - 1.95) / 0.8), clamp(2 - 2 * waking)),
    // The far trees have no bare ones under their leaves: their crowns get the color of twigs.
    bare: isMild ? 1 : Math.max(step(at, 2.4, 3.2), 1 - step(waking, 0.5, 1)),
    dryGrass: isMild
      ? 0.3
      : Math.max(
          0.62 * step(at, 1.3, 3) + 0.33 * step(at, 3, 3.7),
          0.62 * (1 - step(waking, 0, 0.5)),
        ),
    // The plants in front wither one after the other.
    withered: Math.max(clamp((at - 1.7) / 0.8), clamp(1.5 - 2 * waking)),
    snow: Math.max(snow, snowfall),
    ice,
    // The people cover their arms and legs.
    isWarm: at > 0.45 && at < 1.8,
    leavesFall: !isMild && at > 1.75 && at < 2.8,
    dry,
    isDrying,
  };
}

const NEVER = 9;

// When snow reaches each pixel of a thing that stands: from 0 (the first flakes) to 1, and over 1 for what never turns
// white. Snow lies on top of things: on edges with sky above them, and on lit clumps, because painted light comes from
// above too. The highest parts come first.
export function getSnowTimes(piece, cover, unit) {
  const { width, height, colors } = piece;
  const light = getLightTable(piece);
  const lightAt = (x, y) => {
    const color = y < height && y >= 0 ? colors[y * width + x] : 0;
    return color === 0 ? null : light[color];
  };
  return Float32Array.from(colors, (color, i) => {
    if (color === 0) {
      return NEVER;
    }
    const x = i % width;
    const y = Math.floor(i / width);
    const here = light[color];
    const isTop = lightAt(x, y - unit) === null;
    const below = lightAt(x, y + 3 * unit) ?? here;
    const ledge = clamp((here - below) * 3);
    const score = clamp(0.62 * here + 0.38 * ledge + (isTop ? 0.45 : 0));
    const late = (1 - score) * 1.5 + 0.16 * (y / height) + 0.14 * (getRandom(x, y) - 0.5);
    // More than 0, so nothing is white in summer.
    return Math.max(0.01, late / cover);
  });
}

// A bare tree keeps its thin twigs: snow lies on them, in the empty pixels right above. Only where a branch runs more
// sideways than up.
export function getTwigSnowTimes({ width, height, colors }, unit) {
  const isWood = (x, y) => x >= 0 && x < width && y < height && colors[y * width + x] > 0;
  return Float32Array.from(colors, (color, i) => {
    const x = i % width;
    const y = Math.floor(i / width);
    if (color > 0 || !isWood(x, y + 1)) {
      return NEVER;
    }
    const sideways = [
      isWood(x - 1, y + 1),
      isWood(x + 1, y + 1),
      isWood(x - 2, y + 2) || isWood(x - 2, y + 1),
      isWood(x + 2, y + 2) || isWood(x + 2, y + 1),
    ];
    if (sideways.filter(Boolean).length < 2) {
      return NEVER;
    }
    return 0.12 + 0.75 * getNoise(x / 4 / unit, y / 3 / unit) + 0.12 * getRandom(x, y);
  });
}

// When snow reaches flat ground: in patches that grow. Dark blades of grass look out longest. isBare(row): trodden.
export function getGroundSnowTimes(piece, isBare, unit) {
  const { width, spare, colors } = piece;
  const light = getLightTable(piece);
  return Float32Array.from(colors, (color, i) => {
    if (color === 0) {
      return NEVER;
    }
    const x = ((i % width) - spare) / unit;
    const y = Math.floor(i / width) / unit;
    const patch =
      0.6 * getNoise(x / 34, y / 7) + 0.3 * getNoise(x / 11 + 40, y / 3) + 0.1 * getRandom(x, y);
    const blade = Math.max(0, 0.45 - light[color]) * 0.9;
    const time = 0.05 + 0.72 * patch + blade;
    return isBare(y) ? time + 0.62 : time;
  });
}

// The mountains get white from their tops down.
export function getMountainSnowTimes({ width, height, colors }, unit) {
  return Float32Array.from(colors, (color, i) => {
    if (color === 0) {
      return NEVER;
    }
    const x = i % width;
    const y = Math.floor(i / width);
    const line =
      (y / height) * 0.95 -
      0.15 +
      0.22 * (getNoise(x / 9 / unit, y / 5 / unit) - 0.5) +
      0.05 * getRandom(x, y);
    return Math.max(0.01, line);
  });
}

// How light each color of a piece is, from 0 for its darkest pixels to 1 for its lightest.
export function getLightTable({ palette, colors }) {
  const light = palette.map(getLightness);
  const counts = new Array(palette.length).fill(0);
  let all = 0;
  for (const color of colors) {
    if (color > 0) {
      counts[color - 1] += 1;
      all += 1;
    }
  }
  // The lightness that this share of the pixels stays under.
  const order = light.map((_, i) => i).sort((i, j) => light[i] - light[j]);
  const getLightnessAt = (share) => {
    let rest = Math.floor(all * share);
    return light[order.find((i) => (rest -= counts[i]) < 0)];
  };
  const low = getLightnessAt(0.03);
  const high = Math.max(low + 0.2, getLightnessAt(0.97));
  return [0, ...light.map((value) => clamp((value - low) / (high - low)))];
}

// When each leaf falls, from 0 to 1: the far, thin parts of the crown first, then the high ones.
export function getFallTimes({ width, height, colors }, unit) {
  return Float32Array.from(colors, (_, i) => {
    const x = i % width;
    const y = Math.floor(i / width);
    const away = Math.hypot(x / width - 0.5, (y / height - 0.4) * 0.9) * 1.6;
    const clump = getNoise(x / 9 / unit, y / 7 / unit);
    const leaf = getRandom(Math.floor(x / 2 / unit), Math.floor(y / 2 / unit));
    return clamp(0.98 - 0.42 * away - 0.36 * clump - 0.24 * leaf + 0.12 * (y / height));
  });
}
