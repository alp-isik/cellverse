// The numbers of a painting. Every pixel is a number that points to a color, so one painting gives every hour and
// season: code changes the colors, not the picture. A number has 16 bits: 12 for the color (a layer of 64 colors, and
// the color in it), and 4 for the family: the same color in the water, in lamp light, in shadow or on a lit edge.

export const LAYER_SIZE = 64;
export const COLORS_IN_ALL = 4096;
const FAMILY_BITS = 12;
export const FAMILY = {
  plain: 0,
  reflection: 1,
  glow: 4,
  shadow: 5,
  contact: 6,
  rimLeft: 7,
  rimRight: 8,
};
export const FAMILY_COUNT = 9;

// The groups of a view (its mountains, its trees ...) get the layers from 1 on. These are the same in every view:
export const LAYER = {
  // 128 ramps of 8 tones, for skin, hair, cloth and fur.
  people: 24,
  // 8 layers of 8 tones: snow far away is hazier than snow in front.
  snow: 40,
  ice: 41,
  lights: 42,
  birds: 43,
  smoke: 44,
  falling: 45,
  critters: 46,
  // From here on the colors have no families.
  water: 48,
  clouds: 58,
};
export const RAMP_TONES = 8;
export const MOST_RAMPS = 128;
export const ICE_TONES = 8;
export const SMOKE_TONES = 8;

// The colors of the water: 6 bands from far to near, 6 painted tones, 16 steps of the cycle.
export const WATER_BANDS = 6;
export const TONES = 6;
export const CYCLE = 16;
export const CLOUD_TONES = 5;
export const CLOUD_ZONES = 5;
export const FIREFLY_PHASES = 12;

// Color numbers in their layer.
export const LIGHT = { window: 1, lantern: 2, lamp: 3, eye: 4, firefly: 8 };
export const BIRD = { body: 1, wing: 2, tip: 3, bill: 4, dark: 5, brown: 6 };
export const FALLING = { leaves: 1, crumb: 8, drop: 9, fish: 10, fishDark: 11 };

// What the screen does with a color, beside showing it (see shaders.js). It lies in the alpha of the color.
export const KIND = {
  // Moves in the wind: leaves, grass, and plants that bend from their foot.
  leaf: 1,
  grass: 2,
  plant: 3,
  // Stands in front of the leaves: people, animals, things.
  front: 4,
  far: 5,
  water: 6,
  ice: 7,
  smoke: 8,
  light: 9,
  ground: 10,
  // The city stands before the mountains and behind the rest of the far land.
  mountain: 11,
};

export function getNumber(layer, color, family = 0) {
  return (family << FAMILY_BITS) | (layer * LAYER_SIZE + color);
}

export function withFamily(number, family) {
  return (number & (COLORS_IN_ALL - 1)) | (family << FAMILY_BITS);
}

export function getFamily(number) {
  return number >> FAMILY_BITS;
}

export function getLayer(number) {
  return (number & (COLORS_IN_ALL - 1)) >> 6;
}
